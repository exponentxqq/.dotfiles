import test from 'node:test';
import assert from 'node:assert/strict';
import { run, whichSync } from '../lib/proc.mjs';

test('whichSync 命中真实命令、拒绝不存在的命令与目录', () => {
  assert.ok(whichSync('node'));
  assert.equal(whichSync('definitely-not-a-command-spec-check'), null);
  assert.equal(whichSync('/tmp'), null);
});

test('run 捕获 stdout/stderr 与退出码', () => {
  const ok = run(process.execPath, ['-e', 'process.stdout.write("hi")']);
  assert.equal(ok.ok, true);
  assert.equal(ok.code, 0);
  assert.equal(ok.stdout, 'hi');

  const bad = run(process.execPath, ['-e', 'process.stderr.write("boom");process.exit(3)']);
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 3);
  assert.equal(bad.stderr, 'boom');
});

test('run 区分 ENOENT 与超时', () => {
  const missing = run('definitely-not-a-command-spec-check', []);
  assert.equal(missing.notFound, true);
  assert.equal(missing.ok, false);

  const slow = run(process.execPath, ['-e', 'setTimeout(()=>{}, 2000)'], { timeoutMs: 150 });
  assert.equal(slow.ok, false);
  assert.equal(slow.timedOut, true);
});
