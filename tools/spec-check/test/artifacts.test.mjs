import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { EXEC_ENV_LINE, makeChange, makeProject, makeSkillsRoot, rmrf, tasksDoc, tempDir, write } from './helpers.mjs';
import {
  computeWindow,
  currentGroupLines,
  normalizeScopePath,
  parseIsolation,
  parseScopeField,
  parseTasks,
  readChange,
  scopesOverlap,
  windowLines,
} from '../lib/artifacts.mjs';

const emptyRegistry = () => ({ active: [] });

test('parseTasks：分组、勾选态与当前组', () => {
  const parsed = parseTasks(
    tasksDoc([
      { n: 1, title: '第一组', tasks: [{ id: '1.1', text: '完成；验证：true', checked: true }, { id: '1.2', text: '待做；验证：true' }] },
      { n: 2, title: '第二组', tasks: [{ id: '2.1', text: '后续；验证：true', checked: true }] },
    ]),
  );
  assert.equal(parsed.total, 3);
  assert.equal(parsed.checked, 2);
  assert.equal(parsed.unchecked, 1);
  assert.equal(parsed.currentGroup.n, 1);
  assert.deepEqual(parsed.currentTasks.map((task) => task.id), ['1.2']);
  assert.equal(parsed.parse, 'ok');
});

