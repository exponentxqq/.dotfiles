#!/usr/bin/env node
// 派发参数单一来源：读路由快照，输出可原样复制的 provider/model 与提示首行。
// 只读、不写文件、不派发；作用是把「省略 provider/model = 静默继承父会话」堵在派发之前。
import { ArgsError, parseArgs } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { defaultMappingPath, loadMapping } from '../lib/mapping.mjs';
import { readSnapshot, snapshotPathFor } from '../lib/snapshot.mjs';

const MAX_LINES = 12;

const USAGE = `用法：dispatch.mjs [选项]

  --change <名称>      变更名（快照 = /tmp/spec-flow/<名称>/routing.md）
  --snapshot <路径>    直接指定快照文件（与 --change 二选一）
  --key <键>           路由键，默认 apply（读图任务 vision）
  --mapping <路径>     映射文件（默认仓库内 dsh/spec-workflow.yaml），用于核对快照是否过期
  --no-mapping         跳过快照与映射当前值的比对
  --help               显示本帮助

输出 ≤ ${MAX_LINES} 行；退出码 0 ready / 1 mismatch / 2 unchecked。详见 tools/spec-check/README.md。`;

const exitWith = (report, verdict, code) => {
  process.stdout.write(report.render(verdict));
  return code;
};

await main(async () => {
  const args = parseArgs(process.argv.slice(2), {
    flags: ['no-mapping'],
    values: ['change', 'snapshot', 'key', 'mapping'],
  });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }

  const change = args.get('change');
  const snapshotArg = args.get('snapshot');
  if (change !== undefined && snapshotArg !== undefined) {
    throw new ArgsError('--change 与 --snapshot 不能同时使用');
  }
  if (change === undefined && snapshotArg === undefined) {
    throw new ArgsError('必须给 --change <名称> 或 --snapshot <路径>');
  }
  const snapshotFile = snapshotArg ?? snapshotPathFor(change);
  const key = args.get('key', 'apply');

  const report = new Report({ maxLines: MAX_LINES });
  report.section('DISPATCH');

  const snapshot = readSnapshot(snapshotFile);
  const label = change ?? '(snapshot)';
  if (!snapshot.exists) {
    report.problem('SNAPSHOT', `missing path=${snapshotFile}（先由 preflight-apply --write-snapshot 生成，再派发）`);
    return exitWith(report, 'unchecked', 2);
  }
  if (snapshot.problems.length > 0) {
    for (const problem of snapshot.problems.slice(0, 2)) report.problem('SNAPSHOT', problem);
    return exitWith(report, 'unchecked', 2);
  }

  const value = snapshot.routes.get(key);
  const source = snapshot.meta.source ?? 'mapping';
  report.line(`change=${label} key=${key} snapshot=${snapshotFile} written=${snapshot.meta.written ?? '?'} stage=${snapshot.meta.stage ?? '?'} source=${source}`);
  if (value === undefined) {
    report.problem('KEY', `missing key=${key}（快照键：${[...snapshot.routes.keys()].join(',') || '无'}；先补快照或改键，不猜）`);
    return exitWith(report, 'mismatch', 1);
  }
  if (value === 'invalid') {
    report.problem('SNAPSHOT', `key=${key} route 非法（回读快照文件并重建）`);
    return exitWith(report, 'unchecked', 2);
  }

  if (value === 'inherit' || value === 'none') {
    report.line(`route=${value} src=snapshot`);
    report.line('args={}');
    report.line(value === 'inherit'
      ? 'rule=inherit：不传 provider/model（继承主会话）；子代理按快照 inherit 自证'
      : 'rule=none：该键无路由（如无 fallback）；不作为派发参数');
    return exitWith(report, 'ready', 0);
  }

  const slash = value.indexOf('/');
  const provider = value.slice(0, slash);
  const model = value.slice(slash + 1);
  report.line(`route=${value} src=snapshot`);

  // 快照 source=--model 表示由显式覆盖派生：映射值本就不同，不作过期判定。
  if (!args.has('no-mapping') && source === 'mapping') {
    const mapping = loadMapping(args.get('mapping', defaultMappingPath()));
    const current = key === 'apply_fallback'
      ? mapping.models.get('apply')?.fallback ?? null
      : mapping.models.get(key) ?? null;
    if (current !== null) {
      const mappingValue = `${current.provider}/${current.model}`;
      if (mappingValue !== value) {
        report.problem('STALE', `mapping=${mappingValue}（快照与映射不一致：重跑 preflight-apply --write-snapshot 或改回映射值，不按过期快照派发）`);
        return exitWith(report, 'mismatch', 1);
      }
    }
  }

  report.line(`args=${JSON.stringify({ provider, model })}`);
  report.line(`prompt=路由键=${key}｜快照=${snapshotFile}`);
  report.line('rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>');
  return exitWith(report, 'ready', 0);
});
