// 定向解析 `dsh/spec-workflow.yaml`：只认文件里真实存在的两种路由写法
// （块状 provider/model/fallback 与内联 `{...}`）。出现未知形状即 ParseError，
// 不引入 YAML 依赖（零依赖约束），也不静默跳过。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** 脚本所在仓库根（tools/spec-check/lib/ 上溯三级）；默认路径都相对它解析。 */
export const REPO_ROOT = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));

export function defaultMappingPath() {
  return path.join(REPO_ROOT, 'dsh', 'spec-workflow.yaml');
}

export function defaultProfilePath() {
  return path.join(REPO_ROOT, 'dsh', 'profiles', 'web', 'cordis.patch.yml');
}

export class ParseError extends Error {
  constructor(reason, { file = '', line = 0 } = {}) {
    super(`${file ? `${file}:` : ''}${line || '?'}: ${reason}`);
    this.name = 'ParseError';
    this.reason = reason;
    this.file = file;
    this.line = line;
    this.checkExit = 2;
    this.checkVerdict = 'parse-error';
  }
}

export const indentOf = (line) => line.match(/^[ \t]*/)[0].length;
export const isIgnorable = (line) => /^\s*(#.*)?$/.test(line);

/** 去掉行尾注释（跳过引号与内联括号内部）。 */
export function stripComment(text) {
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '{' || ch === '[') depth += 1;
    else if (ch === '}' || ch === ']') depth -= 1;
    else if (ch === '#' && depth === 0) return text.slice(0, i);
  }
  return text;
}

/** 解析内联 flow 对象/数组（`{ provider: a, model: b }`、`[text, image]`）。 */
export function parseFlowValue(src, { file = '', line = 0 } = {}) {
  let i = 0;
  const fail = (msg) => {
    throw new ParseError(`内联 YAML 无法解析：${msg}`, { file, line });
  };
  const skip = () => {
    while (i < src.length && /\s/.test(src[i])) i += 1;
  };
  const parseValue = () => {
    skip();
    const ch = src[i];
    if (ch === '{') return parseObject();
    if (ch === '[') return parseArray();
    if (ch === '"' || ch === "'") {
      const quote = src[i];
      i += 1;
      const start = i;
      while (i < src.length && src[i] !== quote) i += 1;
      if (i >= src.length) fail('引号未闭合');
      const value = src.slice(start, i);
      i += 1;
      return value;
    }
    const start = i;
    while (i < src.length && !/[,\]}\n]/.test(src[i])) i += 1;
    const raw = src.slice(start, i).trim();
    if (!raw) fail('缺少值');
    return raw;
  };
  const parseObject = () => {
    const obj = {};
    i += 1;
    skip();
    if (src[i] === '}') {
      i += 1;
      return obj;
    }
    for (;;) {
      skip();
      const start = i;
      while (i < src.length && !/[:}\n]/.test(src[i])) i += 1;
      const key = src.slice(start, i).trim();
      if (!key) fail('缺少键名');
      if (src[i] !== ':') fail(`键 ${key} 后缺少冒号`);
      i += 1;
      if (Object.prototype.hasOwnProperty.call(obj, key)) fail(`重复键 ${key}`);
      obj[key] = parseValue();
      skip();
      if (src[i] === ',') {
        i += 1;
        continue;
      }
      if (src[i] === '}') {
        i += 1;
        return obj;
      }
      fail(`键 ${key} 后缺少 , 或 }`);
    }
  };
  const parseArray = () => {
    const arr = [];
    i += 1;
    skip();
    if (src[i] === ']') {
      i += 1;
      return arr;
    }
    for (;;) {
      arr.push(parseValue());
      skip();
      if (src[i] === ',') {
        i += 1;
        continue;
      }
      if (src[i] === ']') {
        i += 1;
        return arr;
      }
      fail('数组项后缺少 , 或 ]');
    }
  };
  const value = parseValue();
  skip();
  if (i < src.length) fail(`多余内容 ${src.slice(i).trim()}`);
  return value;
}

