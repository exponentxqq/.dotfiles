import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rmrf, tempDir, write } from './helpers.mjs';
import { buildRouteItems, checkRoutes, imageCapability, parseAuthorizedSurface } from '../lib/routes.mjs';

const mapping = new Map([
  ['apply', { provider: 'p1', model: 'm1', fallback: { provider: 'p2', model: 'm2' } }],
  ['vision', { provider: 'p1', model: 'm3', fallback: null }],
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
