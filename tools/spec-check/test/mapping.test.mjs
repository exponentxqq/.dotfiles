import test from 'node:test';
import assert from 'node:assert/strict';
import { ParseError, defaultMappingPath, loadMapping, parseMapping } from '../lib/mapping.mjs';

const FIXTURE = `# 注释
models:
  lineA:
    provider: p1
    model: m1
    fallback: { provider: p2, model: m2 }
  lineB: { provider: p3, model: m3 }
  vision: { provider: p1, model: m9 }
engine: team
parallelism: 4
`;

test('块状 + 内联 + fallback + 单行 vision', () => {
  const parsed = parseMapping(FIXTURE);
  assert.equal(parsed.models.size, 3);
  assert.deepEqual(parsed.models.get('lineA'), { provider: 'p1', model: 'm1', fallback: { provider: 'p2', model: 'm2' } });
  assert.deepEqual(parsed.models.get('lineB'), { provider: 'p3', model: 'm3', fallback: null });
  assert.deepEqual(parsed.models.get('vision'), { provider: 'p1', model: 'm9', fallback: null });
  assert.equal(parsed.engine, 'team');
  assert.equal(parsed.parallelism, 4);
});

test('真实映射文件守卫：8 个键、路由形态与顶层键', () => {
  const parsed = loadMapping(defaultMappingPath());
  assert.deepEqual([...parsed.models.keys()].sort(), ['apply', 'challenge', 'design', 'lineA', 'lineB', 'panel', 'verify', 'vision']);
  for (const [key, route] of parsed.models) {
    assert.match(route.provider, /^[\w.\-]+$/, `provider of ${key}`);
    assert.match(route.model, /^[\w.\-]+$/, `model of ${key}`);
    if (route.fallback) {
      assert.match(route.fallback.provider, /^[\w.\-]+$/);
      assert.match(route.fallback.model, /^[\w.\-]+$/);
    }
  }
  assert.equal(['subagent', 'team'].includes(parsed.engine), true);
  assert.equal(Number.isInteger(parsed.parallelism) && parsed.parallelism >= 1, true);
});

test('未知形状、缺键、非法取值大声失败', () => {
  assert.throws(() => parseMapping('models:\n  x: just-a-string\n'), ParseError);
  assert.throws(() => parseMapping('models:\n  x:\n    provider: p\n'), ParseError);
  assert.throws(() => parseMapping('models:\n  x: {provider: p, model: m, extra: y}\n'), ParseError);
  assert.throws(() => parseMapping('models:\n  x:\n    provider: p\n    model: m\n    extra: y\n'), ParseError);
  assert.throws(() => parseMapping('engine: subagent\n'), /缺少 models/);
  assert.throws(() => parseMapping('models:\n  x: {provider: p, model: m}\nengine: nope\n'), /engine/);
  assert.throws(() => parseMapping('models:\n  x: {provider: p, model: m}\nparallelism: 0\n'), /parallelism/);
  assert.throws(() => parseMapping('models:\n  x: {provider: p}\n'), /缺少 provider 或 model/);
  assert.throws(() => parseMapping('models:\n  x:\n    provider: p\n    model: m\n  x: {provider: q, model: n}\n'), /重复/);
});

test('行尾注释与未识别的顶层键不干扰解析', () => {
  const parsed = parseMapping('models:\n  x: { provider: p, model: m } # 主路由\nnotes:\n  - 随便写\n  - 两行\nengine: subagent # 默认\nparallelism: 8\n');
  assert.deepEqual(parsed.models.get('x'), { provider: 'p', model: 'm', fallback: null });
  assert.equal(parsed.engine, 'subagent');
  assert.equal(parsed.parallelism, 8);
});