const ROUTE_TOKEN = /^[\w.\-]+$/;

/** 池档位固定集合（由轻到重；顺序即快照序列化顺序）。 */
export const TIERS = Object.freeze(['light', 'standard', 'heavy']);
/** 池缺省目标档。 */
export const DEFAULT_TIER = 'standard';

/** 池路由判定：route?.pool 为非空普通对象。 */
export function isPoolRoute(route) {
  const pool = route?.pool;
  if (!pool || typeof pool !== 'object' || Array.isArray(pool)) return false;
  const proto = Object.getPrototypeOf(pool);
  if (proto !== Object.prototype && proto !== null) return false;
  return Object.keys(pool).length > 0;
}

/** 按 TIERS 顺序返回已配置档；非池返回 []。 */
export function configuredTiers(route) {
  if (!isPoolRoute(route)) return [];
  return TIERS.filter((tier) => Object.prototype.hasOwnProperty.call(route.pool, tier));
}

/** 池成员集合 `${provider}/${model}`：各档主路由 ∪ 各档 fallback；非池返回空 Set。 */
export function poolMemberSet(route) {
  const members = new Set();
  if (!isPoolRoute(route)) return members;
  for (const tier of TIERS) {
    const tierRoute = route.pool[tier];
    if (!tierRoute || typeof tierRoute !== 'object' || Array.isArray(tierRoute)) continue;
    if (tierRoute.provider && tierRoute.model) members.add(`${tierRoute.provider}/${tierRoute.model}`);
    const fallback = tierRoute.fallback;
    if (fallback && typeof fallback === 'object' && fallback.provider && fallback.model) {
      members.add(`${fallback.provider}/${fallback.model}`);
    }
  }
  return members;
}

function scalarString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizePool(key, raw, ctx) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ParseError(`模型键 ${key} 的 pool 必须是映射对象`, ctx);
  }
  const tiers = Object.keys(raw);
  if (tiers.length === 0) throw new ParseError(`模型键 ${key} 的 pool 不能为空`, ctx);
  for (const tier of tiers) {
    if (!TIERS.includes(tier)) {
      throw new ParseError(`模型键 ${key} 的 pool 含未知档名 ${tier}（只支持 ${TIERS.join('|')}）`, ctx);
    }
  }
  const pool = {};
  for (const tier of TIERS) {
    if (!Object.prototype.hasOwnProperty.call(raw, tier)) continue;
    pool[tier] = normalizeRoute(`${key}.${tier}`, raw[tier], ctx);
  }
  return { pool };
}

function normalizeRoute(key, raw, { file, line }, { allowPool = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ParseError(`模型键 ${key} 的值必须是映射对象`, { file, line });
  }
  const canPool = allowPool && key === 'apply';
  const allowedFields = canPool ? ['provider', 'model', 'fallback', 'pool'] : ['provider', 'model', 'fallback'];
  for (const field of Object.keys(raw)) {
    if (!allowedFields.includes(field)) {
      throw new ParseError(`模型键 ${key} 含未知字段 ${field}`, { file, line });
    }
  }
  if (raw.pool !== undefined) {
    if (raw.provider !== undefined || raw.model !== undefined || raw.fallback !== undefined) {
      throw new ParseError(`模型键 ${key} 的 pool 与 provider/model/fallback 互斥，不能同时出现`, { file, line });
    }
    return normalizePool(key, raw.pool, { file, line });
  }
  const provider = scalarString(raw.provider);
  const model = scalarString(raw.model);
  if (!provider || !model) throw new ParseError(`模型键 ${key} 缺少 provider 或 model`, { file, line });
  if (!ROUTE_TOKEN.test(provider) || !ROUTE_TOKEN.test(model)) {
    throw new ParseError(`模型键 ${key} 的路由含非法字符：${provider}/${model}`, { file, line });
  }
  let fallback = null;
  if (raw.fallback !== undefined) {
    const fb = raw.fallback;
    if (!fb || typeof fb !== 'object' || Array.isArray(fb)) {
      throw new ParseError(`模型键 ${key} 的 fallback 必须是映射对象`, { file, line });
    }
    for (const field of Object.keys(fb)) {
      if (!['provider', 'model'].includes(field)) {
        throw new ParseError(`模型键 ${key} 的 fallback 含未知字段 ${field}`, { file, line });
      }
    }
    const fp = scalarString(fb.provider);
    const fm = scalarString(fb.model);
    if (!fp || !fm) throw new ParseError(`模型键 ${key} 的 fallback 缺少 provider 或 model`, { file, line });
    if (!ROUTE_TOKEN.test(fp) || !ROUTE_TOKEN.test(fm)) {
      throw new ParseError(`模型键 ${key} 的 fallback 路由含非法字符：${fp}/${fm}`, { file, line });
    }
    fallback = { provider: fp, model: fm };
  }
  return { provider, model, fallback };
}

