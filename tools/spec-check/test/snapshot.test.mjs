import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { rmrf } from './helpers.mjs';
import {
  assertSnapshotPath,
  deriveSnapshotRoutes,
  describeApplyRoutes,
  isPoolSnapshot,
  parseSnapshot,
  readSnapshot,
  snapshotPathFor,
  snapshotPoolTiers,
  tierSnapshotKeys,
  writeSnapshot,
} from '../lib/snapshot.mjs';

function withChangeDir(label, fn) {
  const change = `spec-check-${label}-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const dir = path.join('/tmp/spec-flow', change);
  try {
    return fn({ change, dir, file: snapshotPathFor(change) });
  } finally {
    rmrf(dir);
  }
}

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

test('deriveSnapshotRoutes：池映射按已配置档派生（仅部分档时缺档不出键）', () => {
  const mapping = {
    models: new Map([
      [
        'apply',
        {
          pool: {
            light: { provider: 'p1', model: 'l1', fallback: null },
            heavy: { provider: 'p2', model: 'h2', fallback: { provider: 'p3', model: 'f3' } },
          },
        },
      ],
      ['vision', { provider: 'p1', model: 'v1', fallback: null }],
      ['verify', { provider: 'p1', model: 'x1', fallback: null }],
    ]),
  };
  const routes = deriveSnapshotRoutes(mapping);
  assert.deepEqual(routes, {
    apply_light: 'p1/l1',
    apply_light_fallback: 'none',
    apply_heavy: 'p2/h2',
    apply_heavy_fallback: 'p3/f3',
    vision: 'p1/v1',
    verify: 'p1/x1',
  });
  assert.deepEqual(Object.keys(routes), [
    'apply_light',
    'apply_light_fallback',
    'apply_heavy',
    'apply_heavy_fallback',
    'vision',
    'verify',
  ]);
  assert.equal(isPoolSnapshot(routes), true);
  assert.equal('apply' in routes, false);
  assert.equal('apply_fallback' in routes, false);
  assert.equal('apply_standard' in routes, false);
});

test('deriveSnapshotRoutes：池映射 + --model apply= 整池扁平为单路由', () => {
  const mapping = {
    models: new Map([
      [
        'apply',
        {
          pool: {
            light: { provider: 'p1', model: 'l1', fallback: { provider: 'p2', model: 'f1' } },
            standard: { provider: 'p1', model: 's1', fallback: { provider: 'p2', model: 'f2' } },
          },
        },
      ],
      ['vision', { provider: 'p1', model: 'v1', fallback: null }],
      ['verify', { provider: 'p1', model: 'x1', fallback: null }],
    ]),
  };
  const routes = deriveSnapshotRoutes(mapping, new Map([['apply', { provider: 'p9', model: 'm9' }]]));
  assert.deepEqual(routes, {
    apply: 'p9/m9',
    apply_fallback: 'none',
    vision: 'p1/v1',
    verify: 'p1/x1',
  });
  assert.equal(isPoolSnapshot(routes), false);
  assert.equal('apply_light' in routes, false);
  assert.equal('apply_standard' in routes, false);
});

test('池快照写读往返：apply_<档> 键按 TIERS 顺序落盘，无扁平 apply 键', () => {
  withChangeDir('pool-roundtrip', ({ change, dir, file }) => {
    const first = writeSnapshot(file, {
      change,
      stage: 'apply',
      routes: {
        apply_heavy_fallback: 'p4/h4',
        apply_heavy: 'p3/h3',
        apply_light: 'p1/l1',
        apply_light_fallback: 'none',
        apply_standard: 'p2/s2',
        apply_standard_fallback: 'p5/s5',
        vision: 'p1/v1',
        verify: 'p1/x1',
      },
      engine: 'subagent',
      parallelism: 4,
      source: 'mapping',
    });
    assert.deepEqual(first.history, []);
    const parsed = readSnapshot(file);
    assert.equal(parsed.exists, true);
    assert.deepEqual(parsed.problems, []);
    assert.equal(parsed.routes.get('apply_light'), 'p1/l1');
    assert.equal(parsed.routes.get('apply_light_fallback'), 'none');
    assert.equal(parsed.routes.get('apply_standard'), 'p2/s2');
    assert.equal(parsed.routes.get('apply_standard_fallback'), 'p5/s5');
    assert.equal(parsed.routes.get('apply_heavy'), 'p3/h3');
    assert.equal(parsed.routes.get('apply_heavy_fallback'), 'p4/h4');
    assert.equal(parsed.routes.has('apply'), false);
    assert.equal(parsed.routes.has('apply_fallback'), false);
    assert.equal(parsed.meta.stage, 'apply');
    assert.equal(parsed.meta.source, 'mapping');
    assert.equal(parsed.meta.engine, 'subagent');
    assert.equal(parsed.meta.parallelism, '4');

    const text = fs.readFileSync(file, 'utf8');
    const order = [
      'apply_light',
      'apply_light_fallback',
      'apply_standard',
      'apply_standard_fallback',
      'apply_heavy',
      'apply_heavy_fallback',
    ];
    const positions = order.map((key) => text.indexOf(`- ${key}=`));
    for (let index = 0; index < order.length; index += 1) {
      assert.ok(positions[index] >= 0, `缺少行 ${order[index]}`);
      if (index > 0) assert.ok(positions[index] > positions[index - 1], `${order[index]} 顺序错误`);
    }
    assert.equal(/^- apply=/m.test(text), false);
    assert.equal(/^- apply_fallback=/m.test(text), false);
    assert.equal(fs.readdirSync(dir).filter((name) => name.includes('.tmp')).length, 0);
  });
});

test('快照 footer：池形态含 inherit 分支与池成员留痕，扁平形态逐字保留旧两行', () => {
  withChangeDir('footer-pool', ({ change, file }) => {
    writeSnapshot(file, {
      change,
      routes: {
        apply_light: 'p1/l1',
        apply_light_fallback: 'none',
        vision: 'p1/v1',
        verify: 'p1/x1',
      },
    });
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /^- 自证契约（池形态 apply\/<档>）：/m);
    assert.match(text, /本键 apply_<档>=inherit → 回执首行 ROUTE-ACK model=<实际模型>/);
    assert.match(text, /POOL-MEMBER actual=<实际模型>/);
    assert.equal(text.includes('自证契约：子代理开工读本键'), false);
  });
  withChangeDir('footer-flat', ({ change, file }) => {
    writeSnapshot(file, {
      change,
      routes: {
        apply: 'p1/m1',
        apply_fallback: 'none',
        vision: 'p1/v1',
        verify: 'p1/x1',
      },
    });
    const text = fs.readFileSync(file, 'utf8');
    const flatFooter =
      '- 自证契约：子代理开工读本键，与系统提示「powered by <模型> model」比对；一致 → 回执首行 ROUTE-ACK model=<实际模型>（lead 不预填）；不符 → 停手 + 上行 + ROUTE-MISMATCH；快照缺失 → ROUTE-LEGACY；键缺失 → ROUTE-MISSING';
    assert.ok(text.split('\n').includes(flatFooter));
    assert.ok(text.endsWith(`${flatFooter}\n`));
    assert.equal(text.includes('池形态'), false);
  });
});

test('逐键 history：池快照重写逐键记录变化，before 为 none/inherit 不记', () => {
  withChangeDir('history-pool', ({ change, file }) => {
    writeSnapshot(file, {
      change,
      routes: {
        apply_light: 'p1/l1',
        apply_light_fallback: 'none',
        apply_standard: 'p2/s2',
        apply_standard_fallback: 'p3/f3',
        apply_heavy: 'p4/h4',
        apply_heavy_fallback: 'inherit',
        vision: 'p1/v1',
        verify: 'p1/x1',
      },
    });
    const second = writeSnapshot(file, {
      change,
      routes: {
        apply_light: 'p1/l9',
        apply_light_fallback: 'p6/f6',
        apply_standard: 'p2/s2',
        apply_standard_fallback: 'p7/f7',
        apply_heavy: 'p4/h4',
        apply_heavy_fallback: 'p8/f8',
        vision: 'p1/v1',
        verify: 'p1/x1',
      },
    });
    assert.equal(second.history.length, 2);
    assert.match(second.history[0], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2} apply_light p1\/l1 -> p1\/l9$/);
    assert.match(
      second.history[1],
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2} apply_standard_fallback p3\/f3 -> p7\/f7$/,
    );
    assert.equal(second.history.some((entry) => entry.includes('apply_light_fallback')), false);
    assert.equal(second.history.some((entry) => entry.includes('apply_heavy_fallback')), false);
    assert.deepEqual(readSnapshot(file).history, second.history);
  });
});

test('形态切换：池快照改写扁平记 form pool -> flat，再切回记 form flat -> pool', () => {
  const mapping = {
    models: new Map([
      [
        'apply',
        {
          pool: {
            light: { provider: 'p1', model: 'l1', fallback: { provider: 'p2', model: 'f2' } },
            standard: { provider: 'p3', model: 's3', fallback: null },
          },
        },
      ],
      ['vision', { provider: 'p1', model: 'v1', fallback: null }],
      ['verify', { provider: 'p1', model: 'x1', fallback: null }],
    ]),
  };
  withChangeDir('form-switch', ({ change, file }) => {
    const poolRoutes = deriveSnapshotRoutes(mapping);
    writeSnapshot(file, { change, routes: poolRoutes });
    const flatRoutes = deriveSnapshotRoutes(mapping, new Map([['apply', { provider: 'p9', model: 'm9' }]]));
    const flattened = writeSnapshot(file, { change, routes: flatRoutes, source: '--model' });
    assert.equal(flattened.history.length, 1);
    assert.match(flattened.history[0], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2} form pool -> flat$/);
    const readFlat = readSnapshot(file);
    assert.equal(readFlat.routes.get('apply'), 'p9/m9');
    assert.equal(readFlat.routes.get('apply_fallback'), 'none');
    assert.equal(readFlat.routes.has('apply_light'), false);
    assert.equal(readFlat.routes.has('apply_standard_fallback'), false);
    assert.deepEqual(readFlat.problems, []);

    const back = writeSnapshot(file, { change, routes: poolRoutes, source: 'mapping' });
    assert.equal(back.history.length, 2);
    assert.equal(back.history[0], flattened.history[0]);
    assert.match(back.history[1], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2} form flat -> pool$/);
    assert.equal(readSnapshot(file).routes.has('apply'), false);
  });
});

test('未知池键 apply_ultra：parseSnapshot 记 problems，writeSnapshot 拒绝写入', () => {
  const parsed = parseSnapshot(`- apply_light=p1/l1
- apply_light_fallback=none
- apply_ultra=p9/m9
- vision=p1/v1
- verify=p1/x1
`);
  assert.equal(parsed.problems.length, 1);
  assert.match(parsed.problems[0], /apply_ultra/);
  assert.match(parsed.problems[0], /未知/);
  assert.equal(parsed.routes.has('apply_ultra'), false);
  assert.equal(parsed.routes.get('apply_light'), 'p1/l1');

  withChangeDir('unknown-key', ({ change, file }) => {
    assert.throws(
      () => writeSnapshot(file, { change, routes: { apply_ultra: 'p9/m9' } }),
      (err) => {
        assert.equal(err.checkExit, 2);
        assert.equal(err.checkCode, 'SNAPSHOT');
        assert.match(err.message, /未知路由键 apply_ultra/);
        return true;
      },
    );
    assert.equal(fs.existsSync(file), false);
  });
});

test('混合形态：parseSnapshot 记 problems，writeSnapshot 拒绝写入且不落盘', () => {
  const parsed = parseSnapshot(`- apply=p1/m1
- apply_fallback=none
- apply_light=p1/l1
- apply_light_fallback=p2/f2
- vision=p1/v1
- verify=p1/x1
`);
  assert.equal(parsed.problems.length, 1);
  assert.match(parsed.problems[0], /混合/);
  assert.equal(parsed.routes.get('apply'), 'p1/m1');
  assert.equal(parsed.routes.get('apply_light'), 'p1/l1');
  assert.deepEqual(parseSnapshot('- apply=p1/m1\n- apply_fallback=none\n').problems, []);
  assert.deepEqual(parseSnapshot('- apply_light=p1/l1\n- apply_light_fallback=none\n').problems, []);

  withChangeDir('mixed-form', ({ change, file }) => {
    assert.throws(
      () =>
        writeSnapshot(file, {
          change,
          routes: {
            apply: 'p1/m1',
            apply_fallback: 'none',
            apply_light: 'p1/l1',
            apply_light_fallback: 'none',
          },
        }),
      (err) => {
        assert.equal(err.checkExit, 2);
        assert.equal(err.checkCode, 'SNAPSHOT');
        assert.match(err.message, /混合形态/);
        return true;
      },
    );
    assert.equal(fs.existsSync(file), false);
  });
});

test('池档工具：tierSnapshotKeys、snapshotPoolTiers、isPoolSnapshot 与 describeApplyRoutes', () => {
  assert.equal(tierSnapshotKeys('light'), 'apply_light');
  assert.equal(tierSnapshotKeys('standard', { fallback: true }), 'apply_standard_fallback');

  const poolObj = { apply_standard: 'p2/s2', apply_light: 'p1/l1', apply_light_fallback: 'none' };
  assert.deepEqual(snapshotPoolTiers(poolObj), ['light', 'standard']);
  assert.equal(isPoolSnapshot(poolObj), true);
  assert.equal(describeApplyRoutes(poolObj), 'pool(light,standard)');

  const poolMap = new Map([['apply_heavy', 'p3/h3']]);
  assert.deepEqual(snapshotPoolTiers(poolMap), ['heavy']);
  assert.equal(isPoolSnapshot(poolMap), true);
  assert.equal(describeApplyRoutes(poolMap), 'pool(heavy)');

  const flat = { apply: 'p1/m1', apply_fallback: 'none' };
  assert.deepEqual(snapshotPoolTiers(flat), []);
  assert.equal(isPoolSnapshot(flat), false);
  assert.equal(describeApplyRoutes(flat), 'p1/m1');
  assert.equal(describeApplyRoutes({}), '?');
  assert.equal(describeApplyRoutes({ apply: 'inherit' }), 'inherit');
});

test('overrides 元数据：写侧记录覆盖键列表，读侧解析为 meta.overrides', () => {
  withChangeDir('overrides-meta', ({ change, file }) => {
    const written = writeSnapshot(file, {
      change,
      routes: { apply: 'p9/m9', apply_fallback: 'none', vision: 'p1/v1', verify: 'p1/x1' },
      source: '--model',
      overrides: new Map([['apply', { provider: 'p9', model: 'm9' }]]),
    });
    assert.deepEqual(written.history, []);
    const parsed = readSnapshot(file);
    assert.deepEqual(parsed.meta.overrides, ['apply']);
    assert.match(fs.readFileSync(file, 'utf8'), /- written=\S+ stage=apply source=--model overrides=apply\n/);
  });
  withChangeDir('overrides-none', ({ change, file }) => {
    writeSnapshot(file, { change, routes: { apply: 'p1/m1', apply_fallback: 'none' } });
    const parsed = readSnapshot(file);
    assert.equal('overrides' in parsed.meta, false);
    assert.equal(fs.readFileSync(file, 'utf8').includes('overrides='), false);
  });
});
