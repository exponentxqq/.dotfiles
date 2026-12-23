import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { deriveSnapshotRoutes } from '../lib/snapshot.mjs';
import { makeChange, makeProject, rmrf, runBin, tasksDoc } from './helpers.mjs';

const checkedGroup = (n, title) => ({ n, title, tasks: [{ id: `${n}.1`, text: '任务；验证：true', checked: true }] });
const pendingGroup = (n, title) => ({ n, title, tasks: [{ id: `${n}.1`, text: '任务；验证：true' }] });
const expectedRoutes = deriveSnapshotRoutes(loadMapping(defaultMappingPath()));
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let seq = 0;
function changeName(prefix) {
  seq += 1;
  return `${prefix}-${process.pid}-${seq}`;
}

const stageDir = (change) => path.join('/tmp/spec-flow', change);
function writeProgress(change, text) {
  fs.mkdirSync(stageDir(change), { recursive: true });
  fs.writeFileSync(path.join(stageDir(change), 'progress.md'), text);
}

test('recover：SEGMENT=plan（未落档）与归档 done', () => {
  const project = makeProject();
  try {
    const planning = changeName('recover-plan');
    makeChange(project, planning, { tasks: '' });
    const plan = runBin('recover', ['--change', planning, '--repo', project], { cwd: project });
    assert.equal(plan.code, 0);
    assert.match(plan.stdout, /SEGMENT=plan/);
    assert.match(plan.stdout, /VERDICT plan/);
    assert.match(plan.stdout, /NEXT=回规划/);

    makeChange(project, '2026-01-01-archived-one', { archived: true, tasks: tasksDoc([checkedGroup(1, '组')]) });
    const archived = runBin('recover', ['--change', 'archived-one', '--repo', project], { cwd: project });
    assert.equal(archived.code, 0);
    assert.match(archived.stdout, /SEGMENT=done/);
    assert.match(archived.stdout, /state=archived/);
    assert.match(archived.stdout, /VERDICT done/);
  } finally {
    rmrf(project);
  }
});

test('recover：当前最小编号未完成组与 tasks 全勾', () => {
  const project = makeProject();
  try {
    const applying = changeName('recover-apply');
    makeChange(project, applying, { tasks: tasksDoc([checkedGroup(1, '第一组'), pendingGroup(2, '第二组')]) });
    const apply = runBin('recover', ['--change', applying, '--repo', project], { cwd: project });
    assert.equal(apply.code, 0);
    assert.match(apply.stdout, /SEGMENT=apply/);
    assert.match(apply.stdout, /GROUP 2 第二组/);
    assert.match(apply.stdout, /TASK 2\.1 任务；验证：true/);
    assert.match(apply.stdout, /NEXT=执行：再加载 spec-apply，从组 2 继续/);
    assert.match(apply.stdout, /VERDICT apply/);

    const done = changeName('recover-done');
    makeChange(project, done, { tasks: tasksDoc([checkedGroup(1, '组')]) });
    const finished = runBin('recover', ['--change', done, '--repo', project], { cwd: project });
    assert.equal(finished.code, 0);
    assert.match(finished.stdout, /SEGMENT=done/);
  } finally {
    rmrf(project);
  }
});

test('recover：legacy 登记簿、缺快照与只读', () => {
  const project = makeProject();
  const change = changeName('recover-legacy');
  try {
    makeChange(project, change, { tasks: tasksDoc([pendingGroup(1, '组')]) });
    writeProgress(change, '# 台账\n\n| 任务 | 状态 |\n| --- | --- |\n| 1.1 | 在途 |\n');
    const result = runBin('recover', ['--change', change, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /registry=legacy/);
    assert.match(result.stdout, /snapshot=missing/);
    assert.match(result.stdout, /GROUP 1 组/);
    assert.doesNotMatch(result.stdout, /^WINDOW /m);
    assert.equal(fs.existsSync(path.join('/tmp/spec-flow', change, 'routing.md')), false);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 35);
  } finally {
    rmrf(project);
    rmrf(stageDir(change));
  }
});