test('当前组提取：续行并入、行数与字符有界、超限折叠', () => {
  const parsed = parseTasks(`# T\n\n## 1. G\n\n- [ ] 1.1 主句\n  验证：true\n- [ ] 1.2 ${'x'.repeat(300)}\n`);
  assert.deepEqual(parsed.tasks[0].extra, ['验证：true']);
  const lines = currentGroupLines(parsed, { maxTasks: 1, maxChars: 20 });
  assert.equal(lines[0], 'GROUP 1 G');
  assert.equal(lines[1], 'TASK 1.1 主句 验证：true');
  assert.match(lines.at(-1), /\(\+1 项未列出/);
  assert.ok(lines.length <= 4);
  assert.ok(lines.every((line) => line.length <= 220));
});

test('tasks 为空与非编号节不计入任务', () => {
  const empty = parseTasks('# Tasks\n\n## Workflow follow-up\n\n- 用户决定提交范围\n');
  assert.equal(empty.empty, true);
  assert.equal(empty.currentGroup, null);
  assert.equal(empty.parse, 'ok');
});

test('parse=partial：任务不在组内、勾选标记异常、组号不一致、重复编号', () => {
  assert.equal(parseTasks('- [ ] 1.1 无组\n').parse, 'partial');
  assert.equal(parseTasks('# T\n\n## 1. G\n\n- [] 1.1 坏标记\n').parse, 'partial');
  assert.equal(parseTasks('# T\n\n## 1. G\n\n- [ ] 2.1 组号错\n').parse, 'partial');
  assert.equal(parseTasks('# T\n\n## 1. G\n\n- [ ] 1.1 a\n- [ ] 1.1 b\n').parse, 'partial');
  assert.equal(parseTasks('# T\n\n## 1. G\n\n- [ ] 1.1 a\n\n## 1. H\n\n- [ ] 1.2 b\n').parse, 'partial');
});

test('parseIsolation：权威单行 schema、直用主工作区、缺失与表格兼容', () => {
  const env = parseIsolation(`## 决策\n${EXEC_ENV_LINE('demo')}\n`);
  assert.equal(env.mode, 'worktree');
  assert.deepEqual(env.repos.map((repo) => repo.name), ['dotfiles']);
  assert.equal(env.repos[0].branch, 'feature/demo');

  assert.equal(parseIsolation('- 执行环境：直用主工作区。创建于 2026-01-01\n').mode, 'none');
  assert.equal(parseIsolation('无关内容\n').mode, 'unknown');
  const table = parseIsolation('| 仓 | worktree | 分支 |\n| --- | --- | --- |\n| dotfiles | /tmp/wt | feature/x |\n');
  assert.equal(table.mode, 'worktree');
  assert.equal(table.repos[0].path, '/tmp/wt');
});

test('readChange：四件套、两材料、writer 行与缺失目录', () => {
  const project = makeProject({ git: false });
  const skillsRoot = makeSkillsRoot(tempDir('spec-check-skills-'));
  try {
    makeChange(project, 'demo', {
      materials: true,
      designExtra: `${EXEC_ENV_LINE('demo')}\n栈识别结论：纯文档 → writing-skills`,
    });
    const info = readChange(project, 'demo', { skillsRoot });
    assert.equal(info.exists, true);
    assert.equal(info.artifactCount, 4);
    assert.equal(info.materialCount, 2);
    assert.equal(info.materials.matrixName, 'diff-matrix.md');
    assert.equal(info.isolation.mode, 'worktree');
    assert.equal(info.writer.name, 'writing-skills');

    const partial = makeChange(project, 'partial', { artifacts: 'partial', materials: false });
    const partialInfo = readChange(project, 'partial', { skillsRoot });
    assert.equal(partialInfo.artifactCount, 3);
    assert.equal(partialInfo.materialCount, 0);
    assert.equal(partialInfo.writer, null);
    assert.ok(partial);

    const missing = readChange(project, 'no-such-change');
    assert.equal(missing.exists, false);
    assert.equal(missing.artifactCount, 0);
    assert.equal(missing.tasks, null);
  } finally {
    rmrf(project);
    rmrf(skillsRoot);
  }
});

test('readChange 兼容 decisions.md 与 code-design.md', () => {
  const project = makeProject({ git: false });
  try {
    const dir = makeChange(project, 'serial');
    write(path.join(dir, 'code-design.md'), '# Code Design\n');
    write(path.join(dir, 'decisions.md'), '# Decisions\n');
    const info = readChange(project, 'serial');
    assert.equal(info.materialCount, 2);
    assert.equal(info.materials.matrixName, 'decisions.md');
  } finally {
    rmrf(project);
  }
});

test('parseTasks 范围：字段解析（字段/空/无/续行/非法）', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 改文档；范围：docs/a.md, `docs/b/`；验证：true',
      '- [ ] 1.2 零写仓；范围：无；验证：true',
      '- [ ] 1.3 无范围；验证：true',
      '- [ ] 1.4 续行范围',
      '  范围：tools/c.mjs；验证：true',
      '- [ ] 1.5 非法 brace；范围：src/{a,b}；验证：true',
      '- [ ] 1.6 非法绝对；范围：/tmp/x；验证：true',
      '- [ ] 1.7 非法上跳；范围：src/../x；验证：true',
      '',
    ].join('\n'),
  );
  const byId = Object.fromEntries(parsed.tasks.map((task) => [task.id, task]));
  assert.deepEqual(byId['1.1'].scope, ['docs/a.md', 'docs/b']);
  assert.deepEqual(byId['1.2'].scope, []);
  assert.equal(byId['1.3'].scope, null);
  assert.deepEqual(byId['1.4'].scope, ['tools/c.mjs']);
  assert.equal(byId['1.5'].scope, null);
  assert.equal(byId['1.6'].scope, null);
  assert.equal(byId['1.7'].scope, null);
  assert.equal(parsed.parse, 'ok');
});

test('parseScopeField：字段/空/无/非法取值与归一', () => {
  assert.deepEqual(parseScopeField('改文件；范围：tools/a.mjs, tools/b/；验证：node --test'), ['tools/a.mjs', 'tools/b']);
  assert.deepEqual(parseScopeField('范围：`tools/a.mjs` , `docs/` ；验证：true'), ['tools/a.mjs', 'docs']);
  assert.deepEqual(parseScopeField('范围：a/b'), ['a/b']);
  assert.deepEqual(parseScopeField('零写仓；范围：无；验证：true'), []);
  assert.equal(parseScopeField('无范围；验证：true'), null);
  assert.equal(parseScopeField(''), null);
  assert.equal(parseScopeField('范围：src/{a,b}；验证：true'), null);
  assert.equal(parseScopeField('范围：/home/xuqinqin/x；验证：true'), null);
  assert.equal(parseScopeField('范围：a/../b；验证：true'), null);
  assert.equal(parseScopeField('范围：src/*.mjs；验证：true'), null);
});

