import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { EXEC_ENV_LINE, makeChange, makeProject, makeSkillsRoot, rmrf, runBin, tasksDoc, tempDir } from './helpers.mjs';

let counter = 0;

function setup({ tasks, materials = true, designExtra = null } = {}) {
  const project = makeProject();
  const skillsRoot = makeSkillsRoot(tempDir('spec-check-skills-'));
  counter += 1;
  const change = `apply-fixture-${process.pid}-${counter}`;
  const changeTasks = tasks ?? tasksDoc([
    { n: 1, title: '第一组', tasks: [{ id: '1.1', text: '已完成；验证：true', checked: true }, { id: '1.2', text: '待做；验证：true' }] },
    { n: 2, title: '第二组', tasks: [{ id: '2.1', text: '后续；验证：true' }] },
  ]);
  makeChange(project, change, {
    tasks: changeTasks,
    materials,
    designExtra: designExtra ?? `${EXEC_ENV_LINE(change)}\n栈识别结论：writing-skills`,
  });
  return { project, skillsRoot, change };
}

function cleanup({ project, skillsRoot, change }) {
  rmrf(project);
  rmrf(skillsRoot);
  if (change) rmrf(path.join('/tmp/spec-flow', change));
}

test('preflight-apply：写快照、当前组与 writer/执行环境', () => {
  const fixture = setup();
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const written = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project, '--write-snapshot'], { cwd: fixture.project, env });
    assert.equal(written.code, 0);
    assert.match(written.stdout, /VERDICT ready/);
    assert.match(written.stdout, /snapshot=written/);
    assert.match(written.stdout, /GROUP 1 第一组/);
    assert.match(written.stdout, /TASK 1.2 待做/);
    assert.match(written.stdout, /writer=writing-skills/);
    assert.match(written.stdout, /isolation=worktree/);
    assert.ok(written.stdout.trimEnd().split('\n').length <= 25);

    const snapshotFile = path.join('/tmp/spec-flow', fixture.change, 'routing.md');
    assert.equal(fs.existsSync(snapshotFile), true);
    const snapshotText = fs.readFileSync(snapshotFile, 'utf8');
    for (const key of ['apply=', 'apply_fallback=', 'vision=', 'verify=', 'engine=', 'parallelism=', 'source=', 'written=']) {
      assert.match(snapshotText, new RegExp(key.replace('=', '='), 'm'), key);
    }

    const present = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(present.code, 0);
    assert.match(present.stdout, /snapshot=present stage=apply/);

    const check = runBin('route-check', ['--snapshot', snapshotFile], { cwd: fixture.project });
    assert.equal(check.code, 0);
    assert.match(check.stdout, /VERDICT ok-static/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：change-missing / not-landed / tasks-empty', () => {
  const fixture = setup();
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const missing = runBin('preflight-apply', ['--change', 'no-such-change', '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(missing.code, 1);
    assert.match(missing.stdout, /VERDICT change-missing/);

    const notLandedChange = `not-landed-${process.pid}`;
    makeChange(fixture.project, notLandedChange, { artifacts: 'partial' });
    const notLanded = runBin('preflight-apply', ['--change', notLandedChange, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(notLanded.code, 1);
    assert.match(notLanded.stdout, /VERDICT not-landed/);

    const emptyChange = `empty-tasks-${process.pid}`;
    makeChange(fixture.project, emptyChange, { tasks: '# Tasks\n\n## 1. 组\n\n说明文字，没有任务行\n' });
    const empty = runBin('preflight-apply', ['--change', emptyChange, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(empty.code, 1);
    assert.match(empty.stdout, /VERDICT tasks-empty/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：快照越界 exit 2 且不落文件；材料缺失只告警', () => {
  const fixture = setup({ materials: false });
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const outside = runBin(
      'preflight-apply',
      ['--change', fixture.change, '--repo', fixture.project, '--write-snapshot', '--snapshot', '/tmp/spec-check-outside/routing.md'],
      { cwd: fixture.project, env },
    );
    assert.equal(outside.code, 2);
    assert.match(outside.stdout, /!SNAPSHOT/);
    assert.match(outside.stdout, /VERDICT unchecked/);
    assert.equal(fs.existsSync('/tmp/spec-check-outside/routing.md'), false);

    const noMaterials = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(noMaterials.code, 0);
    assert.match(noMaterials.stdout, /!MATERIAL/);
    assert.match(noMaterials.stdout, /!SNAPSHOT missing/);
    assert.match(noMaterials.stdout, /VERDICT ready/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：tasks 解析不完整 → unchecked（不得据此派发）', () => {
  const fixture = setup({ tasks: '# Tasks\n\n## 1. 组\n\n- [ ] 1.1 正常任务\n- [] 1.2 坏勾选标记\n' });
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(result.code, 2);
    assert.match(result.stdout, /!TASKS parse-partial/);
    assert.match(result.stdout, /VERDICT unchecked/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：缺 --change 与 --help', () => {
  const noChange = runBin('preflight-apply', []);
  assert.equal(noChange.code, 2);
  assert.match(noChange.stdout, /!ARGS 必须提供 --change/);

  const help = runBin('preflight-apply', ['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /用法：preflight-apply/);
});