function readBlockRoute(lines, start, file, parentIndent) {
  const entry = {};
  let i = start;
  while (i < lines.length) {
    const raw = lines[i];
    if (isIgnorable(raw)) {
      i += 1;
      continue;
    }
    const indent = indentOf(raw);
    if (indent <= parentIndent) break;
    const match = raw.match(/^\s+([A-Za-z][\w-]*)\s*:\s*(.*)$/);
    if (!match) throw new ParseError('路由块内出现无法解析的行', { file, line: i + 1 });
    const field = match[1];
    const rest = stripComment(match[2]).trim();
    if (field === 'fallback') {
      if (rest.startsWith('{')) {
        entry.fallback = parseFlowValue(rest, { file, line: i + 1 });
      } else if (rest === '') {
        const nested = readBlockRoute(lines, i + 1, file, indent);
        entry.fallback = nested.entry;
        i = nested.next;
        continue;
      } else {
        throw new ParseError('fallback 的值形状不支持（需内联 {} 或块状）', { file, line: i + 1 });
      }
    } else if (field === 'provider' || field === 'model') {
      if (!rest) throw new ParseError(`${field} 缺少值`, { file, line: i + 1 });
      entry[field] = rest;
    } else if (field === 'pool') {
      if (rest.startsWith('{')) {
        entry.pool = parseFlowValue(rest, { file, line: i + 1 });
      } else if (rest === '') {
        const nested = readPoolBlock(lines, i + 1, file, indent);
        entry.pool = nested.entry;
        i = nested.next;
        continue;
      } else {
        throw new ParseError('pool 的值形状不支持（需内联 {} 或块状）', { file, line: i + 1 });
      }
    } else {
      throw new ParseError(`路由块出现未知字段 ${field}`, { file, line: i + 1 });
    }
    i += 1;
  }
  return { entry, next: i };
}

function readPoolBlock(lines, start, file, parentIndent) {
  const pool = {};
  let i = start;
  while (i < lines.length) {
    const raw = lines[i];
    if (isIgnorable(raw)) {
      i += 1;
      continue;
    }
    const indent = indentOf(raw);
    if (indent <= parentIndent) break;
    const match = raw.match(/^\s+([A-Za-z][\w-]*)\s*:\s*(.*)$/);
    if (!match) throw new ParseError('pool 块内出现无法解析的行', { file, line: i + 1 });
    const tier = match[1];
    const rest = stripComment(match[2]).trim();
    if (Object.prototype.hasOwnProperty.call(pool, tier)) {
      throw new ParseError(`pool 出现重复档 ${tier}`, { file, line: i + 1 });
    }
    if (rest.startsWith('{')) {
      pool[tier] = parseFlowValue(rest, { file, line: i + 1 });
      i += 1;
    } else if (rest === '') {
      const block = readBlockRoute(lines, i + 1, file, indent);
      pool[tier] = block.entry;
      i = block.next;
    } else {
      throw new ParseError(`pool 档 ${tier} 的值形状不支持（需块状或内联 {}）`, { file, line: i + 1 });
    }
  }
  return { entry: pool, next: i };
}

