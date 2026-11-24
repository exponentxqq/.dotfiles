// 工件事实：四件套、两材料、tasks.md 分组与勾选、当前组提取、执行环境块、writer 行。
import fs from 'node:fs';
import path from 'node:path';
import { detectWriter } from './skills.mjs';

export function parseTasks(text) {
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  const problems = [];
  const groups = [];
  const tasks = [];
  let currentGroup = null;
  let lastTask = null;

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    const lineNo = index + 1;

    const group = raw.match(/^##\s+(\d+)\.\s+(.+?)\s*$/);
    if (group) {
      const n = Number(group[1]);
      if (groups.some((item) => item.n === n)) problems.push(`重复的组号 ${n}（第 ${lineNo} 行）`);
      currentGroup = { n, title: group[2].trim(), line: lineNo };
      groups.push(currentGroup);
      lastTask = null;
      continue;
    }
    if (/^##\s+/.test(raw)) {
      currentGroup = null;
      lastTask = null;
      continue;
    }

    const task = raw.match(/^(\s*)-\s*\[([ xX])\]\s+(\d+)\.(\d+)\s*(.*)$/);
    if (task) {
      const [, , mark, groupNo, taskNo, rest] = task;
      const id = `${groupNo}.${taskNo}`;
      if (!currentGroup) problems.push(`任务 ${id} 不在编号组内（第 ${lineNo} 行）`);
      else if (Number(groupNo) !== currentGroup.n) {
        problems.push(`任务 ${id} 的编号与组 ${currentGroup.n} 不一致（第 ${lineNo} 行）`);
      }
      if (tasks.some((item) => item.id === id)) problems.push(`重复的任务编号 ${id}（第 ${lineNo} 行）`);
      lastTask = { id, group: Number(groupNo), checked: mark !== ' ', text: rest.trim(), extra: [], line: lineNo };
      tasks.push(lastTask);
      continue;
    }
    if (/^\s*-\s*\[[^\]]*\]\s*\d+\.\d+/.test(raw)) {
      problems.push(`无法识别的勾选标记（第 ${lineNo} 行）`);
      continue;
    }
    if (lastTask && /^\s+\S/.test(raw)) {
      lastTask.extra.push(raw.trim());
      continue;
    }
    if (!/^\s/.test(raw)) lastTask = null;
  }

  const checked = tasks.filter((item) => item.checked).length;
  const uncheckedTasks = tasks.filter((item) => !item.checked);
  const pendingGroups = groups.filter((group) => uncheckedTasks.some((task) => task.group === group.n));
  const activeGroup = pendingGroups.length
    ? pendingGroups.reduce((best, group) => (group.n < best.n ? group : best))
    : null;

  return {
    groups,
    tasks,
    total: tasks.length,
    checked,
    unchecked: tasks.length - checked,
    currentGroup: activeGroup,
    currentTasks: activeGroup ? uncheckedTasks.filter((task) => task.group === activeGroup.n) : [],
    parse: problems.length ? 'partial' : 'ok',
    problems,
    empty: tasks.length === 0,
  };
}

const truncate = (text, max) => {
  const value = String(text ?? '');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
};

/**
 * 当前最小编号未完成组：组标题 + 本组未勾选任务原文（含续行）。
 * 上限 maxTasks 行、每行 maxChars 字符；超出部分折叠成一行计数。
 */
export function currentGroupLines(parsed, { maxTasks = 12, maxChars = 200 } = {}) {
  if (!parsed || !parsed.currentGroup) return [];
  const out = [`GROUP ${parsed.currentGroup.n} ${parsed.currentGroup.title}`];
  const pending = parsed.currentTasks;
  const shown = pending.slice(0, Math.max(0, maxTasks));
  for (const task of shown) {
    const text = [task.text, ...task.extra].join(' ').replace(/\s+/g, ' ').trim();
    out.push(`TASK ${task.id} ${truncate(text, maxChars)}`);
  }
  if (pending.length > shown.length) {
    out.push(`TASK …(+${pending.length - shown.length} 项未列出，见 tasks.md)`);
  }
  return out;
}

