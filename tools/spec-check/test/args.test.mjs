import test from 'node:test';
import assert from 'node:assert/strict';
import { ArgsError, parseArgs, parseModelOverride } from '../lib/args.mjs';

test('解析 flag、value、重复 value 与 --key=value', () => {
  const args = parseArgs(['--change', 'demo', '--model', 'apply=zai/a', '--model=verify=zai/b', '--write-snapshot', '--snapshot=/tmp/x/routing.md'], {
    flags: ['write-snapshot'],
    values: ['change', 'model', 'snapshot'],
  });
  assert.equal(args.get('change'), 'demo');
  assert.deepEqual(args.all('model'), ['apply=zai/a', 'verify=zai/b']);
  assert.equal(args.get('snapshot'), '/tmp/x/routing.md');
  assert.equal(args.has('write-snapshot'), true);
  assert.equal(args.has('help'), false);
});

test('未知选项、缺值、意外位置参数一律报 ArgsError', () => {
  assert.throws(() => parseArgs(['--nope'], { flags: [], values: [] }), ArgsError);
  assert.throws(() => parseArgs(['--change'], { values: ['change'] }), /缺少值/);
  assert.throws(() => parseArgs(['positional'], { values: [] }), /位置参数/);
  assert.throws(() => parseArgs(['--change=a'], { flags: ['change'] }), /不接受值/);
});

test('-h 与 --help 等价，-- 之后视为位置参数', () => {
  const args = parseArgs(['-h'], { values: [] });
  assert.equal(args.has('help'), true);
  const positional = parseArgs(['--', '--change', 'x'], { allowPositionals: true, values: [] });
  assert.deepEqual(positional.positionals, ['--change', 'x']);
});

test('parseModelOverride 拆分键与路由', () => {
  assert.deepEqual(parseModelOverride('apply=opencode-go/deepseek-v4.1-flash'), {
    key: 'apply',
    provider: 'opencode-go',
    model: 'deepseek-v4.1-flash',
  });
  assert.throws(() => parseModelOverride('apply'), ArgsError);
  assert.throws(() => parseModelOverride('=zai/x'), ArgsError);
  assert.throws(() => parseModelOverride('apply=zai'), ArgsError);
});
