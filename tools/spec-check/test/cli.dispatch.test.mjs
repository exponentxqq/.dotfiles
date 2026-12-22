import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { TIERS, defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { deriveSnapshotRoutes, snapshotPathFor, writeSnapshot } from '../lib/snapshot.mjs';
import { REPO_ROOT, rmrf, runBin, tempDir, write } from './helpers.mjs';

const poolMapping = loadMapping(defaultMappingPath());
const poolApply = poolMapping.models.get('apply');
const routeValue = (route) => `${route.provider}/${route.model}`;
const tierRoute = (tier) => poolApply.pool[tier];
const tierRouteValue = (tier) => routeValue(tierRoute(tier));
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let seq = 0;
const uniqueChange = (label) => `dispatch-${label}-${process.pid}-${Date.now()}-${++seq}`;

const withSnapshot = (options, fn) => {
  const spec = { routes: deriveSnapshotRoutes(poolMapping), source: 'mapping', ...options };
  const change = spec.change ?? uniqueChange('fixture');
  const file = snapshotPathFor(change);
  try {
    writeSnapshot(file, {
      change,
      stage: 'apply',
      routes: spec.routes,
      engine: poolMapping.engine,
      parallelism: poolMapping.parallelism,
      source: spec.source,
      overrides: spec.overrides,
    });
    return fn(file, change);
  } finally {
    rmrf(path.dirname(file));
  }
};

const FLAT_MAPPING = `models:
  apply:
    provider: opencode-go
    model: deepseek-v4.1-flash
    fallback: { provider: zai-coding-cn, model: glm-5.3-flash }
  verify:
    provider: zai-coding-cn
    model: glm-5.3-flash
    fallback: { provider: opencode-go, model: deepseek-v4.1-flash }
  vision: { provider: zai-coding-cn, model: glm-5.3-flash }
engine: subagent
parallelism: 8
`;

const withFlatMapping = (fn) => {
  const dir = tempDir('spec-check-flat-mapping-');
  try {
    const file = path.join(dir, 'spec-workflow.yaml');
    write(file, FLAT_MAPPING);
    return fn(file, loadMapping(file));
  } finally {
    rmrf(dir);
  }
};

test('dispatch：池形态三档取参，首行 tier=、路由键 apply/<档>、≤12 行', () => {
  withSnapshot({}, (file) => {
    for (const tier of TIERS) {
      const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', tier]);
      assert.equal(result.code, 0);
      const route = tierRouteValue(tier);
      const [provider, model] = route.split('/');
      assert.match(
        result.stdout,
        new RegExp(`^change=\\(snapshot\\) key=apply tier=${tier} snapshot=${esc(file)} `, 'm'),
      );
      assert.match(result.stdout, new RegExp(`^route=${esc(route)} src=snapshot$`, 'm'));
      assert.ok(result.stdout.includes(`args=${JSON.stringify({ provider, model })}`));
      assert.match(result.stdout, new RegExp(`^prompt=路由键=apply/${tier}｜快照=${esc(file)}$`, 'm'));
      assert.match(result.stdout, /池成员判定见快照自证契约/);
      assert.match(result.stdout, /VERDICT ready/);
      assert.ok(result.stdout.trimEnd().split('\n').length <= 12);
    }
  });
});

test('dispatch：池形态 inherit 不传参，仍 ready 且含 prompt 行', () => {
  const routes = { ...deriveSnapshotRoutes(poolMapping), apply_light: 'inherit' };
  withSnapshot({ routes }, (file) => {
    const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'light']);
    assert.equal(result.code, 0);
    assert.match(result.stdout, /key=apply tier=light/);
    assert.match(result.stdout, /route=inherit src=snapshot/);
    assert.match(result.stdout, /args=\{\}/);
    assert.match(result.stdout, new RegExp(`prompt=路由键=apply/light｜快照=${esc(file)}`));
    assert.match(result.stdout, /VERDICT ready/);
  });
});

