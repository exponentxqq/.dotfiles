// 工件事实：四件套、两材料、tasks.md 分组/勾选/范围（v4.1）与就绪窗口提取、执行环境块、writer 行。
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
      lastTask = { id, group: Number(groupNo), checked: mark !== ' ', text: rest.trim(), extra: [], line: lineNo, scope: null };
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

  for (const task of tasks) {
    task.scope = parseScopeField([task.text, ...task.extra].join('\n'));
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

// 范围：段在任务行（含续行）内，须位于行首或 `；` 分隔符后，且取值到 `；验证：` 或行尾止，
// 避免误认描述里被反引号引用、后接其他分句的字面提及。
const SCOPE_FIELD = /(?:^|[；;\r\n])[ \t]*范围[：:][ \t]*([^；;\r\n]*)(?=[；;]\s*验证[：:]|[\r\n]|$)/;

/** 归一化 scope 路径：去空白、去反引号、去行尾 `/`。 */
export function normalizeScopePath(value) {
  return String(value ?? '')
    .replace(/`/g, '')
    .trim()
    .replace(/\/+$/, '')
    .trim();
}

function isValidScopePath(value) {
  if (!value) return false;
  if (value.startsWith('/')) return false;
  if (/[{}*?\[\]]/.test(value)) return false;
  if (value.split('/').includes('..')) return false;
  return true;
}

/**
 * 解析 `范围：` 段：无标记 → null；`范围：无` → []；取值非法（brace/glob/绝对路径/`..`）→ null；
 * 否则返回归一化后的仓内相对路径数组。
 */
export function parseScopeField(text) {
  const source = String(text ?? '').replace(/\r\n/g, '\n');
  const match = SCOPE_FIELD.exec(source);
  if (!match) return null;
  const raw = match[1].replace(/`/g, '').trim();
  if (!raw) return null;
  if (raw === '无') return [];
  const parts = raw.split(/[,，]/).map(normalizeScopePath);
  if (parts.length === 0 || parts.some((part) => !isValidScopePath(part))) return null;
  return parts;
}

/** §2 重叠判据：归一化后相等，或一方以另一方 + `/` 开头。 */
export function scopesOverlap(a, b) {
  const left = Array.isArray(a) ? a : [];
  const right = Array.isArray(b) ? b : [];
  for (const rawA of left) {
    const x = normalizeScopePath(rawA);
    if (!x) continue;
    for (const rawB of right) {
      const y = normalizeScopePath(rawB);
      if (!y) continue;
      if (x === y || x.startsWith(`${y}/`) || y.startsWith(`${x}/`)) return true;
    }
  }
  return false;
}

const taskFullText = (task) => [task?.text ?? '', ...(Array.isArray(task?.extra) ? task.extra : [])].join('\n');

function registryTaskId(value) {
  return String(value ?? '')
    .trim()
    .replace(/@r\d+$/i, '')
    .replace(/^T(?=\d)/i, '');
}

/**
 * 就绪窗口：legacy（全 tasks.md 无显式范围）/ active（登记簿有在途波）/ window 三态。
 * 窗口按 tasks.md 文件序扫描未勾选任务，冲突或超出 parallelism 的入 deferred，缺 scope 的入 scopeUnknown。
 */
export function computeWindow(parsed, registry, { parallelism = 3 } = {}) {
  const rawLimit = Number(parallelism);
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.floor(rawLimit) : 3;
  const tasks = Array.isArray(parsed?.tasks) ? parsed.tasks : [];
  const reg = registry && typeof registry === 'object' ? registry : {};
  const activeEntries = Array.isArray(reg.active) ? reg.active : [];
  const active = activeEntries.map((entry) => ({
    task: entry?.task,
    src: entry?.src,
    received: entry?.src === 'receipt',
  }));

  const legacy = !tasks.some(
    (task) => task?.scope != null || SCOPE_FIELD.test(taskFullText(task)),
  );
  if (legacy) {
    return { legacy: true, mode: 'legacy', active, window: [], deferred: [], scopeUnknown: [], parallelism: limit };
  }
  if (active.length > 0) {
    return { legacy: false, mode: 'active', active, window: [], deferred: [], scopeUnknown: [], parallelism: limit };
  }

  const entries = Array.isArray(reg.entries) ? reg.entries : [];
  const registryScopeFor = (taskId) => {
    let found = null;
    for (const entry of entries) {
      if (!entry || typeof entry !== 'object') continue;
      if (registryTaskId(entry.task) !== taskId) continue;
      const raw = typeof entry.scope === 'string' ? entry.scope.trim() : '';
      if (!raw) continue;
      const parts = raw.split(/[,，]/).map(normalizeScopePath).filter(Boolean);
      if (parts.length > 0) found = parts;
    }
    return found;
  };

  const window = [];
  const selected = [];
  const deferred = [];
  const scopeUnknown = [];
  for (const task of tasks) {
    if (task?.checked) continue;
    let scope = task?.scope;
    if (scope === null || scope === undefined) scope = registryScopeFor(task?.id);
    if (scope === null || scope === undefined) {
      scopeUnknown.push(task.id);
      continue;
    }
    if (window.length >= limit) {
      deferred.push({ id: task.id, why: 'cap' });
      continue;
    }
    const scopeList = Array.isArray(scope) ? scope : [];
    let conflict = null;
    if (scopeList.length > 0) {
      for (const chosen of selected) {
        if (chosen.scope.length > 0 && scopesOverlap(scopeList, chosen.scope)) {
          conflict = chosen.id;
          break;
        }
      }
    }
    if (conflict !== null) {
      deferred.push({ id: task.id, why: `conflict:${conflict}` });
      continue;
    }
    window.push(task);
    selected.push({ id: task.id, scope: scopeList });
  }

  return { legacy: false, mode: 'window', active, window, deferred, scopeUnknown, parallelism: limit };
}

function scopeTaskText(task) {
  return [task?.text ?? '', ...(Array.isArray(task?.extra) ? task.extra : [])]
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fitIdsLine(prefix, ids, suffix, maxChars) {
  const value = ids || '-';
  const full = `${prefix}${value}${suffix}`;
  if (full.length <= maxChars) return full;
  const room = maxChars - prefix.length - suffix.length;
  if (room >= 1) return `${prefix}${truncate(value, room)}${suffix}`;
  return truncate(full, maxChars);
}

/**
 * 就绪窗口日志行（受 maxTasks/maxChars 限制，超出折叠计数）：
 * legacy 复用 currentGroupLines；active 输出 WINDOW active/received 与活动任务 TASK；
 * window 输出 WINDOW active=0 … parallel=<p>、窗口任务 TASK 与可选 DEFER 行。
 */
export function windowLines(parsed, registry, { parallelism = 3, maxTasks = 12, maxChars = 200 } = {}) {
  const info = computeWindow(parsed, registry, { parallelism });
  if (info.mode === 'legacy') return currentGroupLines(parsed, { maxTasks, maxChars });

  const taskLimit = Number.isFinite(Number(maxTasks)) ? Math.max(0, Math.floor(Number(maxTasks))) : 12;
  const charLimit = Number.isFinite(Number(maxChars)) && Number(maxChars) > 0 ? Math.floor(Number(maxChars)) : 200;
  const out = [];

  if (info.mode === 'active') {
    const ids = info.active.map((item) => String(item.task ?? '')).filter(Boolean).join(',');
    const received = info.active.filter((item) => item.received).length;
    const prefix = `WINDOW active=${info.active.length} received=${received} tasks=${info.active.length} ids=`;
    out.push(fitIdsLine(prefix, ids, '', charLimit));
    const parsedTasks = Array.isArray(parsed?.tasks) ? parsed.tasks : [];
    const byId = new Map(parsedTasks.map((task) => [task.id, task]));
    const shown = info.active.slice(0, taskLimit);
    for (const item of shown) {
      const id = String(item.task ?? '');
      const task = byId.get(registryTaskId(id));
      const text = task ? scopeTaskText(task) : '';
      out.push(text ? `TASK ${id} ${truncate(text, charLimit)}` : `TASK ${id}`);
    }
    if (info.active.length > shown.length) {
      out.push(truncate(`TASK …(+${info.active.length - shown.length} 项未列出，见 tasks.md)`, charLimit));
    }
    return out;
  }

  const ids = info.window.map((task) => String(task.id ?? '')).filter(Boolean).join(',');
  const prefix = `WINDOW active=0 tasks=${info.window.length} ids=`;
  out.push(fitIdsLine(prefix, ids, ` parallel=${info.parallelism}`, charLimit));
  const shown = info.window.slice(0, taskLimit);
  for (const task of shown) {
    out.push(`TASK ${task.id} ${truncate(scopeTaskText(task), charLimit)}`);
  }
  if (info.window.length > shown.length) {
    out.push(truncate(`TASK …(+${info.window.length - shown.length} 项未列出，见 tasks.md)`, charLimit));
  }
  if (info.deferred.length > 0) {
    const items = info.deferred.map((item) => {
      if (item.why === 'cap') return `${item.id}(cap)`;
      const why = String(item.why ?? '');
      if (why.startsWith('conflict:')) return `${item.id}(conflict=${why.slice('conflict:'.length)})`;
      return `${item.id}(${why})`;
    });
    out.push(truncate(`DEFER n=${info.deferred.length} ids=${items.join(',')}`, charLimit));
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