test('normalizeScopePath 与 scopesOverlap：归一与 §2 前缀判据', () => {
  assert.equal(normalizeScopePath('  `src/a/`  '), 'src/a');
  assert.equal(normalizeScopePath('docs/b.md'), 'docs/b.md');
  assert.equal(scopesOverlap(['a/b'], ['a/b']), true);
  assert.equal(scopesOverlap(['a/b'], ['a/b/c']), true);
  assert.equal(scopesOverlap(['a/b/c'], ['a/b']), true);
  assert.equal(scopesOverlap(['a'], ['a/b']), true);
  assert.equal(scopesOverlap(['a/b.ts'], ['a/b']), false);
  assert.equal(scopesOverlap(['a/b'], ['a/b.ts']), false);
  assert.equal(scopesOverlap(['a/b'], ['c/d']), false);
  assert.equal(scopesOverlap(['a/b/'], ['a/b/c']), true);
  assert.equal(scopesOverlap(parseScopeField('范围：a/b/；验证：x'), parseScopeField('范围：a/b/c；验证：x')), true);
  assert.equal(scopesOverlap([], ['a/b']), false);
  assert.equal(scopesOverlap(['a/b'], []), false);
  assert.equal(scopesOverlap([], []), false);
});

test('computeWindow：跨组就绪窗口、冲突延后并继续扫描、空 scope 不冲突', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 第一组',
      '',
      '- [ ] 1.1 改甲；范围：a/x.mjs；验证：true',
      '- [ ] 1.2 改乙；范围：a/x.mjs/y；验证：true',
      '- [ ] 1.3 改丙；范围：b/x.mjs；验证：true',
      '',
      '## 2. 第二组',
      '',
      '- [ ] 2.1 改丁；范围：c/x.mjs；验证：true',
      '- [ ] 2.2 改戊；范围：b/x.mjs/z；验证：true',
      '- [ ] 2.3 改己；范围：无；验证：true',
      '- [ ] 2.4 改庚；范围：d/x.mjs；验证：true',
      '',
    ].join('\n'),
  );
  const result = computeWindow(parsed, emptyRegistry(), { parallelism: 4 });
  assert.equal(result.legacy, false);
  assert.equal(result.mode, 'window');
  assert.equal(result.parallelism, 4);
  assert.deepEqual(result.window.map((task) => task.id), ['1.1', '1.3', '2.1', '2.3']);
  assert.deepEqual(result.deferred, [
    { id: '1.2', why: 'conflict:1.1' },
    { id: '2.2', why: 'conflict:1.3' },
    { id: '2.4', why: 'cap' },
  ]);
  assert.deepEqual(result.scopeUnknown, []);
  assert.deepEqual(result.active, []);
  // registry 缺失按空处理
  assert.equal(computeWindow(parsed, null).mode, 'window');
  assert.equal(computeWindow(parsed).mode, 'window');
});

test('computeWindow：parallelism 默认 3、上限截断与空 scope 兼容', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 改甲；范围：a/x；验证：true',
      '- [ ] 1.2 零写仓；范围：无；验证：true',
      '- [ ] 1.3 改乙；范围：a/x；验证：true',
      '- [ ] 1.4 改丙；范围：b/x；验证：true',
      '- [ ] 1.5 改丁；范围：c/x；验证：true',
      '',
    ].join('\n'),
  );
  const result = computeWindow(parsed, emptyRegistry());
  assert.equal(result.parallelism, 3);
  assert.deepEqual(result.window.map((task) => task.id), ['1.1', '1.2', '1.4']);
  assert.deepEqual(result.deferred, [
    { id: '1.3', why: 'conflict:1.1' },
    { id: '1.5', why: 'cap' },
  ]);
  const one = computeWindow(parsed, emptyRegistry(), { parallelism: 1 });
  assert.equal(one.parallelism, 1);
  assert.deepEqual(one.window.map((task) => task.id), ['1.1']);
  assert.equal(one.deferred.length, 4);
});

