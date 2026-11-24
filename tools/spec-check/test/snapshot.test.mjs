import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rmrf } from './helpers.mjs';
import {
  assertSnapshotPath,
  deriveSnapshotRoutes,
  parseSnapshot,
  readSnapshot,
  snapshotPathFor,
  writeSnapshot,
} from '../lib/snapshot.mjs';

test('parseSnapshot：多键行、history、inherit 与非法路由', () => {
  const parsed = parseSnapshot(`# 快照
- written=2026-01-01T10:00:00+08:00 stage=apply source=mapping
- apply=p1/m1
- apply_fallback=inherit
- vision=p2/m2
- verify=none
- engine=subagent parallelism=8
- history=2026-01-01T09:00:00+08:00 apply p9/m9 -> p1/m1
- 派发必传 provider/model
`);
  assert.equal(parsed.meta.stage, 'apply');
  assert.equal(parsed.meta.source, 'mapping');
  assert.equal(parsed.meta.engine, 'subagent');
  assert.equal(parsed.routes.get('apply'), 'p1/m1');
  assert.equal(parsed.routes.get('apply_fallback'), 'inherit');
  assert.equal(parsed.routes.get('verify'), 'none');
  assert.equal(parsed.history.length, 1);
  assert.equal(parsed.problems.length, 0);

  const invalid = parseSnapshot('- apply=not-a-route\n');
  assert.equal(invalid.problems.length, 1);
});

test('assertSnapshotPath：只接受 /tmp/spec-flow/<change>/routing.md', () => {
  assert.equal(assertSnapshotPath('/tmp/spec-flow/demo/routing.md', { change: 'demo' }), '/tmp/spec-flow/demo/routing.md');
  assert.throws(() => assertSnapshotPath('/tmp/spec-flow/demo/other.md', { change: 'demo' }), /routing\.md/);
  assert.throws(() => assertSnapshotPath('/tmp/spec-flow/demo/sub/routing.md', { change: 'demo' }), /精确位于/);
  assert.throws(() => assertSnapshotPath('/tmp/other/routing.md', { change: 'demo' }), /精确位于/);
  assert.throws(() => assertSnapshotPath('/tmp/spec-flow/other/routing.md', { change: 'demo' }), /与变更名不一致/);
  assert.throws(() => snapshotPathFor('../escape'), /不合法/);
});

test('写快照：原子落盘、重写保留并追加 history', () => {
  const change = `spec-check-snap-${process.pid}-${Date.now()}`;
  const dir = path.join('/tmp/spec-flow', change);
  try {
    const file = snapshotPathFor(change);
    const first = writeSnapshot(file, {
      change,
      stage: 'apply',
      routes: { apply: 'p1/m1', apply_fallback: 'none', vision: 'p1/m3', verify: 'p2/m2' },
      engine: 'subagent',
      parallelism: 8,
      source: 'mapping',
    });
    assert.equal(first.history.length, 0);
    assert.equal(fs.existsSync(file), true);
    const parsed = readSnapshot(file);
    assert.equal(parsed.routes.get('apply'), 'p1/m1');
    assert.equal(parsed.routes.get('apply_fallback'), 'none');
    assert.equal(parsed.meta.engine, 'subagent');

    const second = writeSnapshot(file, {
      change,
      stage: 'apply',
      routes: { apply: 'p9/m9', apply_fallback: 'none', vision: 'p1/m3', verify: 'p2/m2' },
      engine: 'subagent',
      parallelism: 8,
      source: '--model',
    });
    assert.equal(second.history.length, 1);
    assert.match(second.history[0], /apply p1\/m1 -> p9\/m9/);
    assert.equal(readSnapshot(file).routes.get('apply'), 'p9/m9');
    assert.equal(fs.readdirSync(dir).filter((name) => name.includes('.tmp')).length, 0);
  } finally {
    rmrf(dir);
    assert.equal(fs.existsSync(dir), false);
  }
});

test('写快照拒绝非法路由与越界路径', () => {
  const change = `spec-check-snap-bad-${process.pid}`;
  try {
    assert.throws(
      () => writeSnapshot(snapshotPathFor(change), { change, routes: { apply: 'bad route' } }),
      /拒绝写入非法路由/,
    );
    assert.throws(() => writeSnapshot('/tmp/outside/routing.md', { change, routes: { apply: 'p/m' } }), /精确位于/);
    assert.equal(fs.existsSync(path.join('/tmp/spec-flow', change, 'routing.md')), false);
  } finally {
    rmrf(path.join('/tmp/spec-flow', change));
  }
});

test('deriveSnapshotRoutes：映射 + 覆盖，缺键写 inherit/none', () => {
  const mapping = {
    models: new Map([
      ['apply', { provider: 'p1', model: 'm1', fallback: { provider: 'p2', model: 'm2' } }],
      ['vision', { provider: 'p1', model: 'm3', fallback: null }],
      ['verify', { provider: 'p2', model: 'm4', fallback: null }],
    ]),
  };
  const routes = deriveSnapshotRoutes(mapping, new Map([['verify', { provider: 'p9', model: 'm9' }]]));
  assert.deepEqual(routes, {
    apply: 'p1/m1',
    apply_fallback: 'p2/m2',
    vision: 'p1/m3',
    verify: 'p9/m9',
  });
});
