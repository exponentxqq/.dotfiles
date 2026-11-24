import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { REPO_ROOT, runBin } from './helpers.mjs';

const authorizedSurface = () => {
  const mapping = loadMapping(defaultMappingPath());
  const lines = [];
  for (const route of mapping.models.values()) {
    lines.push(`provider=${route.provider} model=${route.model}`);
    if (route.fallback) lines.push(`provider=${route.fallback.provider} model=${route.fallback.model}`);
  }
  return [...new Set(lines)].join('\n') + '\n';
};

test('route-check：默认静态核对 → ok-static，有界且含 AUTH unchecked', () => {
  const result = runBin('route-check', [], { cwd: REPO_ROOT });
  assert.equal(result.code, 0);
  assert.match(result.stdout, /VERDICT ok-static/);
  assert.match(result.stdout, /!AUTH unchecked/);
  assert.match(result.stdout, /mapping=7/);
  assert.match(result.stdout, /allowedModels=8/);
  assert.ok(result.stdout.trimEnd().split('\n').length <= 20);
});

test('route-check：--print-providers 与 --image-key', () => {
  const providers = runBin('route-check', ['--print-providers'], { cwd: REPO_ROOT });
  assert.equal(providers.code, 0);
  assert.match(providers.stdout, /VERDICT providers/);
  assert.match(providers.stdout, /provider=zcode-plan keys=/);
  assert.match(providers.stdout, /providerCount=/);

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
  const surface = authorizedSurface().split('\n').filter((line) => !line.includes('opencode-go/deepseek-v4.1-flash') && !line.includes('provider=opencode-go model=deepseek-v4.1-flash'));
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
