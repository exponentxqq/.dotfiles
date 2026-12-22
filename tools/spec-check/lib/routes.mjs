// 路由比对：映射（含 fallback 与 --model 覆盖）与快照路由 ⊆ profile 白名单，
// 并在提供会话授权面时 ⊆ 授权面；另做读图能力判定（profile 显式 input 优先，其次 pi-ai 数据）。
import fs from 'node:fs';
import path from 'node:path';
import { configuredTiers, isPoolRoute } from './mapping.mjs';

export const SNAPSHOT_KEY_TO_ROUTE = Object.freeze({
  apply: 'apply',
  apply_fallback: 'apply.fallback',
  apply_light: 'apply.light',
  apply_light_fallback: 'apply.light.fallback',
  apply_standard: 'apply.standard',
  apply_standard_fallback: 'apply.standard.fallback',
  apply_heavy: 'apply.heavy',
  apply_heavy_fallback: 'apply.heavy.fallback',
  vision: 'vision',
  verify: 'verify',
});

export const ROUTE_VALUE = /^[\w.\-]+\/[\w.\-]+$/;

export function routeString(value) {
  if (!value || value === 'inherit' || value === 'none') return value ?? 'inherit';
  return `${value.provider}/${value.model}`;
}

/**
 * 路由候选：有快照时，快照覆盖的键以快照为派发事实（source=snapshot），
 * 其余键仍按映射 + --model 覆盖；快照未覆盖的 fallback 继续按映射核对。
 * 池映射逐档展开 primary/fallback；`--model apply=` 整池扁平只产单条 apply（无 fallback）。
 * @param {Map<string,{provider:string,model:string,fallback:object|null}|{pool:Record<string,{provider:string,model:string,fallback:object|null}>}>} mapping
 */
export function buildRouteItems({ mapping, overrides = new Map(), snapshot = null }) {
  const items = [];
  const covered = new Set();

  if (snapshot) {
    for (const [snapKey, canonical] of Object.entries(SNAPSHOT_KEY_TO_ROUTE)) {
      const raw = snapshot.routes.get(snapKey);
      if (!raw) continue;
      covered.add(canonical);
      if (raw === 'inherit' || raw === 'none') {
        items.push({ key: canonical, kind: 'snapshot', route: raw, source: 'snapshot', canonical, snapshotKey: snapKey });
        continue;
      }
      if (!ROUTE_VALUE.test(raw)) {
        items.push({ key: canonical, kind: 'snapshot', route: raw, source: 'snapshot', canonical, snapshotKey: snapKey, invalid: true });
        continue;
      }
      const [provider, model] = raw.split('/');
      items.push({ key: canonical, kind: 'snapshot', route: { provider, model }, source: 'snapshot', canonical, snapshotKey: snapKey });
    }
  }

  for (const [key, route] of mapping) {
    const override = overrides.get(key);
    if (isPoolRoute(route)) {
      if (override) {
        if (!covered.has(key)) {
          items.push({
            key,
            kind: 'primary',
            route: override,
            source: '--model',
            canonical: key,
          });
        }
        continue;
      }
      for (const tier of configuredTiers(route)) {
        const tierRoute = route.pool[tier];
        const primaryCanonical = `${key}.${tier}`;
        if (!covered.has(primaryCanonical)) {
          items.push({
            key: primaryCanonical,
            kind: 'primary',
            route: tierRoute,
            source: 'mapping',
            canonical: primaryCanonical,
            tier,
          });
        }
        const fallbackCanonical = `${primaryCanonical}.fallback`;
        if (tierRoute.fallback && !covered.has(fallbackCanonical)) {
          items.push({
            key: fallbackCanonical,
            kind: 'fallback',
            route: tierRoute.fallback,
            source: 'mapping',
            canonical: fallbackCanonical,
            tier,
          });
        }
      }
      continue;
    }
    const primary = override ?? route;
    if (!covered.has(key)) {
      items.push({
        key,
        kind: 'primary',
        route: primary,
        source: override ? '--model' : 'mapping',
        canonical: key,
      });
    }
    if (route.fallback && !covered.has(`${key}.fallback`)) {
      items.push({
        key: `${key}.fallback`,
        kind: 'fallback',
        route: route.fallback,
        source: 'mapping',
        canonical: `${key}.fallback`,
      });
    }
  }
  return items;
}

/**
 * @param {{items: object[], whitelistSet: Set<string>, authorizedSet: Set<string>|null}} input
 * @returns {{results: object[], staticBad: object[], authBad: object[], invalid: object[]}}
 */
