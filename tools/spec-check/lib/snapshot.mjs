// 路由快照（`/tmp/spec-flow/<change>/routing.md`）：默认只读；只有显式 --write-snapshot
// 才原子写入，且目标必须精确落在 `/tmp/spec-flow/<change>/routing.md`，越界即 exit 2。
import fs from 'node:fs';
import path from 'node:path';
import { TIERS, configuredTiers, isPoolRoute } from './mapping.mjs';

export const SNAPSHOT_ROUTE_KEYS = Object.freeze([
  'apply',
  'apply_fallback',
  ...TIERS.flatMap((tier) => [`apply_${tier}`, `apply_${tier}_fallback`]),
  'vision',
  'verify',
]);
const ROUTE_VALUE = /^[\w.\-]+\/[\w.\-]+$/;

export const DEFAULT_SNAPSHOT_ROOT = '/tmp/spec-flow';

const FLAT_SELF_CERT =
  '- 自证契约：子代理开工读本键，与系统提示「powered by <模型> model」比对；一致 → 回执首行 ROUTE-ACK model=<实际模型>（lead 不预填）；不符 → 停手 + 上行 + ROUTE-MISMATCH；快照缺失 → ROUTE-LEGACY；键缺失 → ROUTE-MISSING';
const POOL_SELF_CERT =
  '- 自证契约（池形态 apply/<档>）：子代理开工读本任务键（apply/<档>→apply_<档>）；与系统提示「powered by <模型> model」比对：实际模型 ∈ 池（本文件所有 apply_<档> 与 apply_<档>_fallback 的非 inherit/none 路由）→ 回执首行 ROUTE-ACK model=<实际模型>（lead 不预填）；池外 → 停手 + 上行 + ROUTE-MISMATCH；池内非本档仅留痕不重派（记 POOL-MEMBER actual=<实际模型>）；本键 apply_<档>=inherit → 回执首行 ROUTE-ACK model=<实际模型>（登记 route=inherit + reason）；单路由键（扁平 apply/vision/verify）须与本键路由一致（或 inherit）；快照缺失 → ROUTE-LEGACY；键缺失 → ROUTE-MISSING';

function pathError(message) {
  const err = new Error(message);
  err.checkExit = 2;
  err.checkVerdict = 'unchecked';
  err.checkCode = 'SNAPSHOT';
  return err;
}

function routeValue(routes, key) {
  if (!routes) return undefined;
  if (routes instanceof Map) return routes.get(key);
  if (typeof routes === 'object' && Object.prototype.hasOwnProperty.call(routes, key)) return routes[key];
  return undefined;
}

/** 池档快照键名：`apply_<tier>` / `apply_<tier>_fallback`。 */
export function tierSnapshotKeys(tier, { fallback = false } = {}) {
  return fallback ? `apply_${tier}_fallback` : `apply_${tier}`;
}

/** 按 TIERS 顺序列出出现 `apply_<tier>` 或 `apply_<tier>_fallback` 任一键的档（Map | object）。 */
export function snapshotPoolTiers(routes) {
  return TIERS.filter(
    (tier) =>
      routeValue(routes, tierSnapshotKeys(tier)) !== undefined ||
      routeValue(routes, tierSnapshotKeys(tier, { fallback: true })) !== undefined,
  );
}

/** 池形态谓词：存在任一池档键。 */
export function isPoolSnapshot(routes) {
  return snapshotPoolTiers(routes).length > 0;
}

