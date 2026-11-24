import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { EXEC_ENV_LINE, makeChange, makeProject, makeSkillsRoot, rmrf, tasksDoc, tempDir, write } from './helpers.mjs';
import { currentGroupLines, parseIsolation, parseTasks, readChange } from '../lib/artifacts.mjs';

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
