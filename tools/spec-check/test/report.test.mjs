import test from 'node:test';
import assert from 'node:assert/strict';
import { Report } from '../lib/report.mjs';

test('段名、key=value、! 问题行与末行 VERDICT', () => {
  const report = new Report({ maxLines: 25 });
  report.section('PLAN');
  report.kv('openspec', 'ok');
  report.line('capability=grill-me ok');
  report.problem('CAP', 'grill-me missing');
  const text = report.render('ready');
  assert.equal(text, '== PLAN ==\nopenspec=ok\ncapability=grill-me ok\n!CAP grill-me missing\nVERDICT ready\n');
  assert.equal(report.problemCount, 1);
});

test('超过行数上限时折叠低优先行并标注 !BOUND', () => {
  const report = new Report({ maxLines: 5 });
  for (let i = 0; i < 10; i += 1) report.line(`line${i}`);
  const lines = report.render('ok').trimEnd().split('\n');
  assert.equal(lines.length, 5);
  assert.equal(lines[3], '!BOUND dropped=6');
  assert.equal(lines[4], 'VERDICT ok');
});

test('remaining 预留行数（含 VERDICT）', () => {
  const report = new Report({ maxLines: 10 });
  report.section('X');
  assert.equal(report.remaining(), 8);
  assert.equal(report.remaining(2), 6);
  assert.equal(report.remaining(99), 0);
});
