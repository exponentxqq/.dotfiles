import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { configuredTiers, defaultMappingPath, isPoolRoute, loadMapping } from '../lib/mapping.mjs';
import { deriveSnapshotRoutes, snapshotPathFor, writeSnapshot } from '../lib/snapshot.mjs';
import { REPO_ROOT, rmrf, runBin, tempDir, write } from './helpers.mjs';

const mapping = loadMapping(defaultMappingPath());
const applyPool = mapping.models.get('apply');
const routeValue = (route) => `${route.provider}/${route.model}`;
const esc = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const authorizedSurface = () => {
  const lines = [];
  for (const route of mapping.models.values()) {
    if (isPoolRoute(route)) {
      for (const tier of configuredTiers(route)) {
        const tierRoute = route.pool[tier];
        lines.push(`provider=${tierRoute.provider} model=${tierRoute.model}`);
        if (tierRoute.fallback) {
          lines.push(`provider=${tierRoute.fallback.provider} model=${tierRoute.fallback.model}`);
        }
      }
      continue;
    }
    lines.push(`provider=${route.provider} model=${route.model}`);
    if (route.fallback) lines.push(`provider=${route.fallback.provider} model=${route.fallback.model}`);
  }
  return [...new Set(lines)].join('\n') + '\n';
};

test('route-check：默认静态核对 → ok-static，映射池各档全绿且含 AUTH unchecked', () => {
  const result = runBin('route-check', [], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /VERDICT ok-static/);
  assert.match(result.stdout, /!AUTH unchecked/);
  assert.match(result.stdout, /mapping=8/);
  assert.match(result.stdout, /allowedModels=8/);
  for (const tier of configuredTiers(applyPool)) {
    const route = applyPool.pool[tier];
    assert.match(
      result.stdout,
      new RegExp(`^key=apply\\.${tier} route=${esc(routeValue(route))} static=ok auth=unchecked src=mapping`, 'm'),
    );
  }
  assert.ok(result.stdout.trimEnd().split('\n').length <= 20);
});

test('route-check：--print-providers 池 provider keys 与 --image-key vision', () => {
  const providers = runBin('route-check', ['--print-providers'], { cwd: REPO_ROOT });
  assert.equal(providers.code, 0);
  assert.match(providers.stdout, /VERDICT providers/);
  // 拓扑断言绑定 dsh/spec-workflow.yaml 当前池值（值以 YAML 为唯一来源；路由调整须同步本断言）
  assert.match(providers.stdout, /provider=zai-coding-cn keys=.*apply\.light.*apply\.standard\.fallback.*apply\.heavy\.fallback/);
  assert.match(providers.stdout, /provider=opencode-go keys=.*apply\.light\.fallback.*apply\.standard/);
  assert.match(providers.stdout, /provider=deepseek-official keys=.*apply\.heavy(?![.\w])/);
  assert.match(providers.stdout, /providerCount=3/);
  assert.doesNotMatch(providers.stdout, /provider=zcode-plan/);

  const image = runBin('route-check', ['--image-key', 'vision'], { cwd: REPO_ROOT });
  assert.equal(image.code, 0);
  assert.match(image.stdout, /image=(yes|no|unknown) key=vision route=/);
  assert.match(image.stdout, /source=/);
});

test('route-check：--model 越界 → mismatch exit 1', () => {
  const result = runBin('route-check', ['--model', 'apply=zai/does-not-exist'], { cwd: REPO_ROOT });
  assert.equal(result.code, 1);
  assert.match(result.stdout, /VERDICT mismatch/);
  assert.match(result.stdout, /!ROUTE key=apply route=zai\/does-not-exist static=missing-in-allowedModels/);
});

test('route-check：完整授权面 → ok（auth=checked）', () => {
  const result = runBin('route-check', ['--authorized-stdin'], { cwd: REPO_ROOT, input: authorizedSurface() });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /auth=checked/);
  assert.match(result.stdout, /VERDICT ok/);
  assert.doesNotMatch(result.stdout, /!AUTH unchecked/);
});

test('route-check：授权面缺一条 → exit 1，不静默通过', () => {
  const surface = authorizedSurface()
    .split('\n')
    .filter((line) => !line.includes('provider=opencode-go model=deepseek-v4.1-flash'));
  const result = runBin('route-check', ['--authorized-stdin'], { cwd: REPO_ROOT, input: `${surface.join('\n')}\n` });
  assert.equal(result.code, 1);
  assert.match(result.stdout, /VERDICT mismatch/);
  assert.match(result.stdout, /!AUTH key=/);
});