export function checkRoutes({ items, whitelistSet, authorizedSet }) {
  const results = [];
  for (const item of items) {
    const value = item.invalid ? String(item.route) : routeString(item.route);
    const inherited = !item.invalid && (value === 'inherit' || value === 'none');
    const noneStatus = item.invalid ? 'unchecked' : value === 'none' ? 'none' : null;
    const staticStatus = noneStatus ?? (inherited ? 'inherit' : whitelistSet.has(value) ? 'ok' : 'bad');
    const authStatus = noneStatus ?? (inherited ? 'inherit' : authorizedSet === null ? 'unchecked' : authorizedSet.has(value) ? 'ok' : 'bad');
    results.push({ ...item, value, static: staticStatus, auth: authStatus });
  }
  return {
    results,
    staticBad: results.filter((item) => item.static === 'bad'),
    authBad: results.filter((item) => item.auth === 'bad'),
    invalid: results.filter((item) => item.invalid),
  };
}

/** 授权面输入：只接受可识别的 provider/model 行，全无命中即 ok=false。 */
export function parseAuthorizedSurface(text) {
  const routes = new Set();
  let currentProvider = null;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const pair = line.match(/^provider\s*[=:]\s*([\w.\-]+)\s+model\s*[=:]\s*([\w.\-]+)$/i);
    if (pair) {
      routes.add(`${pair[1]}/${pair[2]}`);
      continue;
    }
    const slashPair = line.match(/^([\w.\-]+)\/([\w.\-]+)$/);
    if (slashPair) {
      routes.add(`${slashPair[1]}/${slashPair[2]}`);
      continue;
    }
    const provider = line.match(/^provider\s*[=:]\s*([\w.\-]+)$/i);
    if (provider) {
      currentProvider = provider[1];
      continue;
    }
    const model = line.match(/^model\s*[=:]\s*([\w.\-]+)$/i);
    if (model && currentProvider) {
      routes.add(`${currentProvider}/${model[1]}`);
      continue;
    }
    const bullet = line.match(/^-\s*([\w.\-]+)\s*$/);
    if (bullet && currentProvider) {
      routes.add(`${currentProvider}/${bullet[1]}`);
      continue;
    }
    const inline = line.match(/^\s*[-*]\s*([\w.\-]+)\/([\w.\-]+)\s*$/);
    if (inline) routes.add(`${inline[1]}/${inline[2]}`);
  }
  return { ok: routes.size > 0, routes };
}

export function defaultPiAiDataDirs(env = process.env) {
  const installDir = env.DSH_INSTALL_DIR;
  return [
    env.DSH_PI_AI_DATA,
    installDir ? `${installDir}/node_modules/@earendil-works/pi-ai/dist/providers/data` : null,
    installDir ? `${installDir}/node_modules/@deepseek-ai/pi-ai/dist/providers/data` : null,
    '/usr/local/lib/node_modules/@deepseek-ai/dsh/node_modules/@earendil-works/pi-ai/dist/providers/data',
    '/usr/local/lib/node_modules/@deepseek-ai/dsh/node_modules/@deepseek-ai/pi-ai/dist/providers/data',
  ].filter((p) => typeof p === 'string' && p.length > 0 && fs.existsSync(p));
}

/**
 * 读图能力：profile `input` 显式声明优先；否则在同名 provider 数据文件里找模型 id，
 * 再退到全部 provider 数据文件；仍找不到即 unknown（不猜）。
 */
export function imageCapability({ provider, model, whitelistEntry = null, dataDirs = defaultPiAiDataDirs() }) {
  if (whitelistEntry && Array.isArray(whitelistEntry.input)) {
    return { status: whitelistEntry.input.includes('image') ? 'yes' : 'no', source: 'profile' };
  }
  for (const dir of dataDirs) {
    let files;
    try {
      files = fs.readdirSync(dir).filter((file) => file.endsWith('.json') && !file.startsWith('.')).sort();
    } catch {
      continue;
    }
    const sameName = `${provider}.json`;
    const ordered = [...files.filter((file) => file === sameName), ...files.filter((file) => file !== sameName)];
    const matches = [];
    for (const file of ordered) {
      let data;
      try {
        data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
      } catch {
        continue;
      }
      for (const api of Object.keys(data ?? {})) {
        const models = data[api];
        if (!models || typeof models !== 'object') continue;
        for (const [key, entry] of Object.entries(models)) {
          if (!entry || typeof entry !== 'object') continue;
          const id = typeof entry.id === 'string' ? entry.id : key.replace(/^[a-z-]+:/, '');
          if (id !== model || !Array.isArray(entry.input)) continue;
          matches.push({ file: file.replace(/\.json$/, ''), input: entry.input });
        }
      }
    }
    if (matches.length === 0) continue;
    const preferred = matches.find((match) => match.file === provider);
    if (preferred) {
      return { status: preferred.input.includes('image') ? 'yes' : 'no', source: `pi-ai:${preferred.file}` };
    }
    const verdicts = new Set(matches.map((match) => (match.input.includes('image') ? 'yes' : 'no')));
    if (verdicts.size === 1) {
      return { status: [...verdicts][0], source: `pi-ai:${matches[0].file}` };
    }
    return { status: 'unknown', source: `pi-ai:mixed:${[...new Set(matches.map((m) => m.file))].join(',')}` };
  }
  return { status: 'unknown', source: 'none' };
}