/**
 * @returns {{models: Map<string, {provider: string, model: string, fallback: null|{provider: string, model: string}} | {pool: Record<string, {provider: string, model: string, fallback: null|{provider: string, model: string}}>}>,
 *            engine: string, parallelism: number}}
 */
export function parseMapping(text, { file = 'spec-workflow.yaml' } = {}) {
  const lines = String(text).split(/\r?\n/);
  const models = new Map();
  let engine = 'subagent';
  let parallelism = 3;
  let foundModels = false;
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    if (isIgnorable(raw)) {
      i += 1;
      continue;
    }
    const top = raw.match(/^([A-Za-z][\w-]*)\s*:\s*(.*)$/);
    if (!top) throw new ParseError('顶层出现无法解析的行', { file, line: i + 1 });
    const key = top[1];
    const rest = stripComment(top[2]).trim();

    if (key === 'models') {
      if (rest !== '') throw new ParseError('models 必须是块状映射', { file, line: i + 1 });
      foundModels = true;
      i += 1;
      while (i < lines.length) {
        const line = lines[i];
        if (isIgnorable(line)) {
          i += 1;
          continue;
        }
        const indent = indentOf(line);
        if (indent === 0) break;
        const entryMatch = line.match(/^\s+([A-Za-z][\w-]*)\s*:\s*(.*)$/);
        if (!entryMatch) throw new ParseError('models 块内出现无法解析的行', { file, line: i + 1 });
        const modelKey = entryMatch[1];
        const entryRest = stripComment(entryMatch[2]).trim();
        if (models.has(modelKey)) throw new ParseError(`重复的模型键 ${modelKey}`, { file, line: i + 1 });
        if (entryRest.startsWith('{')) {
          models.set(modelKey, normalizeRoute(modelKey, parseFlowValue(entryRest, { file, line: i + 1 }), { file, line: i + 1 }, { allowPool: modelKey === 'apply' }));
          i += 1;
        } else if (entryRest === '') {
          const block = readBlockRoute(lines, i + 1, file, indent);
          models.set(modelKey, normalizeRoute(modelKey, block.entry, { file, line: i + 1 }, { allowPool: modelKey === 'apply' }));
          i = block.next;
        } else {
          throw new ParseError(`模型键 ${modelKey} 的值形状不支持（需块状或内联 {}）`, { file, line: i + 1 });
        }
      }
      continue;
    }

    if (key === 'engine') {
      if (!['subagent', 'team'].includes(rest)) {
        throw new ParseError(`engine 取值只支持 subagent|team：${rest || '(空)'}`, { file, line: i + 1 });
      }
      engine = rest;
      i += 1;
      continue;
    }

    if (key === 'parallelism') {
      const value = Number(rest);
      if (!Number.isInteger(value) || value < 1 || value > 64) {
        throw new ParseError(`parallelism 必须是 1..64 的整数：${rest || '(空)'}`, { file, line: i + 1 });
      }
      parallelism = value;
      i += 1;
      continue;
    }

    // 其他顶层键：不入解析范围（文件头部注释、未来扩展键），跳过其块。
    i += 1;
    while (i < lines.length) {
      if (isIgnorable(lines[i])) {
        i += 1;
        continue;
      }
      if (indentOf(lines[i]) === 0) break;
      i += 1;
    }
  }

  if (!foundModels) throw new ParseError('缺少 models 顶层键', { file, line: 0 });
  if (models.size === 0) throw new ParseError('models 块为空', { file, line: 0 });
  return { models, engine, parallelism };
}

export function loadMapping(file = defaultMappingPath()) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    throw new ParseError(`读取映射文件失败：${err.message}`, { file });
  }
  return parseMapping(text, { file });
}
