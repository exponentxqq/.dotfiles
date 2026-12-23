import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { deriveSnapshotRoutes } from '../lib/snapshot.mjs';
import { EXEC_ENV_LINE, makeChange, makeProject, makeSkillsRoot, rmrf, runBin, tasksDoc, tempDir } from './helpers.mjs';

let counter = 0;
const mapping = loadMapping(defaultMappingPath());
const expectedRoutes = deriveSnapshotRoutes(mapping);
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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

function writeProgress(change, lines) {
  const stage = path.join('/tmp/spec-flow', change);
  fs.mkdirSync(stage, { recursive: true });
  fs.writeFileSync(path.join(stage, 'progress.md'), `${lines.join('\n')}\n`);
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
    for (const key of [
      'apply_light',
      'apply_light_fallback',
      'apply_standard',
      'apply_standard_fallback',
      'apply_heavy',
      'apply_heavy_fallback',
      'vision',
      'verify',
    ]) {
      assert.match(snapshotText, new RegExp(`^- ${key}=${esc(expectedRoutes[key])}$`, 'm'), key);
    }
    for (const key of ['engine=', 'parallelism=', 'source=', 'written=']) {
      assert.ok(snapshotText.includes(key), key);
    }
    assert.doesNotMatch(snapshotText, /^- apply=/m);
    assert.doesNotMatch(snapshotText, /^- apply_fallback=/m);

    const present = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(present.code, 0);
    assert.match(present.stdout, /snapshot=present stage=apply/);
    assert.match(present.stdout, /snapshot=present stage=apply apply=pool\(light,standard,heavy\) verify=/);

    const check = runBin('route-check', ['--snapshot', snapshotFile], { cwd: fixture.project });
    assert.equal(check.code, 0);
    assert.match(check.stdout, /VERDICT ok-static/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：--model apply= 整池扁平写扁平快照，只读摘要为单路由', () => {
  const fixture = setup();
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const override = 'zai/glm-5.3-flash';
    const written = runBin(
      'preflight-apply',
      ['--change', fixture.change, '--repo', fixture.project, '--write-snapshot', '--model', `apply=${override}`],
      { cwd: fixture.project, env },
    );
    assert.equal(written.code, 0);
    assert.match(written.stdout, /VERDICT ready/);
    assert.match(written.stdout, /snapshot=written/);
    const snapshotFile = path.join('/tmp/spec-flow', fixture.change, 'routing.md');
    const text = fs.readFileSync(snapshotFile, 'utf8');
    assert.match(text, new RegExp(`^- apply=${esc(override)}$`, 'm'));
    assert.match(text, /^- apply_fallback=none$/m);
    assert.doesNotMatch(text, /^- apply_(light|standard|heavy)(_fallback)?=/m);
    assert.match(text, /^- vision=/m);
    assert.match(text, /^- verify=/m);
    assert.match(text, /source=--model/);
    assert.match(text, /overrides=apply/);

    const present = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(present.code, 0);
    assert.match(present.stdout, new RegExp(`snapshot=present stage=apply apply=${esc(override)} verify=`));

    const check = runBin('route-check', ['--snapshot', snapshotFile], { cwd: fixture.project });
    assert.equal(check.code, 0);
    assert.match(check.stdout, /VERDICT ok-static/);
    assert.match(check.stdout, /covered=4/);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：--model apply= 越界白名单 → mismatch exit 1 且报告 apply=', () => {
  const fixture = setup();
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin(
      'preflight-apply',
      ['--change', fixture.change, '--repo', fixture.project, '--write-snapshot', '--model', 'apply=zai/does-not-exist'],
      { cwd: fixture.project, env },
    );
    assert.equal(result.code, 1);
    assert.match(result.stdout, /VERDICT mismatch/);
    assert.match(result.stdout, /snapshot=written/);
    assert.match(result.stdout, /!ROUTE snapshot apply=zai\/does-not-exist static=missing-in-allowedModels/);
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

test('preflight-apply：窗口 fixture 输出 WINDOW/TASK/DEFER（冲突与 cap 延后跨组）', () => {
  const fixture = setup({
    tasks: tasksDoc([
      {
        n: 1,
        title: '第一组',
        tasks: [
          { id: '1.1', text: '已完成；范围：tools/spec-check/lib/a.mjs；验证：true', checked: true },
          { id: '1.2', text: '改甲；范围：tools/spec-check/lib/a.mjs；验证：true' },
          { id: '1.3', text: '改乙；范围：tools/spec-check/lib/a.mjs；验证：true' },
          { id: '1.4', text: '改丙；范围：tools/spec-check/lib/b.mjs；验证：true' },
        ],
      },
      {
        n: 2,
        title: '第二组',
        tasks: [
          { id: '2.1', text: '改丁；范围：tools/spec-check/lib/c.mjs；验证：true' },
          { id: '2.2', text: '改戊；范围：tools/spec-check/lib/d.mjs；验证：true' },
        ],
      },
    ]),
  });
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /VERDICT ready/);
    assert.match(result.stdout, /WINDOW active=0 tasks=3 ids=1\.2,1\.4,2\.1 parallel=3/);
    assert.match(result.stdout, /^TASK 1\.2 /m);
    assert.match(result.stdout, /^TASK 1\.4 /m);
    assert.match(result.stdout, /^TASK 2\.1 /m);
    assert.match(result.stdout, /^DEFER n=2 ids=1\.3\(conflict=1\.2\),2\.2\(cap\)$/m);
    assert.doesNotMatch(result.stdout, /^GROUP /m);
    assert.doesNotMatch(result.stdout, /^!SCOPE/m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 25);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：active 登记簿（src=receipt）输出 WINDOW active= 与活动任务', () => {
  const fixture = setup({
    tasks: tasksDoc([
      {
        n: 1,
        title: '第一组',
        tasks: [
          { id: '1.1', text: '已完成；范围：tools/spec-check/lib/a.mjs；验证：true', checked: true },
          { id: '1.2', text: '改甲；范围：tools/spec-check/lib/a.mjs；验证：true' },
          { id: '1.3', text: '改乙；范围：tools/spec-check/lib/b.mjs；验证：true' },
        ],
      },
    ]),
  });
  try {
    writeProgress(fixture.change, [
      '# 派发登记簿',
      '- T1.2 | scope=tools/spec-check/lib/a.mjs | agent=apply-1 | state=active | at=2026-01-01T10:00+08:00 | src=receipt | route=opencode-go/deepseek-v4.1-flash | tier=standard | reason=',
      '- T1.3 | scope=tools/spec-check/lib/b.mjs | agent=apply-2 | state=active | at=2026-01-01T10:00+08:00 | src=dispatch | route=opencode-go/deepseek-v4.1-flash | tier=standard | reason=',
    ]);
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /WINDOW active=2 received=1 tasks=2 ids=T1\.2,T1\.3/);
    assert.match(result.stdout, /^TASK T1\.2 /m);
    assert.match(result.stdout, /^TASK T1\.3 /m);
    assert.doesNotMatch(result.stdout, /^DEFER /m);
    assert.doesNotMatch(result.stdout, /^GROUP /m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 25);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：scopeUnknown 报 !SCOPE 且不猜入窗', () => {
  const fixture = setup({
    tasks: tasksDoc([
      {
        n: 1,
        title: '第一组',
        tasks: [
          { id: '1.1', text: '改甲；范围：tools/spec-check/lib/a.mjs；验证：true' },
          { id: '1.2', text: '缺范围；验证：true' },
        ],
      },
      {
        n: 2,
        title: '第二组',
        tasks: [{ id: '2.1', text: '改丁；范围：tools/spec-check/lib/b.mjs；验证：true' }],
      },
    ]),
  });
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /VERDICT ready/);
    assert.match(result.stdout, /WINDOW active=0 tasks=2 ids=1\.1,2\.1 parallel=3/);
    const scopeLine = result.stdout.split('\n').find((line) => line.startsWith('!SCOPE'));
    assert.ok(scopeLine, '应有 !SCOPE 问题行');
    assert.match(scopeLine, /1\.2/);
    assert.doesNotMatch(result.stdout, /^TASK 1\.2 /m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 25);
  } finally {
    cleanup(fixture);
  }
});

test('preflight-apply：legacy（无范围）回退 GROUP/TASK 且 ≤25 行', () => {
  const fixture = setup();
  try {
    const env = { DSH_SKILLS_ROOT: fixture.skillsRoot };
    const result = runBin('preflight-apply', ['--change', fixture.change, '--repo', fixture.project], { cwd: fixture.project, env });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /GROUP 1 第一组/);
    assert.match(result.stdout, /TASK 1\.2 待做/);
    assert.doesNotMatch(result.stdout, /^WINDOW /m);
    assert.doesNotMatch(result.stdout, /^DEFER /m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 25);
  } finally {
    cleanup(fixture);
  }
});
