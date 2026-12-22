import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rmrf, tempDir, write } from './helpers.mjs';
import { SNAPSHOT_KEY_TO_ROUTE, buildRouteItems, checkRoutes, imageCapability, parseAuthorizedSurface } from '../lib/routes.mjs';

const mapping = new Map([
  ['apply', { provider: 'p1', model: 'm1', fallback: { provider: 'p2', model: 'm2' } }],
  ['vision', { provider: 'p1', model: 'm3', fallback: null }],
]);

const poolMapping = new Map([
  [
    'apply',
    {
      pool: {
        light: { provider: 'p1', model: 'l1', fallback: null },
        standard: { provider: 'p2', model: 's2', fallback: { provider: 'p4', model: 'sf4' } },
        heavy: { provider: 'p3', model: 'h3', fallback: { provider: 'p5', model: 'hf5' } },
      },
    },
  ],
  ['vision', { provider: 'p1', model: 'v1', fallback: null }],
]);

test('buildRouteItems：主路由、fallback、--model 覆盖、快照去重', () => {
  const items = buildRouteItems({
    mapping,
    overrides: new Map([['apply', { provider: 'p9', model: 'm9' }]]),
    snapshot: { routes: new Map([['apply', 'p9/m9'], ['verify', 'p8/m8'], ['apply_fallback', 'none']]) },
  });
  const byKey = Object.fromEntries(items.map((item) => [item.key, item]));
  assert.equal(byKey.apply.source, 'snapshot', '快照覆盖的键以快照为派发事实');
  assert.equal(byKey.apply.route.provider, 'p9');
  assert.equal(byKey['apply.fallback'].source, 'snapshot');
  assert.equal(byKey['apply.fallback'].route, 'none');
  assert.equal(byKey.vision.route.model, 'm3');
  assert.equal(byKey.verify.source, 'snapshot');

  const withFallback = Object.fromEntries(
    buildRouteItems({ mapping, snapshot: { routes: new Map([['apply', 'p1/m1']]) } }).map((item) => [item.key, item]),
  );
  assert.equal(withFallback['apply.fallback'].source, 'mapping', '快照未覆盖的 fallback 仍按映射核对');

  const plain = Object.fromEntries(
    buildRouteItems({ mapping, overrides: new Map([['apply', { provider: 'p9', model: 'm9' }]]) }).map((item) => [item.key, item]),
  );
  assert.equal(plain.apply.source, '--model');
  assert.equal(plain.apply.route.provider, 'p9');
});

test('buildRouteItems：池映射逐档展开 primary 与 fallback', () => {
  const items = buildRouteItems({ mapping: poolMapping });
  assert.deepEqual(
    items.map((item) => item.key),
    ['apply.light', 'apply.standard', 'apply.standard.fallback', 'apply.heavy', 'apply.heavy.fallback', 'vision'],
  );
  assert.deepEqual(items[0], {
    key: 'apply.light',
    kind: 'primary',
    route: { provider: 'p1', model: 'l1', fallback: null },
    source: 'mapping',
    canonical: 'apply.light',
    tier: 'light',
  });
  assert.deepEqual(items[2], {
    key: 'apply.standard.fallback',
    kind: 'fallback',
    route: { provider: 'p4', model: 'sf4' },
    source: 'mapping',
    canonical: 'apply.standard.fallback',
    tier: 'standard',
  });
  assert.deepEqual(items[4], {
    key: 'apply.heavy.fallback',
    kind: 'fallback',
    route: { provider: 'p5', model: 'hf5' },
    source: 'mapping',
    canonical: 'apply.heavy.fallback',
    tier: 'heavy',
  });
  assert.equal(
    items.some((item) => item.key === 'apply' || item.key === 'apply.light.fallback'),
    false,
    '池展开不产扁平 apply 键，无 fallback 的档不产 fallback 项',
  );

  const subset = buildRouteItems({
    mapping: new Map([
      [
        'apply',
        {
          pool: {
            heavy: { provider: 'p3', model: 'h3', fallback: null },
            light: { provider: 'p1', model: 'l1', fallback: null },
          },
        },
      ],
    ]),
  });
  assert.deepEqual(subset.map((item) => item.key), ['apply.light', 'apply.heavy'], '已配置档按 light→standard→heavy 顺序展开');
});