test('dispatch：池形态 none 不传参、不作为派发参数', () => {
  const routes = { ...deriveSnapshotRoutes(poolMapping), apply_standard: 'none' };
  withSnapshot({ routes }, (file) => {
    const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'standard']);
    assert.equal(result.code, 0);
    assert.match(result.stdout, /route=none src=snapshot/);
    assert.match(result.stdout, /args=\{\}/);
    assert.match(result.stdout, /prompt=路由键=apply\/standard｜快照=/);
    assert.match(result.stdout, /rule=none/);
    assert.match(result.stdout, /VERDICT ready/);
  });
});

test('dispatch：快照缺失 exit 2；未知键与未配置档缺键 → mismatch exit 1', () => {
  const missing = runBin('dispatch', ['--snapshot', '/tmp/spec-check-no-such-snapshot/routing.md'], { cwd: REPO_ROOT });
  assert.equal(missing.code, 2);
  assert.match(missing.stdout, /VERDICT unchecked/);
  assert.match(missing.stdout, /!SNAPSHOT missing/);

  const routes = deriveSnapshotRoutes(poolMapping);
  delete routes.apply_standard;
  delete routes.apply_standard_fallback;
  withSnapshot({ routes }, (file) => {
    const noKey = runBin('dispatch', ['--snapshot', file, '--key', 'panel']);
    assert.equal(noKey.code, 1);
    assert.match(noKey.stdout, /!KEY missing key=panel/);
    assert.match(noKey.stdout, /VERDICT mismatch/);

    const noTierKey = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'standard']);
    assert.equal(noTierKey.code, 1);
    assert.match(noTierKey.stdout, /!KEY missing key=apply_standard/);
    assert.match(noTierKey.stdout, /快照键：/);
    assert.match(noTierKey.stdout, /VERDICT mismatch/);
  });
});

test('dispatch：混合形态与未知 apply_* 快照键 → !SNAPSHOT exit 2', () => {
  const dir = tempDir('spec-check-dispatch-bad-');
  try {
    const mixed = path.join(dir, 'mixed.md');
    write(
      mixed,
      [
        '# 路由快照（demo）',
        '- written=2026-11-25T15:00:00+08:00 stage=apply source=mapping',
        '- apply=opencode-go/deepseek-v4.1-flash',
        '- apply_fallback=none',
        '- apply_light=zai-coding-cn/glm-5.3-flash',
        '- apply_light_fallback=none',
        '- vision=inherit',
        '- verify=inherit',
        '- engine=subagent parallelism=8',
      ].join('\n') + '\n',
    );
    const mixedRun = runBin('dispatch', ['--snapshot', mixed, '--key', 'apply', '--tier', 'light']);
    assert.equal(mixedRun.code, 2);
    assert.match(mixedRun.stdout, /VERDICT unchecked/);
    assert.match(mixedRun.stdout, /!SNAPSHOT/);
    assert.match(mixedRun.stdout, /混合/);

    const unknownKey = path.join(dir, 'unknown.md');
    write(
      unknownKey,
      [
        '# 路由快照（demo）',
        '- written=2026-11-25T15:00:00+08:00 stage=apply source=mapping',
        '- apply_light=zai-coding-cn/glm-5.3-flash',
        '- apply_ultra=zai-coding-cn/glm-5.4',
        '- vision=inherit',
        '- verify=inherit',
        '- engine=subagent parallelism=8',
      ].join('\n') + '\n',
    );
    const unknownRun = runBin('dispatch', ['--snapshot', unknownKey, '--key', 'apply', '--tier', 'light']);
    assert.equal(unknownRun.code, 2);
    assert.match(unknownRun.stdout, /VERDICT unchecked/);
    assert.match(unknownRun.stdout, /!SNAPSHOT/);
    assert.match(unknownRun.stdout, /apply_ultra/);
  } finally {
    rmrf(dir);
  }
});