test('computeWindow：active+received 模式不计算下一窗口', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 改甲；范围：a/x；验证：true',
      '- [ ] 1.2 改乙；范围：b/x；验证：true',
      '',
    ].join('\n'),
  );
  const registry = {
    active: [
      { task: 'T1.1@r2', scope: 'a/x', agent: 'apply-1', state: 'active', src: 'dispatch' },
      { task: 'T1.2', scope: 'b/x', agent: 'apply-2', state: 'active', src: 'receipt' },
    ],
  };
  const result = computeWindow(parsed, registry, { parallelism: 3 });
  assert.equal(result.legacy, false);
  assert.equal(result.mode, 'active');
  assert.deepEqual(result.window, []);
  assert.deepEqual(result.deferred, []);
  assert.deepEqual(
    result.active.map((entry) => ({ task: entry.task, src: entry.src, received: entry.received })),
    [
      { task: 'T1.1@r2', src: 'dispatch', received: false },
      { task: 'T1.2', src: 'receipt', received: true },
    ],
  );
});

test('computeWindow/windowLines：legacy 全无 scope 回退组序输出', () => {
  const parsed = parseTasks(
    tasksDoc([
      { n: 1, title: '第一组', tasks: [{ id: '1.1', text: '旧任务一；验证：true' }, { id: '1.2', text: '旧任务二；验证：true', checked: true }] },
      { n: 2, title: '第二组', tasks: [{ id: '2.1', text: '旧任务三；验证：true' }] },
    ]),
  );
  const result = computeWindow(parsed, emptyRegistry());
  assert.equal(result.legacy, true);
  assert.equal(result.mode, 'legacy');
  assert.deepEqual(result.active, []);
  const lines = windowLines(parsed, emptyRegistry(), { maxTasks: 4, maxChars: 80 });
  assert.deepEqual(lines, currentGroupLines(parsed, { maxTasks: 4, maxChars: 80 }));
  assert.equal(lines[0], 'GROUP 1 第一组');
  assert.ok(lines[1].startsWith('TASK 1.1 旧任务一'));
});

test('computeWindow：scopeUnknown 入 !SCOPE 源数据并被跳过', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 有范围；范围：a/x；验证：true',
      '- [ ] 1.2 缺范围；验证：true',
      '- [ ] 1.3 非法绝对；范围：/etc/x；验证：true',
      '- [ ] 1.4 非法 brace；范围：src/{a,b}；验证：true',
      '',
      '## 2. 第二组',
      '',
      '- [ ] 2.1 有范围；范围：b/x；验证：true',
      '',
    ].join('\n'),
  );
  const result = computeWindow(parsed, emptyRegistry());
  assert.equal(result.legacy, false);
  assert.equal(result.mode, 'window');
  assert.deepEqual(result.window.map((task) => task.id), ['1.1', '2.1']);
  assert.deepEqual(result.scopeUnknown, ['1.2', '1.3', '1.4']);
  assert.deepEqual(result.deferred, []);
});

test('computeWindow：无显式 scope 时按登记簿最近一条非空 scope 回退', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 有范围；范围：a/x；验证：true',
      '- [ ] 1.2 登记簿有范围；验证：true',
      '',
    ].join('\n'),
  );
  const entries = [
    { task: 'T1.2@r1', scope: 'old/x', state: 'void', src: 'receipt' },
    { task: 'T1.2@r2', scope: 'a/x/y', state: 'void', src: 'dispatch' },
  ];
  const registry = { active: [], entries, voided: entries };
  const result = computeWindow(parsed, registry);
  assert.equal(result.legacy, false);
  assert.deepEqual(result.scopeUnknown, []);
  assert.deepEqual(result.window.map((task) => task.id), ['1.1']);
  assert.deepEqual(result.deferred, [{ id: '1.2', why: 'conflict:1.1' }]);
});

