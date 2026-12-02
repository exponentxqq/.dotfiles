import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { REPO_ROOT, runBin, tempDir, write } from './helpers.mjs';

const mappingValue = (key) => {
  const mapping = loadMapping(defaultMappingPath());
  const route = key === 'apply_fallback' ? mapping.models.get('apply')?.fallback : mapping.models.get(key);
  return route ? `${route.provider}/${route.model}` : 'inherit';
};

const snapshotText = (overrides = {}) => {
  const routes = {
    apply: mappingValue('apply'),
    apply_fallback: 'none',
    vision: 'inherit',
    verify: mappingValue('verify'),
    ...overrides,
  };
  return [
    '# 路由快照（demo）',
    `- written=2026-11-25T15:00:00+08:00 stage=apply source=${overrides.source ?? '--model'}`,
    `- apply=${routes.apply}`,
    `- apply_fallback=${routes.apply_fallback}`,
    `- vision=${routes.vision}`,
    `- verify=${routes.verify}`,
    '- engine=subagent parallelism=8',
    '',
  ].join('\n');
};

const makeSnapshot = (text = snapshotText()) => {
  const dir = tempDir('spec-check-dispatch-');
  const file = path.join(dir, 'demo', 'routing.md');
  write(file, text);
  return file;
};

test('dispatch：快照可解析 → 输出可复制 args，≤12 行', () => {
  const file = makeSnapshot();
  const result = runBin('dispatch', ['--snapshot', file, '--key', 'apply'], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /VERDICT ready/);
  assert.match(result.stdout, /change=\(snapshot\) key=apply/);
  const route = mappingValue('apply');
  assert.match(result.stdout, new RegExp(`route=${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} src=snapshot`));
  const [provider, model] = route.split('/');
  assert.ok(result.stdout.includes(`args=${JSON.stringify({ provider, model })}`));
  assert.match(result.stdout, /prompt=路由键=apply｜快照=/);
  assert.match(result.stdout, /提示只写路由键与快照路径，不写期望模型/);
  assert.match(result.stdout, /ROUTE-ACK model=<其系统提示实际模型>/);
  assert.ok(result.stdout.trimEnd().split('\n').length <= 12);
});

test('dispatch：inherit 不传参，仍 ready', () => {
  const file = makeSnapshot(snapshotText({ apply: 'inherit' }));
  const result = runBin('dispatch', ['--snapshot', file], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /route=inherit/);
  assert.match(result.stdout, /args=\{\}/);
  assert.match(result.stdout, /VERDICT ready/);
});

test('dispatch：快照缺失 → unchecked exit 2；键缺失 → mismatch exit 1', () => {
  const missing = runBin('dispatch', ['--snapshot', '/tmp/spec-check-no-such-snapshot/routing.md'], { cwd: REPO_ROOT });
  assert.equal(missing.code, 2);
  assert.match(missing.stdout, /VERDICT unchecked/);
  assert.match(missing.stdout, /!SNAPSHOT missing/);

  const file = makeSnapshot();
  const noKey = runBin('dispatch', ['--snapshot', file, '--key', 'panel'], { cwd: REPO_ROOT });
  assert.equal(noKey.code, 1);
  assert.match(noKey.stdout, /VERDICT mismatch/);
  assert.match(noKey.stdout, /!KEY missing key=panel/);
});

test('dispatch：source=--model 不判过期；source=mapping 不一致 → mismatch', () => {
  const overridden = makeSnapshot(snapshotText({ apply: 'zai/glm-4.6', source: '--model' }));
  const overrideRun = runBin('dispatch', ['--snapshot', overridden], { cwd: REPO_ROOT });
  assert.equal(overrideRun.code, 0);
  assert.match(overrideRun.stdout, /source=--model/);
  assert.match(overrideRun.stdout, /VERDICT ready/);

  const staleFile = makeSnapshot(snapshotText({ apply: 'zai/glm-4.6', source: 'mapping' }));
  const stale = runBin('dispatch', ['--snapshot', staleFile], { cwd: REPO_ROOT });
  assert.equal(stale.code, 1);
  assert.match(stale.stdout, /VERDICT mismatch/);
  assert.match(stale.stdout, /!STALE mapping=/);

  const freshFile = makeSnapshot(snapshotText({ source: 'mapping' }));
  const fresh = runBin('dispatch', ['--snapshot', freshFile], { cwd: REPO_ROOT });
  assert.equal(fresh.code, 0);
  assert.match(fresh.stdout, /VERDICT ready/);

  const direct = runBin('dispatch', ['--snapshot', staleFile, '--no-mapping'], { cwd: REPO_ROOT });
  assert.equal(direct.code, 0);
  assert.match(direct.stdout, /VERDICT ready/);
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
