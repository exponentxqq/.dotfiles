// 定向解析 profile 的 `subagent-model-selection-settings.allowedModels`。
// 支持两种条目写法：内联 `- { provider: x, model: y }` 与块状 `- provider: x` + `model:`。
// 出现其他形状一律 ParseError（白名单是会话级授权，误读会导致派发失败）。
import fs from 'node:fs';
import { ParseError, defaultProfilePath, indentOf, isIgnorable, parseFlowValue, stripComment } from './mapping.mjs';

const ROUTE_TOKEN = /^[\w.\-]+$/;

function normalizeAllowed(raw, { file, line }) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ParseError('allowedModels 条目必须是映射对象', { file, line });
  }
  for (const field of Object.keys(raw)) {
    if (!['provider', 'model', 'input'].includes(field)) {
      throw new ParseError(`allowedModels 条目含未知字段 ${field}`, { file, line });
    }
  }
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : '';
  const model = typeof raw.model === 'string' ? raw.model.trim() : '';
  if (!provider || !model) throw new ParseError('allowedModels 条目缺少 provider 或 model', { file, line });
  if (!ROUTE_TOKEN.test(provider) || !ROUTE_TOKEN.test(model)) {
    throw new ParseError(`allowedModels 路由含非法字符：${provider}/${model}`, { file, line });
  }
  let input = null;
  if (raw.input !== undefined) {
    if (!Array.isArray(raw.input) || raw.input.some((item) => typeof item !== 'string')) {
      throw new ParseError('allowedModels 条目的 input 必须是字符串数组', { file, line });
    }
    input = raw.input.map((item) => item.trim());
  }
  return { provider, model, input };
}

function readBlockEntry(lines, start, file, parentIndent, seed = {}) {
  const entry = { ...seed };
  let i = start;
  while (i < lines.length) {
    const raw = lines[i];
    if (isIgnorable(raw)) {
      i += 1;
      continue;
    }
    if (indentOf(raw) <= parentIndent) break;
    const match = raw.match(/^\s+([A-Za-z][\w-]*)\s*:\s*(.*)$/);
    if (!match) throw new ParseError('allowedModels 块内出现无法解析的行', { file, line: i + 1 });
    const field = match[1];
    const rest = stripComment(match[2]).trim();
    if (!rest) throw new ParseError(`allowedModels 的 ${field} 缺少值`, { file, line: i + 1 });
    entry[field] = rest.startsWith('[') ? parseFlowValue(rest, { file, line: i + 1 }) : rest;
    i += 1;
  }
  return { entry, next: i };
}

function readAllowedModels(lines, start, file, parentIndent) {
  const models = [];
  let i = start;
  while (i < lines.length) {
    const raw = lines[i];
    if (isIgnorable(raw)) {
      i += 1;
      continue;
    }
    const indent = indentOf(raw);
    if (indent <= parentIndent) break;
    const item = raw.match(/^(\s*)-\s*(.*)$/);
    if (!item) throw new ParseError('allowedModels 下出现非列表行', { file, line: i + 1 });
    const rest = stripComment(item[2]).trim();
    if (rest.startsWith('{')) {
      models.push(normalizeAllowed(parseFlowValue(rest, { file, line: i + 1 }), { file, line: i + 1 }));
      i += 1;
      continue;
    }
    if (rest === '') {
      const block = readBlockEntry(lines, i + 1, file, indent);
      models.push(normalizeAllowed(block.entry, { file, line: i + 1 }));
      i = block.next;
      continue;
    }
    const inlineFirst = rest.match(/^([A-Za-z][\w-]*)\s*:\s*(.+)$/);
    if (!inlineFirst) {
      throw new ParseError('allowedModels 条目形状不支持（需内联 {} 或 - provider: 块）', { file, line: i + 1 });
    }
    const block = readBlockEntry(lines, i + 1, file, indent, { [inlineFirst[1]]: stripComment(inlineFirst[2]).trim() });
    models.push(normalizeAllowed(block.entry, { file, line: i + 1 }));
    i = block.next;
  }
  return models;
}

/**
 * @returns {{enabled: boolean|null, models: {provider: string, model: string, input: string[]|null}[]}}
 */
export function parseWhitelist(text, { file = 'cordis.patch.yml' } = {}) {
  const lines = String(text).split(/\r?\n/);
  let start = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*-\s*id\s*:\s*subagent-model-selection-settings\s*(#.*)?$/.test(lines[i])) {
      start = i;
      break;
    }
  }
  if (start === -1) {
    throw new ParseError('缺少 subagent-model-selection-settings 插件块', { file, line: 0 });
  }

  const baseIndent = indentOf(lines[start]);
  let enabled = null;
  let models = null;

  for (let i = start + 1; i < lines.length; i += 1) {
    const raw = lines[i];
    if (isIgnorable(raw)) continue;
    const indent = indentOf(raw);
    if (indent <= baseIndent && /^\s*-\s*id\s*:/.test(raw)) break;
    if (indent <= baseIndent) break;
    const enabledMatch = raw.match(/^\s*enabled\s*:\s*(true|false)\s*$/);
    if (enabledMatch) {
      enabled = enabledMatch[1] === 'true';
      continue;
    }
    const allowedMatch = raw.match(/^\s*allowedModels\s*:\s*(.*)$/);
    if (allowedMatch) {
      const rest = stripComment(allowedMatch[1]).trim();
      if (rest !== '') throw new ParseError('allowedModels 必须是块状列表', { file, line: i + 1 });
      models = readAllowedModels(lines, i + 1, file, indent);
      break;
    }
  }

  if (models === null) {
    throw new ParseError('subagent-model-selection-settings 缺少 allowedModels', { file, line: start + 1 });
  }
  if (models.length === 0) {
    throw new ParseError('allowedModels 为空', { file, line: start + 1 });
  }
  return { enabled, models };
}

/** 白名单路径集合：`provider/model`。 */
export function whitelistRoutes(parsed) {
  return new Set(parsed.models.map((entry) => `${entry.provider}/${entry.model}`));
}

export function loadWhitelist(file = defaultProfilePath()) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (err) {
    throw new ParseError(`读取 profile 白名单失败：${err.message}`, { file });
  }
  return parseWhitelist(text, { file });
}