/** apply 路由摘要：池 -> `pool(light,standard)`；扁平 -> 值（含 inherit）或 `?`。 */
export function describeApplyRoutes(routes) {
  const tiers = snapshotPoolTiers(routes);
  if (tiers.length > 0) return `pool(${tiers.join(',')})`;
  return routeValue(routes, 'apply') ?? '?';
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
  const applyRoute = mapping.models.get('apply');
  const applyOverride = overrides.get('apply') ?? null;
  const routes = {};
  if (isPoolRoute(applyRoute) && !applyOverride) {
    for (const tier of configuredTiers(applyRoute)) {
      const tierRoute = applyRoute.pool[tier];
      routes[tierSnapshotKeys(tier)] = value(tierRoute);
      routes[tierSnapshotKeys(tier, { fallback: true })] = tierRoute?.fallback ? value(tierRoute.fallback) : 'none';
    }
  } else {
    const fallback = applyRoute?.fallback ?? null;
    routes.apply = value(primary('apply'));
    routes.apply_fallback = fallback ? value(fallback) : 'none';
  }
  routes.vision = value(primary('vision'));
  routes.verify = value(primary('verify'));
  return routes;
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
      if (/^apply_/.test(key)) {
        problems.push(`快照键 ${key} 未知（池档仅支持 light|standard|heavy）`);
        continue;
      }
      if (key === 'engine' || key === 'parallelism' || key === 'written' || key === 'stage' || key === 'source') {
        meta[key] = value;
      } else if (key === 'overrides') {
        meta.overrides =
          value === 'none'
            ? []
            : value
                .split(/[,|+]/)
                .map((item) => item.trim())
                .filter(Boolean);
      }
    }
  }
  if ((routes.has('apply') || routes.has('apply_fallback')) && snapshotPoolTiers(routes).length > 0) {
    problems.push('快照形态混合：扁平 apply/apply_fallback 与池键 apply_<档> 不能并存');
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

function normalizeOverrideKeys(overrides, overrideKeys) {
  const source = overrideKeys ?? overrides;
  let keys = [];
  if (!source) keys = [];
  else if (typeof source === 'string') keys = source.split(/[,|+\s]+/);
  else if (source instanceof Map || source instanceof Set) keys = [...source.keys()];
  else if (Array.isArray(source)) keys = source;
  else if (typeof source[Symbol.iterator] === 'function') keys = [...source];
  else if (typeof source === 'object') keys = Object.keys(source);
  return [...new Set(keys.map((key) => String(key).trim()).filter(Boolean))].sort();
}

/**
 * 原子写快照：重写时保留旧 history，并在路由变化时追加一条。
 * `overrides`/`overrideKeys` 可传 Map、Set、数组或逗号分隔字符串，其键列表写入 meta `overrides=<键列表>`。
 * @returns {{path: string, history: string[]}}
 */
export function writeSnapshot(
  file,
  { change, stage = 'apply', routes, engine, parallelism, source = 'mapping', overrides, overrideKeys, now = new Date() } = {},
) {
  const resolved = assertSnapshotPath(file, { change });
  const routeValues = routes ?? {};
  for (const key of Object.keys(routeValues)) {
    if (!SNAPSHOT_ROUTE_KEYS.includes(key)) {
      throw pathError(`拒绝写入未知路由键 ${key}`);
    }
  }
  for (const key of SNAPSHOT_ROUTE_KEYS) {
    const value = routeValues[key];
    if (value === undefined) continue;
    if (value !== 'inherit' && value !== 'none' && !ROUTE_VALUE.test(value)) {
      throw pathError(`拒绝写入非法路由 ${key}=${value}`);
    }
  }
  const poolTiers = snapshotPoolTiers(routeValues);
  const hasFlatApply = routeValues.apply !== undefined || routeValues.apply_fallback !== undefined;
  if (hasFlatApply && poolTiers.length > 0) {
    throw pathError('拒绝写入混合形态路由（扁平 apply/apply_fallback 与池键 apply_<档> 不能并存）');
  }
  const poolForm = poolTiers.length > 0;
  const existing = readSnapshot(resolved);
  const history = [...existing.history];
  if (existing.exists) {
    const stamp = isoLocal(now);
    for (const key of SNAPSHOT_ROUTE_KEYS) {
      const before = existing.routes.get(key);
      const after = routeValues[key];
      if (before && after && before !== after && before !== 'none' && before !== 'inherit') {
        history.push(`${stamp} ${key} ${before} -> ${after}`);
      }
    }
    const oldPoolForm = isPoolSnapshot(existing.routes);
    if (oldPoolForm !== poolForm) {
      history.push(`${stamp} form ${oldPoolForm ? 'pool' : 'flat'} -> ${poolForm ? 'pool' : 'flat'}`);
    }
  }
  const overrideKeyList = normalizeOverrideKeys(overrides, overrideKeys);
  const overrideMeta = overrideKeyList.length > 0 ? ` overrides=${overrideKeyList.join(',')}` : '';
  const routeLines = poolForm
    ? poolTiers.flatMap((tier) => [
        `- ${tierSnapshotKeys(tier)}=${routeValues[tierSnapshotKeys(tier)] ?? 'inherit'}`,
        `- ${tierSnapshotKeys(tier, { fallback: true })}=${routeValues[tierSnapshotKeys(tier, { fallback: true })] ?? 'none'}`,
      ])
    : [`- apply=${routeValues.apply ?? 'inherit'}`, `- apply_fallback=${routeValues.apply_fallback ?? 'none'}`];
  const lines = [
    `# 路由快照（${change}；唯一权威=映射文件 dsh/spec-workflow.yaml；本文件=已解析副本）`,
    `- written=${isoLocal(now)} stage=${stage} source=${source}${overrideMeta}`,
    ...routeLines,
    `- vision=${routeValues.vision ?? 'inherit'}`,
    `- verify=${routeValues.verify ?? 'inherit'}`,
    `- engine=${engine ?? 'subagent'} parallelism=${parallelism ?? 3}`,
    ...history.map((entry) => `- history=${entry}`),
    '- 派发参数只从 dispatch.mjs 输出复制（provider/model 成对；省略=静默继承父会话，禁止）；改路由先改本文件并记 history',
    poolForm ? POOL_SELF_CERT : FLAT_SELF_CERT,
  ];
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  const tmp = `${resolved}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, `${lines.join('\n')}\n`);
  fs.renameSync(tmp, resolved);
  return { path: resolved, history };
}