test('windowLines：window 模式输出 WINDOW/TASK/DEFER 行', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 改甲；范围：a/x；验证：true',
      '- [ ] 1.2 改乙；范围：a/x/y；验证：true',
      '- [ ] 1.3 改丙；范围：b/x；验证：true',
      '',
      '## 2. 第二组',
      '',
      '- [ ] 2.1 改丁；范围：c/x；验证：true',
      '',
    ].join('\n'),
  );
  const lines = windowLines(parsed, emptyRegistry(), { parallelism: 3 });
  assert.equal(lines[0], 'WINDOW active=0 tasks=3 ids=1.1,1.3,2.1 parallel=3');
  const taskLines = lines.filter((line) => /^TASK \d+\.\d+ /.test(line));
  assert.equal(taskLines.length, 3);
  assert.ok(taskLines[0].startsWith('TASK 1.1 改甲'));
  assert.ok(taskLines[1].startsWith('TASK 1.3 改丙'));
  assert.ok(taskLines[2].startsWith('TASK 2.1 改丁'));
  assert.equal(lines.at(-1), 'DEFER n=1 ids=1.2(conflict=1.1)');
  assert.ok(lines.every((line) => line.length <= 200 + 40));
});

test('windowLines：active 模式输出 WINDOW active/received 与活动任务', () => {
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      '- [ ] 1.1 活动一；范围：a/x；验证：true',
      '- [ ] 1.2 活动二；范围：b/x；验证：true',
      '',
    ].join('\n'),
  );
  const registry = {
    active: [
      { task: 'T1.1@r2', scope: 'a/x', agent: 'apply-1', state: 'active', src: 'dispatch' },
      { task: 'T1.2', scope: 'b/x', agent: 'apply-2', state: 'active', src: 'receipt' },
    ],
  };
  const lines = windowLines(parsed, registry, { parallelism: 3 });
  assert.ok(lines[0].startsWith('WINDOW active=2 received=1 tasks=2 ids='));
  assert.ok(lines[0].includes('1.1') && lines[0].includes('1.2'));
  assert.ok(lines[0].indexOf('1.1') < lines[0].indexOf('1.2'));
  const taskLines = lines.filter((line) => line.startsWith('TASK '));
  assert.equal(taskLines.length, 2);
  assert.ok(taskLines[0].includes('活动一'));
  assert.ok(taskLines[1].includes('活动二'));
  const bounded = windowLines(parsed, registry, { maxTasks: 1 });
  assert.ok(bounded.length <= 4);
  assert.ok(bounded.some((line) => /\(\+\d+/.test(line)));
});

test('windowLines：有界折叠（maxTasks/maxChars）与 DEFER 截断', () => {
  const long = '改文件' + 'x'.repeat(300);
  const parsed = parseTasks(
    [
      '# Tasks',
      '',
      '## 1. 组',
      '',
      `- [ ] 1.1 ${long}；范围：s1/x；验证：true`,
      `- [ ] 1.2 ${long}；范围：s2/x；验证：true`,
      `- [ ] 1.3 ${long}；范围：s3/x；验证：true`,
      `- [ ] 1.4 ${long}；范围：s4/x；验证：true`,
      '- [ ] 1.5 冲突一；范围：s1/x/y；验证：true',
      '- [ ] 1.6 冲突二；范围：s1/x/z；验证：true',
      '- [ ] 1.7 冲突三；范围：s1/x/w；验证：true',
      '',
    ].join('\n'),
  );
  const lines = windowLines(parsed, emptyRegistry(), { parallelism: 4, maxTasks: 2, maxChars: 40 });
  assert.ok(lines[0].startsWith('WINDOW active=0 tasks=4 ids='));
  const realTasks = lines.filter((line) => /^TASK \d+\.\d+ /.test(line));
  assert.equal(realTasks.length, 2);
  assert.ok(realTasks.every((line) => line.length <= 'TASK 1.1 '.length + 40));
  assert.ok(lines.some((line) => /\(\+2/.test(line)));
  const deferLine = lines.find((line) => line.startsWith('DEFER '));
  assert.ok(deferLine, '应有 DEFER 行');
  assert.ok(deferLine.startsWith('DEFER n=3 ids=1.5('));
  assert.ok(deferLine.length <= 40 + 'DEFER n=3 ids='.length);
  assert.ok(lines.length <= 5);
});