test('buildRouteItems：快照池键按 canonical 覆盖展开，--model apply= 扁平只出单条', () => {
  assert.deepEqual(Object.keys(SNAPSHOT_KEY_TO_ROUTE).sort(), [
    'apply',
    'apply_fallback',
    'apply_heavy',
    'apply_heavy_fallback',
    'apply_light',
    'apply_light_fallback',
    'apply_standard',
    'apply_standard_fallback',
    'verify',
    'vision',
  ]);

  const items = buildRouteItems({
    mapping: poolMapping,
    snapshot: {
      routes: new Map([
        ['apply_light', 'p9/l9'],
        ['apply_standard_fallback', 'p8/sf8'],
        ['apply_heavy', 'p1/h3'],
      ]),
    },
  });
  assert.deepEqual(items.map((item) => item.key), [
    'apply.light',
    'apply.standard.fallback',
    'apply.heavy',
    'apply.standard',
    'apply.heavy.fallback',
    'vision',
  ]);
  assert.deepEqual(
    items.slice(0, 3).map((item) => [item.key, item.canonical, item.source, item.snapshotKey]),
    [
      ['apply.light', 'apply.light', 'snapshot', 'apply_light'],
      ['apply.standard.fallback', 'apply.standard.fallback', 'snapshot', 'apply_standard_fallback'],
      ['apply.heavy', 'apply.heavy', 'snapshot', 'apply_heavy'],
    ],
  );
  assert.deepEqual(items[0].route, { provider: 'p9', model: 'l9' });
  assert.deepEqual(
    items.slice(3).map((item) => [item.key, item.canonical, item.source, item.tier]),
    [
      ['apply.standard', 'apply.standard', 'mapping', 'standard'],
      ['apply.heavy.fallback', 'apply.heavy.fallback', 'mapping', 'heavy'],
      ['vision', 'vision', 'mapping', undefined],
    ],
  );
  assert.equal(new Set(items.map((item) => item.canonical)).size, items.length, '快照覆盖项与映射展开项按 canonical 去重');

  const applyOnlyPool = new Map([['apply', poolMapping.get('apply')]]);
  const flat = buildRouteItems({
    mapping: applyOnlyPool,
    overrides: new Map([['apply', { provider: 'p9', model: 'm9' }]]),
  });
  assert.deepEqual(
    flat,
    [{ key: 'apply', kind: 'primary', route: { provider: 'p9', model: 'm9' }, source: '--model', canonical: 'apply' }],
    '--model apply= 整池扁平只产单条 apply，不产任何 fallback 项',
  );
  const flatCovered = buildRouteItems({
    mapping: applyOnlyPool,
    overrides: new Map([['apply', { provider: 'p9', model: 'm9' }]]),
    snapshot: { routes: new Map([['apply', 'p9/m9']]) },
  });
  assert.equal(flatCovered.length, 1);
  assert.equal(flatCovered[0].source, 'snapshot');
  assert.equal(flatCovered[0].canonical, 'apply');
});

test('checkRoutes：池档缺白名单判 static=bad（逐档 primary 与 fallback 各自核对）', () => {
  const items = buildRouteItems({ mapping: new Map([['apply', poolMapping.get('apply')]]) });
  const members = ['p1/l1', 'p2/s2', 'p4/sf4', 'p3/h3', 'p5/hf5'];
  const allOk = checkRoutes({ items, whitelistSet: new Set(members), authorizedSet: new Set(members) });
  assert.equal(allOk.staticBad.length, 0);
  assert.equal(allOk.authBad.length, 0);

  const missingFallback = checkRoutes({
    items,
    whitelistSet: new Set(['p1/l1', 'p2/s2', 'p4/sf4', 'p3/h3']),
    authorizedSet: new Set(members),
  });
  assert.deepEqual(missingFallback.staticBad.map((item) => item.key), ['apply.heavy.fallback']);
  assert.equal(missingFallback.staticBad[0].static, 'bad');
  assert.equal(missingFallback.staticBad[0].auth, 'ok');

  const missingPrimary = checkRoutes({
    items,
    whitelistSet: new Set(['p1/l1', 'p4/sf4', 'p3/h3', 'p5/hf5']),
    authorizedSet: new Set(members),
  });
  assert.deepEqual(missingPrimary.staticBad.map((item) => item.key), ['apply.standard']);
  assert.equal(missingPrimary.staticBad[0].kind, 'primary');
  assert.equal(missingPrimary.staticBad[0].tier, 'standard');
});