test('dispatch：池成员判定——池内任意成员 ready，池外 → mismatch', () => {
  const member = routeValue(tierRoute('heavy').fallback);
  const routes = { ...deriveSnapshotRoutes(poolMapping), apply_standard: member };
  withSnapshot({ routes }, (file) => {
    const memberRun = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'standard']);
    assert.equal(memberRun.code, 0);
    assert.match(memberRun.stdout, new RegExp(`route=${esc(member)} src=snapshot`));
    assert.match(memberRun.stdout, /VERDICT ready/);
    const [provider, model] = member.split('/');
    assert.ok(memberRun.stdout.includes(`args=${JSON.stringify({ provider, model })}`));
  });

  const outside = 'zai/unknown-model';
  const routesOut = { ...deriveSnapshotRoutes(poolMapping), apply_light: outside };
  withSnapshot({ routes: routesOut }, (file) => {
    const stale = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'light']);
    assert.equal(stale.code, 1);
    assert.match(stale.stdout, /VERDICT mismatch/);
    assert.match(stale.stdout, new RegExp(`!STALE mapping=pool route=${esc(outside)} not-in-pool`));
  });
});

test('dispatch：扁平快照×池映射——source=mapping 过期；source=--model 整池扁平 ready、仅 vision 覆盖仍过期', () => {
  const applyRoute = tierRoute('standard');
  const flatRoutes = {
    apply: routeValue(applyRoute),
    apply_fallback: routeValue(applyRoute.fallback),
    vision: routeValue(poolMapping.models.get('vision')),
    verify: routeValue(poolMapping.models.get('verify')),
  };
  withSnapshot({ routes: flatRoutes, source: 'mapping' }, (file) => {
    const stale = runBin('dispatch', ['--snapshot', file, '--key', 'apply']);
    assert.equal(stale.code, 1);
    assert.match(stale.stdout, /!STALE mapping=pool/);
    assert.match(stale.stdout, /不按过期快照派发/);
    assert.match(stale.stdout, /VERDICT mismatch/);
  });

  const overrideRoute = { provider: 'opencode-go', model: 'deepseek-v4.1-flash' };
  const override = new Map([['apply', overrideRoute]]);
  withSnapshot({ routes: deriveSnapshotRoutes(poolMapping, override), source: '--model', overrides: override }, (file) => {
    const flatReady = runBin('dispatch', ['--snapshot', file, '--key', 'apply']);
    assert.equal(flatReady.code, 0);
    assert.match(flatReady.stdout, /key=apply snapshot=/);
    assert.doesNotMatch(flatReady.stdout, /tier=/);
    assert.match(flatReady.stdout, /route=opencode-go\/deepseek-v4\.1-flash src=snapshot/);
    assert.match(flatReady.stdout, /prompt=路由键=apply｜快照=/);
    assert.match(flatReady.stdout, /VERDICT ready/);
    assert.doesNotMatch(flatReady.stdout, /池成员判定/);
  });

  const visionOverride = new Map([['vision', { provider: 'zai-coding-cn', model: 'glm-5.3-flash' }]]);
  const visionRoutes = {
    apply: routeValue(applyRoute),
    apply_fallback: 'none',
    vision: 'zai-coding-cn/glm-5.3-flash',
    verify: routeValue(poolMapping.models.get('verify')),
  };
  withSnapshot({ routes: visionRoutes, source: '--model', overrides: visionOverride }, (file) => {
    const stale = runBin('dispatch', ['--snapshot', file, '--key', 'apply']);
    assert.equal(stale.code, 1);
    assert.match(stale.stdout, /!STALE mapping=pool/);
    assert.match(stale.stdout, /VERDICT mismatch/);
  });
});

test('dispatch：池快照×扁平映射 → mapping=single-route 过期', () => {
  withFlatMapping((flatFile) => {
    withSnapshot({}, (file) => {
      const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'light', '--mapping', flatFile]);
      assert.equal(result.code, 1);
      assert.match(result.stdout, /!STALE mapping=single-route/);
      assert.match(result.stdout, /VERDICT mismatch/);
    });
  });
});