test('route-check：畸形授权输入 exit 2；冲突参数 exit 2；未知选项 exit 2', () => {
  const malformed = runBin('route-check', ['--authorized-stdin'], { cwd: REPO_ROOT, input: '这不是路由\n' });
  assert.equal(malformed.code, 2);
  assert.match(malformed.stdout, /VERDICT authorized-unparsed/);

  const conflict = runBin('route-check', ['--authorized-stdin', '--no-authorized'], { cwd: REPO_ROOT, input: '' });
  assert.equal(conflict.code, 2);
  assert.match(conflict.stdout, /!ARGS/);

  const unknown = runBin('route-check', ['--nope'], { cwd: REPO_ROOT });
  assert.equal(unknown.code, 2);
  assert.match(unknown.stdout, /!ARGS 未知选项/);
});

test('route-check：快照缺失 exit 2；--snapshot 核对写入后的快照', () => {
  const missing = runBin('route-check', ['--snapshot', '/tmp/spec-flow/no-such-change-xyz/routing.md'], { cwd: REPO_ROOT });
  assert.equal(missing.code, 2);
  assert.match(missing.stdout, /VERDICT unchecked/);
  assert.match(missing.stdout, /!SNAPSHOT missing/);

  const help = runBin('route-check', ['--help'], { cwd: REPO_ROOT });
  assert.equal(help.code, 0);
  assert.match(help.stdout, /用法：route-check/);
});

test('route-check：--model apply= 池映射整池扁平只出单条 key=apply src=--model', () => {
  const route = routeValue(applyPool.pool.standard);
  const result = runBin('route-check', ['--model', `apply=${route}`], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /VERDICT ok-static/);
  assert.match(
    result.stdout,
    new RegExp(`^key=apply route=${esc(route)} static=ok auth=unchecked src=--model fallback=none fb=-$`, 'm'),
  );
  assert.doesNotMatch(result.stdout, /key=apply\.(light|standard|heavy)/);
});

test('route-check：--image-key apply.heavy 可用', () => {
  const heavy = applyPool.pool.heavy;
  const result = runBin('route-check', ['--image-key', 'apply.heavy'], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(
    result.stdout,
    new RegExp(`image=(yes|no|unknown) key=apply\\.heavy route=${esc(routeValue(heavy))} source=\\S+`),
  );
});

test('route-check：池形态 --image-key apply → exit 2 并列出可用档', () => {
  const result = runBin('route-check', ['--image-key', 'apply'], { cwd: REPO_ROOT });
  assert.equal(result.code, 2);
  assert.match(result.stdout, /!ARGS/);
  assert.match(result.stdout, /--image-key apply 不能指向池形态路由/);
  assert.match(result.stdout, /apply\.light/);
  assert.match(result.stdout, /apply\.standard/);
  assert.match(result.stdout, /apply\.heavy/);
  assert.match(result.stdout, /VERDICT unchecked/);
});

test('route-check：池映射缺档白名单 → mismatch', () => {
  const dir = tempDir('spec-check-pool-whitelist-');
  try {
    const mappingFile = path.join(dir, 'mapping.yaml');
    const profileFile = path.join(dir, 'profile.yml');
    write(
      mappingFile,
      `models:
  apply:
    pool:
      light: { provider: p1, model: l1 }
      standard: { provider: p2, model: s2 }
      heavy: { provider: p3, model: h3 }
engine: subagent
parallelism: 8
`,
    );
    write(
      profileFile,
      `- id: subagent-model-selection-settings
  config:
    enabled: true
    allowedModels:
      - { provider: p1, model: l1 }
      - { provider: p2, model: s2 }
- id: sentinel
`,
    );
    const result = runBin('route-check', ['--mapping', mappingFile, '--profile', profileFile], { cwd: REPO_ROOT });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /VERDICT mismatch/);
    assert.match(result.stdout, /^key=apply\.heavy route=p3\/h3 static=bad auth=unchecked src=mapping/m);
    assert.match(result.stdout, /!ROUTE key=apply\.heavy route=p3\/h3 static=missing-in-allowedModels/);
  } finally {
    rmrf(dir);
  }
});

test('route-check：--snapshot 池快照 covered=8 且 ok-static', () => {
  const change = `route-snapshot-${process.pid}-${Date.now()}`;
  const file = snapshotPathFor(change);
  try {
    writeSnapshot(file, {
      change,
      stage: 'apply',
      routes: deriveSnapshotRoutes(mapping),
      engine: mapping.engine,
      parallelism: mapping.parallelism,
      source: 'mapping',
    });
    const result = runBin('route-check', ['--snapshot', file], { cwd: REPO_ROOT });
    assert.equal(result.code, 0);
    assert.match(result.stdout, /VERDICT ok-static/);
    assert.match(result.stdout, new RegExp(`snapshot=${esc(file)} stage=apply covered=8`));
  } finally {
    rmrf(path.dirname(file));
  }
});