test('checkRoutes：白名单、授权面、inherit 与未提供授权面', () => {
  const items = buildRouteItems({ mapping });
  const strict = checkRoutes({ items, whitelistSet: new Set(['p1/m1', 'p2/m2', 'p1/m3']), authorizedSet: new Set(['p1/m1', 'p1/m3']) });
  assert.equal(strict.staticBad.length, 0);
  assert.equal(strict.authBad.length, 1);
  assert.equal(strict.authBad[0].key, 'apply.fallback');

  const noAuth = checkRoutes({ items, whitelistSet: new Set(['p1/m1', 'p2/m2', 'p1/m3']), authorizedSet: null });
  assert.equal(noAuth.authBad.length, 0);
  assert.equal(noAuth.results.every((item) => item.auth === 'unchecked'), true);

  const inheritItems = buildRouteItems({ mapping: new Map([['apply', { provider: 'p1', model: 'm1', fallback: null }]]), snapshot: null });
  const inherited = checkRoutes({ items: inheritItems, whitelistSet: new Set(), authorizedSet: new Set() });
  assert.equal(inherited.results[0].static, 'bad');

  const inheritSnapshot = checkRoutes({
    items: buildRouteItems({ mapping: new Map([['apply', { provider: 'p1', model: 'm1', fallback: null }]]), snapshot: { routes: new Map([['apply', 'inherit']]) } }),
    whitelistSet: new Set(),
    authorizedSet: new Set(),
  });
  assert.equal(inheritSnapshot.results[0].static, 'inherit');
});

test('parseAuthorizedSurface：四种可接受格式与垃圾输入', () => {
  const pairs = parseAuthorizedSurface('provider=p1 model=m1\nprovider=p1 model=m2\n');
  assert.equal(pairs.ok, true);
  assert.deepEqual([...pairs.routes].sort(), ['p1/m1', 'p1/m2']);

  const block = parseAuthorizedSurface('provider: p1\nmodel: m1\n- m2\n');
  assert.deepEqual([...block.routes].sort(), ['p1/m1', 'p1/m2']);

  const slash = parseAuthorizedSurface('p1/m1\n- p2/m2\n');
  assert.deepEqual([...slash.routes].sort(), ['p1/m1', 'p2/m2']);

  assert.equal(parseAuthorizedSurface('hello world\n没有路由\n').ok, false);
  assert.equal(parseAuthorizedSurface('').ok, false);
});

test('imageCapability：profile input 优先，其次 pi-ai 数据，找不到 unknown', () => {
  assert.deepEqual(imageCapability({ provider: 'p', model: 'm', whitelistEntry: { input: ['text', 'image'] }, dataDirs: [] }), {
    status: 'yes',
    source: 'profile',
  });
  assert.deepEqual(imageCapability({ provider: 'p', model: 'm', whitelistEntry: { input: ['text'] }, dataDirs: [] }), {
    status: 'no',
    source: 'profile',
  });

  const dir = tempDir('spec-check-piai-');
  try {
    write(
      path.join(dir, 'zai.json'),
      JSON.stringify({ 'openai-completions': { 'chat:glm-5.3-flash': { id: 'glm-5.3-flash', input: ['text', 'image'] } } }),
    );
    assert.deepEqual(imageCapability({ provider: 'zcode-plan', model: 'glm-5.3-flash', dataDirs: [dir] }), {
      status: 'yes',
      source: 'pi-ai:zai',
    });
    assert.deepEqual(imageCapability({ provider: 'p', model: 'unknown-model', dataDirs: [dir] }), {
      status: 'unknown',
      source: 'none',
    });
  } finally {
    rmrf(dir);
  }
});

test('真实 pi-ai 数据：vision 键读图能力可判定', () => {
  const capability = imageCapability({ provider: 'zcode-plan', model: 'glm-5.3-flash' });
  assert.equal(['yes', 'no', 'unknown'].includes(capability.status), true);
  if (fs.existsSync('/usr/local/lib/node_modules/@deepseek-ai/dsh')) {
    assert.notEqual(capability.status, 'unknown');
  }
});
