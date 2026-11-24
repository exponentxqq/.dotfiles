import test from 'node:test';
import assert from 'node:assert/strict';
import { ParseError } from '../lib/mapping.mjs';
import { loadWhitelist, parseWhitelist, whitelistRoutes } from '../lib/whitelist.mjs';

const FLOW = `plugins:
- id: subagent-model-selection-settings
  config:
    enabled: true
    allowedModels:
      - { provider: p1, model: m1 }
      - { provider: p2, model: m2, input: [text, image] }
- id: subagent
  config:
    maxDepth: 2
`;

const BLOCK = `- id: subagent-model-selection-settings
  config:
    enabled: true
    allowedModels:
      - provider: p1
        model: m1
      - provider: p2
        model: m2
- id: other
  config:
    enabled: false
`;

test('内联写法与 input 数组', () => {
  const parsed = parseWhitelist(FLOW);
  assert.equal(parsed.enabled, true);
  assert.equal(parsed.models.length, 2);
  assert.deepEqual(parsed.models[1], { provider: 'p2', model: 'm2', input: ['text', 'image'] });
  assert.deepEqual([...whitelistRoutes(parsed)].sort(), ['p1/m1', 'p2/m2']);
});

test('块状写法', () => {
  const parsed = parseWhitelist(BLOCK);
  assert.deepEqual(parsed.models, [
    { provider: 'p1', model: 'm1', input: null },
    { provider: 'p2', model: 'm2', input: null },
  ]);
  assert.equal(parsed.enabled, true);
});

test('真实 profile 守卫：8 条白名单且含当前映射用到的路由', () => {
  const parsed = loadWhitelist();
  assert.equal(parsed.models.length, 8);
  const routes = whitelistRoutes(parsed);
  for (const route of [
    'zcode-plan/glm-5.4',
    'zcode-plan/glm-5.3-flash',
    'deepseek-official/deepseek-flash',
    'opencode-go/deepseek-v4.1-flash',
  ]) {
    assert.equal(routes.has(route), true, route);
  }
});

test('缺 id、缺 allowedModels、未知字段与非法条目一律 ParseError', () => {
  assert.throws(() => parseWhitelist('plugins:\n- id: other\n'), /缺少 subagent-model-selection-settings/);
  assert.throws(() => parseWhitelist('- id: subagent-model-selection-settings\n  config:\n    enabled: true\n'), /缺少 allowedModels/);
  assert.throws(
    () => parseWhitelist('- id: subagent-model-selection-settings\n  config:\n    allowedModels:\n      - plain-string\n'),
    ParseError,
  );
  assert.throws(
    () => parseWhitelist('- id: subagent-model-selection-settings\n  config:\n    allowedModels:\n      - { provider: p, model: m, note: x }\n'),
    /未知字段/,
  );
  assert.throws(
    () => parseWhitelist('- id: subagent-model-selection-settings\n  config:\n    allowedModels:\n      - { provider: p }\n'),
    /缺少 provider 或 model/,
  );
});