test('recover：大 tasks.md 输出仍有界，且含当前组任务行', () => {
  const project = makeProject();
  const change = changeName('recover-big');
  try {
    const groups = Array.from({ length: 6 }, (_, g) => ({
      n: g + 1,
      title: `大组 ${g + 1}`,
      tasks: Array.from({ length: 6 }, (_, i) => ({
        id: `${g + 1}.${i + 1}`,
        text: `需求描述${'补充说明'.repeat(30)}；验证：node -e "process.exit(0)"`,
      })),
    }));
    const tasks = tasksDoc(groups);
    const dir = makeChange(project, change, { tasks });
    writeProgress(
      change,
      `# 台账\n\n${Array.from({ length: 36 }, (_, i) => `- T${Math.floor(i / 6) + 1}.${(i % 6) + 1} | scope=pkg/a.ts | agent=apply-x | state=done | at=2026-01-01T10:00+08:00 | src=receipt | route=opencode-go/deepseek-v4.1-flash | reason=${'核对通过'.repeat(120)}`).join('\n')}\n`,
    );
    assert.ok(fs.statSync(path.join(dir, 'tasks.md')).size > 10000);
    assert.ok(fs.statSync(path.join('/tmp/spec-flow', change, 'progress.md')).size > 10000);

    const result = runBin('recover', ['--change', change, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    const outputLines = result.stdout.trimEnd().split('\n');
    assert.ok(outputLines.length <= 35, `recover 行数 ${outputLines.length} > 35`);
    assert.ok(Buffer.byteLength(result.stdout) <= 6000, 'recover 输出超过 6KB');
    assert.match(result.stdout, /GROUP 1 大组 1/);
    assert.match(result.stdout, /TASK 1\.1 /);
    assert.match(result.stdout, /registry=v4 active=0/);
    assert.match(result.stdout, /VERDICT apply/);
  } finally {
    rmrf(project);
    rmrf(stageDir(change));
  }
});

test('recover：窗口 fixture 输出 WINDOW 与从就绪窗口继续', () => {
  const project = makeProject();
  const change = changeName('recover-window');
  try {
    makeChange(project, change, {
      tasks: tasksDoc([
        {
          n: 1,
          title: '第一组',
          tasks: [{ id: '1.1', text: '改甲；范围：tools/spec-check/lib/a.mjs；验证：true' }],
        },
        {
          n: 2,
          title: '第二组',
          tasks: [{ id: '2.1', text: '改乙；范围：tools/spec-check/lib/b.mjs；验证：true' }],
        },
      ]),
    });
    const result = runBin('recover', ['--change', change, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /SEGMENT=apply/);
    assert.match(result.stdout, /WINDOW active=0 tasks=2 ids=1\.1,2\.1 parallel=3/);
    assert.match(result.stdout, /^TASK 1\.1 /m);
    assert.match(result.stdout, /^TASK 2\.1 /m);
    assert.match(result.stdout, /NEXT=执行：再加载 spec-apply，从就绪窗口继续（不重跑已完成任务）/);
    assert.doesNotMatch(result.stdout, /^GROUP /m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 35);
    assert.ok(Buffer.byteLength(result.stdout) <= 6000);
  } finally {
    rmrf(project);
    rmrf(stageDir(change));
  }
});

test('recover：active 登记簿（含 src=receipt）输出 WINDOW active= 与本波在途 NEXT', () => {
  const project = makeProject();
  const change = changeName('recover-active');
  try {
    makeChange(project, change, {
      tasks: tasksDoc([
        {
          n: 1,
          title: '第一组',
          tasks: [
            { id: '1.1', text: '改甲；范围：tools/spec-check/lib/a.mjs；验证：true' },
            { id: '1.2', text: '改乙；范围：tools/spec-check/lib/b.mjs；验证：true' },
          ],
        },
      ]),
    });
    writeProgress(
      change,
      `${[
        '# 派发登记簿',
        '- T1.1 | scope=tools/spec-check/lib/a.mjs | agent=apply-1 | state=active | at=2026-01-01T10:00+08:00 | src=receipt | route=opencode-go/deepseek-v4.1-flash | tier=standard | reason=',
        '- T1.2 | scope=tools/spec-check/lib/b.mjs | agent=apply-2 | state=active | at=2026-01-01T10:00+08:00 | src=dispatch | route=opencode-go/deepseek-v4.1-flash | tier=standard | reason=',
      ].join('\n')}\n`,
    );
    const result = runBin('recover', ['--change', change, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /WINDOW active=2 received=1 tasks=2 ids=T1\.1,T1\.2/);
    assert.match(result.stdout, /^TASK T1\.1 /m);
    assert.match(result.stdout, /^TASK T1\.2 /m);
    assert.match(result.stdout, /NEXT=执行：本波在途 2/);
    assert.doesNotMatch(result.stdout, /从就绪窗口继续/);
    assert.doesNotMatch(result.stdout, /^GROUP /m);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 35);
    assert.ok(Buffer.byteLength(result.stdout) <= 6000);
  } finally {
    rmrf(project);
    rmrf(stageDir(change));
  }
});

test('recover：窗口大 tasks 输出 ≤35 行/≤6KB 且含 WINDOW', () => {
  const project = makeProject();
  const change = changeName('recover-big-window');
  try {
    const groups = Array.from({ length: 6 }, (_, g) => ({
      n: g + 1,
      title: `窗口大组 ${g + 1}`,
      tasks: Array.from({ length: 6 }, (_, i) => ({
        id: `${g + 1}.${i + 1}`,
        text: `需求描述${'补充说明'.repeat(30)}；范围：tools/spec-check/lib/g${g + 1}-t${i + 1}.mjs；验证：node -e "process.exit(0)"`,
      })),
    }));
    makeChange(project, change, { tasks: tasksDoc(groups) });
    writeProgress(
      change,
      `# 台账\n\n${Array.from({ length: 36 }, (_, i) => `- T${Math.floor(i / 6) + 1}.${(i % 6) + 1} | scope=tools/spec-check/lib/g${Math.floor(i / 6) + 1}-t${(i % 6) + 1}.mjs | agent=apply-x | state=done | at=2026-01-01T10:00+08:00 | src=receipt | route=opencode-go/deepseek-v4.1-flash | reason=${'核对通过'.repeat(120)}`).join('\n')}\n`,
    );

    const result = runBin('recover', ['--change', change, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    const outputLines = result.stdout.trimEnd().split('\n');
    assert.ok(outputLines.length <= 35, `recover 行数 ${outputLines.length} > 35`);
    assert.ok(Buffer.byteLength(result.stdout) <= 6000, 'recover 输出超过 6KB');
    assert.match(result.stdout, /^WINDOW active=0 tasks=3 ids=1\.1,1\.2,1\.3 parallel=3$/m);
    assert.match(result.stdout, /^TASK 1\.1 /m);
    assert.match(result.stdout, /^DEFER n=33 ids=/m);
    assert.match(result.stdout, /NEXT=执行：再加载 spec-apply，从就绪窗口继续/);
    assert.match(result.stdout, /registry=v4 active=0/);
    assert.match(result.stdout, /VERDICT apply/);
  } finally {
    rmrf(project);
    rmrf(stageDir(change));
  }
});

test('recover：SEGMENT=plan 时 --write-snapshot 拒绝；apply 时写快照并追加 history', () => {
  const project = makeProject();
  const changes = [];
  try {
    const planning = changeName('recover-snap-plan');
    changes.push(planning);
    makeChange(project, planning, { tasks: '' });
    const rejected = runBin('recover', ['--change', planning, '--repo', project, '--write-snapshot'], { cwd: project });
    assert.equal(rejected.code, 2);
    assert.match(rejected.stdout, /!SNAPSHOT write 不适用于 SEGMENT=plan/);

    const applying = changeName('recover-snap-apply');
    changes.push(applying);
    makeChange(project, applying, { tasks: tasksDoc([pendingGroup(1, '组')]) });
    const first = runBin('recover', ['--change', applying, '--repo', project, '--write-snapshot'], { cwd: project });
    assert.equal(first.code, 0);
    assert.match(first.stdout, /snapshot=written/);
    const file = path.join('/tmp/spec-flow', applying, 'routing.md');
    assert.equal(fs.existsSync(file), true);
    const firstText = fs.readFileSync(file, 'utf8');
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
      assert.match(firstText, new RegExp(`^- ${key}=${esc(expectedRoutes[key])}$`, 'm'), key);
    }
    assert.doesNotMatch(firstText, /^- apply=/m);

    const readOnly = runBin('recover', ['--change', applying, '--repo', project], { cwd: project });
    assert.equal(readOnly.code, 0);
    assert.match(readOnly.stdout, /snapshot=present stage=apply apply=pool\(light,standard,heavy\) verify=/);

    const second = runBin('recover', ['--change', applying, '--repo', project, '--write-snapshot', '--model', 'apply=zai/glm-5.3-flash'], { cwd: project });
    assert.equal(second.code, 0);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /^- apply=zai\/glm-5\.3-flash$/m);
    assert.match(text, /^- apply_fallback=none$/m);
    assert.doesNotMatch(text, /^- apply_(light|standard|heavy)(_fallback)?=/m);
    assert.match(text, /- history=.* form pool -> flat$/m);
    assert.match(text, /source=--model/);
    assert.match(text, /overrides=apply/);
  } finally {
    rmrf(project);
    for (const change of changes) rmrf(path.join('/tmp/spec-flow', change));
  }
});

test('recover：只读模式摘要池形态 apply=pool(light,standard,heavy)', () => {
  const project = makeProject();
  const applying = changeName('recover-pool-summary');
  try {
    makeChange(project, applying, { tasks: tasksDoc([pendingGroup(1, '组')]) });
    const written = runBin('recover', ['--change', applying, '--repo', project, '--write-snapshot'], { cwd: project });
    assert.equal(written.code, 0);
    assert.match(written.stdout, /snapshot=written/);

    const result = runBin('recover', ['--change', applying, '--repo', project], { cwd: project });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /SEGMENT=apply/);
    assert.match(result.stdout, /snapshot=present stage=apply apply=pool\(light,standard,heavy\) verify=/);
    assert.match(result.stdout, /VERDICT apply/);
    assert.ok(result.stdout.trimEnd().split('\n').length <= 35);
    assert.ok(Buffer.byteLength(result.stdout) <= 6000);
  } finally {
    rmrf(project);
    rmrf(path.join('/tmp/spec-flow', applying));
  }
});

test('recover：change-missing 与解析不完整 exit 2', () => {
  const project = makeProject();
  try {
    const missing = runBin('recover', ['--change', 'nope', '--repo', project], { cwd: project });
    assert.equal(missing.code, 1);
    assert.match(missing.stdout, /VERDICT change-missing/);

    const partial = changeName('recover-partial');
    makeChange(project, partial, { tasks: '# Tasks\n\n## 1. 组\n\n- [ ] 1.1 a\n- [] 1.2 b\n' });
    const result = runBin('recover', ['--change', partial, '--repo', project], { cwd: project });
    assert.equal(result.code, 2);
    assert.match(result.stdout, /!TASKS parse-partial/);
    assert.match(result.stdout, /VERDICT unchecked/);
  } finally {
    rmrf(project);
  }
});
