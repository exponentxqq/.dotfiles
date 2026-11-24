// 测试共用夹具：临时 openspec 项目、假 skills 根、CLI 子进程封装。只写系统临时目录。
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOOL_ROOT = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
export const REPO_ROOT = path.resolve(TOOL_ROOT, '../..');
export const BIN_DIR = path.join(TOOL_ROOT, 'bin');

export const SKILL_NAMES = [
  'writing-skills',
  'spec-plan',
  'spec-apply',
  'spec-done',
  'spec-workflow',
  'openspec-propose',
  'openspec-explore',
  'openspec-verify-change',
  'openspec-archive-change',
  'grill-me',
];

export function tempDir(prefix = 'spec-check-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

export function rmrf(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

export function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

export function runBin(name, args = [], { cwd = REPO_ROOT, input, env = {} } = {}) {
  const result = spawnSync(process.execPath, [path.join(BIN_DIR, `${name}.mjs`), ...args], {
    cwd,
    input,
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, ...env },
  });
  return { code: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

export function makeSkillsRoot(dir, names = SKILL_NAMES) {
  for (const name of names) {
    write(path.join(dir, name, 'SKILL.md'), `---\nname: ${name}\ndescription: fixture\n---\n`);
  }
  return dir;
}

export function initGit(dir) {
  spawnSync('git', ['init', '-q'], { cwd: dir });
  spawnSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir });
  spawnSync('git', ['config', 'user.name', 'Test'], { cwd: dir });
  return dir;
}

export function makeProject({ git = true } = {}) {
  const dir = tempDir('spec-check-proj-');
  write(path.join(dir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
  fs.mkdirSync(path.join(dir, 'openspec', 'changes', 'archive'), { recursive: true });
  if (git) initGit(dir);
  return dir;
}

export function tasksDoc(groups) {
  const lines = ['# Tasks', ''];
  for (const group of groups) {
    lines.push(`## ${group.n}. ${group.title}`, '');
    for (const task of group.tasks) {
      lines.push(`- [${task.checked ? 'x' : ' '}] ${task.id} ${task.text}`);
      if (task.extra) lines.push(`  ${task.extra}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

/**
 * 在临时项目里造一个变更。
 * @param {string} project
 * @param {string} name 目录名（归档时含日期前缀）
 * @param {{archived?: boolean, tasks?: string, artifacts?: 'full'|'partial', materials?: boolean,
 *          designExtra?: string}} options
 */
export function makeChange(project, name, { archived = false, tasks = null, artifacts = 'full', materials = false, designExtra = '' } = {}) {
  const dir = archived
    ? path.join(project, 'openspec', 'changes', 'archive', name)
    : path.join(project, 'openspec', 'changes', name);
  write(path.join(dir, 'proposal.md'), '# Proposal\n\nfixture\n');
  write(path.join(dir, 'design.md'), `# Design\n\n${designExtra}\n`);
  write(path.join(dir, 'tasks.md'), tasks ?? tasksDoc([{ n: 1, title: '第一组', tasks: [{ id: '1.1', text: '任务一；验证：true' }] }]));
  if (artifacts === 'full') write(path.join(dir, 'specs', 'demo', 'spec.md'), '# Spec Delta\n');
  if (materials) {
    write(path.join(dir, 'code-design.md'), '# Code Design\n');
    write(path.join(dir, 'diff-matrix.md'), '# Diff Matrix\n');
  }
  return dir;
}

export const EXEC_ENV_LINE = (change) =>
  `- 执行环境：隔离。布局：dotfiles → /tmp/worktrees/${change}/dotfiles @ feature/${change}；装配：无；创建于 2026-01-01`;
