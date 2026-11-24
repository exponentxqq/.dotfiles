// git 只读事实：仓库、脏文件、worktree 列表、提交日志、分支包含关系。
import { run } from './proc.mjs';

export function git(cwd, args, opts = {}) {
  return run('git', args, { cwd, ...opts });
}

export function isRepo(cwd) {
  const r = git(cwd, ['rev-parse', '--is-inside-work-tree']);
  return r.ok && r.stdout.trim() === 'true';
}

export function toplevel(cwd) {
  const r = git(cwd, ['rev-parse', '--show-toplevel']);
  return r.ok ? r.stdout.trim() : null;
}

/** 解析 `git status --porcelain`：返回每个条目的状态字母与路径。 */
export function statusPorcelain(cwd) {
  const r = git(cwd, ['status', '--porcelain']);
  if (!r.ok) return { ok: false, files: [], error: r };
  const files = [];
  for (const raw of r.stdout.split('\n')) {
    if (!raw.trim()) continue;
    const x = raw[0] ?? ' ';
    const y = raw[1] ?? ' ';
    let file = raw.slice(3).trim();
    const arrow = file.lastIndexOf(' -> ');
    if (arrow !== -1) file = file.slice(arrow + 4).trim();
    if (file.startsWith('"') && file.endsWith('"')) file = file.slice(1, -1);
    files.push({ x, y, path: file, untracked: x === '?' && y === '?' });
  }
  return { ok: true, files };
}

/** 解析 `git worktree list --porcelain`。 */
export function worktreeList(cwd) {
  const r = git(cwd, ['worktree', 'list', '--porcelain']);
  if (!r.ok) return { ok: false, entries: [], error: r };
  const entries = [];
  let current = null;
  for (const raw of r.stdout.split('\n')) {
    if (raw.startsWith('worktree ')) {
      if (current) entries.push(current);
      current = { path: raw.slice('worktree '.length).trim(), branch: null, head: null, detached: false, bare: false, prunable: false };
      continue;
    }
    if (!current) continue;
    if (raw.startsWith('HEAD ')) current.head = raw.slice(5).trim();
    else if (raw.startsWith('branch ')) current.branch = raw.slice(7).trim().replace(/^refs\/heads\//, '');
    else if (raw === 'detached') current.detached = true;
    else if (raw === 'bare') current.bare = true;
    else if (raw.startsWith('prunable')) current.prunable = true;
  }
  if (current) entries.push(current);
  return { ok: true, entries };
}

export function logOneline(cwd, limit = 1) {
  const r = git(cwd, ['log', `-${Math.max(1, limit)}`, '--oneline']);
  return { ok: r.ok, lines: r.ok ? r.stdout.split('\n').filter(Boolean) : [], error: r };
}

export function branchExists(cwd, branch) {
  return git(cwd, ['show-ref', '--verify', '--quiet', `refs/heads/${branch}`]).ok;
}

/** 远端跟踪分支是否包含某提交（需先 fetch；离线时只反映本地远端跟踪状态）。 */
export function remoteBranchesContaining(cwd, commit) {
  const r = git(cwd, ['branch', '-r', '--contains', commit]);
  return { ok: r.ok, branches: r.ok ? r.stdout.split('\n').map((s) => s.trim()).filter(Boolean) : [], error: r };
}

export function fetchOrigin(cwd, { timeoutMs = 30000 } = {}) {
  return git(cwd, ['fetch', 'origin', '--quiet'], { timeoutMs });
}