/** 执行环境块：隔离（worktree）/ 直用主工作区 / 缺失。只认 design.md。 */
export function parseIsolation(designText) {
  const text = String(designText ?? '');
  if (!text) return { mode: 'unknown', repos: [], evidence: null };
  const lines = text.split(/\r?\n/);
  const index = lines.findIndex((line) => /执行环境|worktree/i.test(line));
  if (index === -1) return { mode: 'unknown', repos: [], evidence: null };
  const block = lines.slice(index, index + 12).join('\n');
  const repos = [];
  // 权威 schema（spec-workflow/refs/worktree.md）：`布局：<仓> → <worktree 路径> @ feature/<change>；…`
  for (const match of block.matchAll(/([^\s；。→：:]+)\s*→\s*([^\s；。@]+)\s*@\s*feature\/([^\s；。]+)/g)) {
    repos.push({ name: match[1], path: match[2], branch: `feature/${match[3]}` });
  }
  // 兼容表格式执行环境块（仓 | worktree | 分支）。
  if (repos.length === 0) {
    for (const line of block.split(/\r?\n/)) {
      if (!/^\s*\|/.test(line)) continue;
      const cells = line.split('|').map((cell) => cell.trim()).filter(Boolean);
      if (cells.length < 2) continue;
      if (/^:?-{2,}/.test(cells[0]) || /^:?-{2,}/.test(cells[1])) continue;
      if (!/\/|feature\//i.test(cells[1])) continue;
      repos.push({ name: cells[0], path: cells[1] });
    }
  }
  const declared = block.match(/执行环境[：:]\s*(隔离|直用主工作区|非隔离)/);
  const direct = declared ? declared[1] !== '隔离' : /直用主工作区|非隔离/.test(block);
  const mentionsWorktree = /worktree/i.test(block) || repos.length > 0;
  const mode = direct ? 'none' : mentionsWorktree ? 'worktree' : 'unknown';
  return { mode, repos, evidence: truncate(lines[index].trim(), 120) };
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

function hasSpecDelta(changeDir) {
  const specsDir = path.join(changeDir, 'specs');
  let entries;
  try {
    entries = fs.readdirSync(specsDir, { withFileTypes: true });
  } catch {
    return false;
  }
  return entries.some((entry) => {
    if (!entry.isDirectory()) return false;
    return fs.existsSync(path.join(specsDir, entry.name, 'spec.md'));
  });
}

const nonEmpty = (text) => typeof text === 'string' && text.trim().length > 0;

/**
 * @returns {{dir, exists, artifacts: object, artifactCount, materials: object, materialCount,
 *            demos: boolean, tasks: object|null, designText: string|null, isolation: object, writer: object|null}}
 */
export function readChange(repo, change, { skillsRoot = null } = {}) {
  const dir = path.join(repo, 'openspec', 'changes', change);
  const exists = fs.existsSync(dir) && fs.statSync(dir).isDirectory();
  const proposal = exists ? readText(path.join(dir, 'proposal.md')) : null;
  const design = exists ? readText(path.join(dir, 'design.md')) : null;
  const tasksText = exists ? readText(path.join(dir, 'tasks.md')) : null;
  const specs = exists && hasSpecDelta(dir);
  const codeDesign = exists ? readText(path.join(dir, 'code-design.md')) : null;
  const diffMatrix = exists ? readText(path.join(dir, 'diff-matrix.md')) : null;
  const decisions = exists ? readText(path.join(dir, 'decisions.md')) : null;

  const artifacts = {
    proposal: nonEmpty(proposal),
    design: nonEmpty(design),
    tasks: nonEmpty(tasksText),
    specs,
  };
  const materials = {
    codeDesign: nonEmpty(codeDesign),
    matrix: nonEmpty(diffMatrix) || nonEmpty(decisions),
    matrixName: nonEmpty(diffMatrix) ? 'diff-matrix.md' : nonEmpty(decisions) ? 'decisions.md' : null,
  };
  const tasks = nonEmpty(tasksText) ? parseTasks(tasksText) : null;
  const isolation = parseIsolation(design);

  return {
    dir,
    exists,
    artifacts,
    artifactCount: Object.values(artifacts).filter(Boolean).length,
    materials,
    materialCount: [materials.codeDesign, materials.matrix].filter(Boolean).length,
    demos: exists && fs.existsSync(path.join(dir, 'demos')),
    tasks,
    tasksText,
    designText: design,
    isolation,
    writer: detectWriter(design, skillsRoot),
  };
}
