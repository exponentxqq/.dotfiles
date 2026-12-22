import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TIER,
  ParseError,
  TIERS,
  configuredTiers,
  defaultMappingPath,
  isPoolRoute,
  loadMapping,
  parseMapping,
  poolMemberSet,
} from '../lib/mapping.mjs';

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

test('真实映射文件守卫：8 个键、apply 池形态且其余 7 键扁平路由合法', () => {
  const parsed = loadMapping(defaultMappingPath());
  assert.deepEqual([...parsed.models.keys()].sort(), ['apply', 'challenge', 'design', 'lineA', 'lineB', 'panel', 'verify', 'vision']);
  const apply = parsed.models.get('apply');
  assert.equal(isPoolRoute(apply), true);
  assert.deepEqual(configuredTiers(apply), ['light', 'standard', 'heavy']);
  for (const tier of TIERS) {
    const route = apply.pool[tier];
    assert.match(route.provider, /^[\w.\-]+$/, `apply.${tier} provider`);
    assert.match(route.model, /^[\w.\-]+$/, `apply.${tier} model`);
    assert.ok(route.fallback, `apply.${tier} 需配独立 fallback`);
    assert.match(route.fallback.provider, /^[\w.\-]+$/, `apply.${tier} fallback provider`);
    assert.match(route.fallback.model, /^[\w.\-]+$/, `apply.${tier} fallback model`);
  }
  assert.ok(poolMemberSet(apply).size >= 3);
  for (const [key, route] of parsed.models) {
    if (key === 'apply') continue;
    assert.equal(isPoolRoute(route), false, `${key} 保持扁平`);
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

test('池写法：块状与内联、子集、逐档 fallback 与谓词', () => {
  assert.deepEqual([...TIERS], ['light', 'standard', 'heavy']);
  assert.equal(DEFAULT_TIER, 'standard');

  const parsed = parseMapping(`models:
  apply:
    pool:
      light: { provider: p1, model: l1, fallback: { provider: p2, model: f1 } }
      standard:
        provider: p2
        model: s2
        fallback:
          provider: p3
          model: f3
`);
  const apply = parsed.models.get('apply');
  assert.equal(isPoolRoute(apply), true);
  assert.deepEqual(configuredTiers(apply), ['light', 'standard']);
  assert.deepEqual(apply, {
    pool: {
      light: { provider: 'p1', model: 'l1', fallback: { provider: 'p2', model: 'f1' } },
      standard: { provider: 'p2', model: 's2', fallback: { provider: 'p3', model: 'f3' } },
    },
  });
  assert.deepEqual([...poolMemberSet(apply)].sort(), ['p1/l1', 'p2/f1', 'p2/s2', 'p3/f3']);
  assert.equal(poolMemberSet({ provider: 'p1', model: 'm1', fallback: null }).size, 0);

  const inline = parseMapping(`models:
  apply: { pool: { light: { provider: p1, model: l1 }, heavy: { provider: p3, model: h3, fallback: { provider: p4, model: f4 } } } }
`);
  const inlineApply = inline.models.get('apply');
  assert.equal(isPoolRoute(inlineApply), true);
  assert.deepEqual(configuredTiers(inlineApply), ['light', 'heavy']);
  assert.deepEqual(inlineApply.pool.light, { provider: 'p1', model: 'l1', fallback: null });
  assert.deepEqual(inlineApply.pool.heavy.fallback, { provider: 'p4', model: 'f4' });
  assert.deepEqual([...poolMemberSet(inlineApply)].sort(), ['p1/l1', 'p3/h3', 'p4/f4']);
});

test('池校验：未知档名、空 pool、档内嵌套 pool、缺 provider/model、非法形状均报错', () => {
  const bad = (text, pattern = ParseError) => assert.throws(() => parseMapping(text), pattern);
  bad('models:\n  apply:\n    pool:\n      ultra: { provider: p1, model: m1 }\n', /未知档名 ultra/);
  bad('models:\n  apply:\n    pool: {}\n', /不能为空/);
  bad('models:\n  apply:\n    pool:\n      light: { provider: p1 }\n', /apply\.light 缺少 provider 或 model/);
  bad(
    'models:\n  apply:\n    pool:\n      light:\n        pool:\n          heavy: { provider: p1, model: m1 }\n',
    /apply\.light 含未知字段 pool/,
  );
  bad(
    'models:\n  apply:\n    pool:\n      light: { provider: p1, model: m1, fallback: { provider: p2 } }\n',
    /fallback 缺少 provider 或 model/,
  );
  bad('models:\n  apply:\n    pool:\n      light: { provider: p1, model: m1, extra: x }\n', /apply\.light 含未知字段 extra/);
  bad('models:\n  apply:\n    pool: not-a-map\n', /pool 的值形状不支持/);
  bad('models:\n  apply: { pool: [p1] }\n', /pool 必须是映射对象/);
});

test('池校验：与扁平字段互斥、pool 仅 apply、重复档报错', () => {
  assert.throws(
    () => parseMapping('models:\n  apply:\n    pool:\n      light: { provider: p1, model: m1 }\n    provider: p1\n'),
    /互斥/,
  );
  assert.throws(
    () => parseMapping('models:\n  apply: { pool: { light: { provider: p1, model: m1 } }, fallback: { provider: p2, model: m2 } }\n'),
    /互斥/,
  );
  assert.throws(
    () => parseMapping('models:\n  lineA:\n    pool:\n      light: { provider: p1, model: m1 }\n'),
    /含未知字段 pool/,
  );
  assert.throws(
    () => parseMapping('models:\n  apply:\n    pool:\n      light: { provider: p1, model: m1 }\n      light: { provider: p2, model: m2 }\n'),
    /重复档 light/,
  );
  assert.throws(
    () => parseMapping('models:\n  apply: { pool: { light: { provider: p1, model: m1 }, light: { provider: p2, model: m2 } } }\n'),
    /重复键 light/,
  );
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
