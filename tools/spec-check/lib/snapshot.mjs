// 路由快照（`/tmp/spec-flow/<change>/routing.md`）：默认只读；只有显式 --write-snapshot
// 才原子写入，且目标必须精确落在 `/tmp/spec-flow/<change>/routing.md`，越界即 exit 2。
import fs from 'node:fs';
import path from 'node:path';

export const SNAPSHOT_ROUTE_KEYS = ['apply', 'apply_fallback', 'vision', 'verify'];
const ROUTE_VALUE = /^[\w.\-]+\/[\w.\-]+$/;

export const DEFAULT_SNAPSHOT_ROOT = '/tmp/spec-flow';

function pathError(message) {
  const err = new Error(message);
  err.checkExit = 2;
  err.checkVerdict = 'unchecked';
  err.checkCode = 'SNAPSHOT';
  return err;
}

export function snapshotPathFor(change, { root = DEFAULT_SNAPSHOT_ROOT } = {}) {
  if (!change || /[/\\]/.test(change) || change === '.' || change === '..') {
    throw pathError(`变更名不合法，无法定位路由快照：${change}`);
  }
  return path.join(root, change, 'routing.md');
}

/** 由映射 + --model 覆盖派生快照键值（未配置的键写 inherit / none，不猜）。 */
export function deriveSnapshotRoutes(mapping, overrides = new Map()) {
  const primary = (key) => overrides.get(key) ?? mapping.models.get(key) ?? null;
  const value = (route) => (route ? `${route.provider}/${route.model}` : 'inherit');
  const fallback = mapping.models.get('apply')?.fallback ?? null;
  return {
    apply: value(primary('apply')),
    apply_fallback: fallback ? value(fallback) : 'none',
    vision: value(primary('vision')),
    verify: value(primary('verify')),
  };
}

export function assertSnapshotPath(file, { change, root = DEFAULT_SNAPSHOT_ROOT } = {}) {
  const resolved = path.resolve(file);
  const rootResolved = path.resolve(root);
  const dir = path.dirname(resolved);
  if (path.basename(resolved) !== 'routing.md') {
    throw pathError(`路由快照文件名必须是 routing.md：${resolved}`);
  }
  const relative = path.relative(rootResolved, dir);
  if (!relative || relative.startsWith('..') || relative.includes(path.sep)) {
    throw pathError(`路由快照路径必须精确位于 ${rootResolved}/<change>/：${resolved}`);
  }
  if (change && relative !== change) {
    throw pathError(`路由快照路径与变更名不一致（期望 ${change}，实际 ${relative}）：${resolved}`);
  }
  return resolved;
}

export function parseSnapshot(text) {
  const routes = new Map();
  const meta = {};
  const history = [];
  const problems = [];
  const lines = String(text ?? '').replace(/\r\n/g, '\n').split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index].trim();
    if (!raw || raw.startsWith('#')) continue;
    const body = raw.replace(/^-\s*/, '');
    if (body.startsWith('history=')) {
      history.push(body.slice('history='.length).trim());
      continue;
    }
    const pairs = [...body.matchAll(/([A-Za-z_]+)=(\S+)/g)];
    for (const match of pairs) {
      const key = match[1];
      const value = match[2];
      if (SNAPSHOT_ROUTE_KEYS.includes(key)) {
        if (value === 'inherit' || value === 'none') {
          routes.set(key, value);
        } else if (ROUTE_VALUE.test(value)) {
          routes.set(key, value);
        } else {
          problems.push(`快照键 ${key} 路由非法：${value}（第 ${index + 1} 行）`);
          routes.set(key, 'invalid');
        }
        continue;
      }
      if (key === 'engine' || key === 'parallelism' || key === 'written' || key === 'stage' || key === 'source') {
        meta[key] = value;
      }
    }
  }
  return { routes, meta, history, problems };
}

export function readSnapshot(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return { exists: false, path: file, routes: new Map(), meta: {}, history: [], problems: [] };
  }
  return { exists: true, path: file, ...parseSnapshot(text) };
}

function isoLocal(date) {
  const pad = (value) => String(Math.abs(value)).padStart(2, '0');
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const absolute = Math.abs(offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
}

/**
 * 原子写快照：重写时保留旧 history，并在路由变化时追加一条。
 * @returns {{path: string, history: string[]}}
 */
export function writeSnapshot(file, { change, stage = 'apply', routes, engine, parallelism, source = 'mapping', now = new Date() } = {}) {
  const resolved = assertSnapshotPath(file, { change });
  for (const key of SNAPSHOT_ROUTE_KEYS) {
    const value = routes?.[key];
    if (value === undefined) continue;
    if (value !== 'inherit' && value !== 'none' && !ROUTE_VALUE.test(value)) {
      throw pathError(`拒绝写入非法路由 ${key}=${value}`);
    }
  }
  const existing = readSnapshot(resolved);
  const history = [...existing.history];
  if (existing.exists) {
    const stamp = isoLocal(now);
    for (const key of SNAPSHOT_ROUTE_KEYS) {
      const before = existing.routes.get(key);
      const after = routes?.[key];
      if (before && after && before !== after && before !== 'none' && before !== 'inherit') {
        history.push(`${stamp} ${key} ${before} -> ${after}`);
      }
    }
  }
  const lines = [
    `# 路由快照（${change}；唯一权威=映射文件 dsh/spec-workflow.yaml；本文件=已解析副本）`,
    `- written=${isoLocal(now)} stage=${stage} source=${source}`,
    `- apply=${routes.apply ?? 'inherit'}`,
    `- apply_fallback=${routes.apply_fallback ?? 'none'}`,
    `- vision=${routes.vision ?? 'inherit'}`,
    `- verify=${routes.verify ?? 'inherit'}`,
    `- engine=${engine ?? 'subagent'} parallelism=${parallelism ?? 3}`,
    ...history.map((entry) => `- history=${entry}`),
    '- 派发参数只从 dispatch.mjs 输出复制（provider/model 成对；省略=静默继承父会话，禁止）；改路由先改本文件并记 history',
    '- 自证契约：子代理开工读本键，与系统提示「powered by <模型> model」比对；一致 → 回执首行 ROUTE-ACK model=<实际模型>（lead 不预填）；不符 → 停手 + 上行 + ROUTE-MISMATCH；快照缺失 → ROUTE-LEGACY；键缺失 → ROUTE-MISSING',
  ];
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const tmp = `${resolved}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${lines.join('\n')}\n`);
  fs.renameSync(tmp, resolved);
  return { path: resolved, history };
}
