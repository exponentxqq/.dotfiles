import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { rmrf, tempDir, write } from './helpers.mjs';
import { parseRegistry, readRegistry } from '../lib/registry.mjs';

const V4 = `# demo 派发台账

- 模式 auto｜引擎 subagent

- T1.1 | scope=a/b.ts,c/d.ts | agent=apply-1-1 | state=done | at=2026-01-01T10:00+08:00 | src=receipt | route=p/m | reason=核对通过
- T1.2 | scope=e/f.ts | agent=pending | state=active | at=2026-01-01T10:05+08:00 | src=dispatch | route=p/m | reason=
- T1.3 | scope=g/h.ts | agent=apply-1-3 | state=stalled | at=2026-01-01T10:10+08:00 | src=recover | route=p/m | reason=零落盘
- T2.1@r2 | scope=i/ | agent=apply-2-1-r2 | state=active | at=2026-01-01T10:20+08:00 | src=dispatch | route=p/m | reason=重派
`;

test('v4 行解析：状态、scope、route、reason 与 pending', () => {
  const parsed = parseRegistry(V4);
  assert.equal(parsed.format, 'v4');
  assert.equal(parsed.entries.length, 4);
  assert.deepEqual(parsed.active.map((entry) => entry.task), ['T1.2', 'T2.1@r2']);
  assert.deepEqual(parsed.stalled.map((entry) => entry.task), ['T1.3']);
  assert.deepEqual(parsed.pending.map((entry) => entry.task), ['T1.2']);
  assert.equal(parsed.entries[0].scope, 'a/b.ts,c/d.ts');
  assert.equal(parsed.entries[0].route, 'p/m');
  assert.equal(parsed.entries[0].reason, '核对通过');
  assert.equal(parsed.problems.length, 0);
});

test('无 v4 行 → legacy，且不推断 active', () => {
  const parsed = parseRegistry('# 台账\n\n| 任务 | 状态 |\n| --- | --- |\n| 1.1 | 已勾选 |\n');
  assert.equal(parsed.format, 'legacy');
  assert.equal(parsed.entries.length, 0);
  assert.equal(parsed.active.length, 0);
});

test('非法 state 与缺 state 记入 problems', () => {
  const parsed = parseRegistry('- T1.1 | scope=a | state=weird\n- T1.2 | scope=b | agent=x\n');
  assert.equal(parsed.entries.length, 0);
  assert.equal(parsed.format, 'legacy');
  assert.equal(parsed.problems.length, 2);
});

test('文件缺失与存在', () => {
  const dir = tempDir('spec-check-reg-');
  try {
    assert.equal(readRegistry(dir).exists, false);
    assert.equal(readRegistry(dir).format, 'missing');
    write(path.join(dir, 'progress.md'), V4);
    const registry = readRegistry(dir);
    assert.equal(registry.exists, true);
    assert.equal(registry.format, 'v4');
  } finally {
    rmrf(dir);
  }
});