test('dispatch：--tier 缺参/非法/非 apply 键/直接池键 → exit 2 !ARGS', () => {
  withSnapshot({}, (file) => {
    const missingTier = runBin('dispatch', ['--snapshot', file, '--key', 'apply']);
    assert.equal(missingTier.code, 2);
    assert.match(missingTier.stdout, /!ARGS/);
    assert.match(missingTier.stdout, /池形态快照必须提供 --tier/);
    assert.match(missingTier.stdout, /可用档：light\|standard\|heavy/);

    const invalidTier = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'ultra']);
    assert.equal(invalidTier.code, 2);
    assert.match(invalidTier.stdout, /!ARGS/);
    assert.match(invalidTier.stdout, /--tier 只支持 light\|standard\|heavy：ultra/);

    const nonApply = runBin('dispatch', ['--snapshot', file, '--key', 'vision', '--tier', 'light']);
    assert.equal(nonApply.code, 2);
    assert.match(nonApply.stdout, /!ARGS/);
    assert.match(nonApply.stdout, /--tier 仅适用于 --key apply/);

    for (const directKey of ['apply_light', 'apply_light_fallback', 'apply_heavy']) {
      const direct = runBin('dispatch', ['--snapshot', file, '--key', directKey]);
      assert.equal(direct.code, 2);
      assert.match(direct.stdout, /!ARGS/);
      assert.match(direct.stdout, /池快照以 --key apply --tier <档> 取参/);
    }
  });
});

test('dispatch：扁平快照不接受 --tier → exit 2', () => {
  const flatRoutes = {
    apply: tierRouteValue('standard'),
    apply_fallback: routeValue(tierRoute('standard').fallback),
    vision: routeValue(poolMapping.models.get('vision')),
    verify: routeValue(poolMapping.models.get('verify')),
  };
  withSnapshot({ routes: flatRoutes, source: 'mapping' }, (file) => {
    const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--tier', 'light']);
    assert.equal(result.code, 2);
    assert.match(result.stdout, /!ARGS/);
    assert.match(result.stdout, /非池形态快照不接受 --tier（单路由快照）/);
    assert.match(result.stdout, /VERDICT unchecked/);
  });
});

test('dispatch：--change 与 --snapshot 互斥、缺参、未知选项 → exit 2', () => {
  const both = runBin('dispatch', ['--change', 'demo', '--snapshot', '/tmp/x/routing.md'], { cwd: REPO_ROOT });
  assert.equal(both.code, 2);
  assert.match(both.stdout, /!ARGS/);

  const neither = runBin('dispatch', [], { cwd: REPO_ROOT });
  assert.equal(neither.code, 2);
  assert.match(neither.stdout, /!ARGS/);

  const unknown = runBin('dispatch', ['--snapshot', '/tmp/x/routing.md', '--nope'], { cwd: REPO_ROOT });
  assert.equal(unknown.code, 2);
  assert.match(unknown.stdout, /!ARGS/);
});

test('dispatch：临时扁平映射 + --mapping 保留扁平旧行为', () => {
  withFlatMapping((flatFile, flatMapping) => {
    const routes = deriveSnapshotRoutes(flatMapping);
    const expected = routeValue(flatMapping.models.get('apply'));
    const [provider, model] = expected.split('/');
    withSnapshot({ routes, source: 'mapping' }, (file) => {
      const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply', '--mapping', flatFile]);
      assert.equal(result.code, 0);
      assert.match(result.stdout, /^change=\(snapshot\) key=apply snapshot=/m);
      assert.doesNotMatch(result.stdout, /tier=/);
      assert.match(result.stdout, new RegExp(`^route=${esc(expected)} src=snapshot$`, 'm'));
      assert.ok(result.stdout.includes(`args=${JSON.stringify({ provider, model })}`));
      assert.match(result.stdout, /^prompt=路由键=apply｜快照=/m);
      assert.doesNotMatch(result.stdout, /池成员判定/);
      assert.match(result.stdout, /子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>/);
      assert.match(result.stdout, /VERDICT ready/);
      assert.ok(result.stdout.trimEnd().split('\n').length <= 12);
    });
  });
});
