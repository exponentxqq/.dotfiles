#!/usr/bin/env node
// 派发参数单一来源：读路由快照，输出可原样复制的 provider/model 与提示首行。
// 只读、不写文件、不派发；作用是把「省略 provider/model = 静默继承父会话」堵在派发之前。
import { ArgsError, parseArgs } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { TIERS, defaultMappingPath, isPoolRoute, loadMapping, poolMemberSet } from '../lib/mapping.mjs';
import { isPoolSnapshot, readSnapshot, snapshotPathFor, snapshotPoolTiers, tierSnapshotKeys } from '../lib/snapshot.mjs';

const MAX_LINES = 12;

const USAGE = `用法：dispatch.mjs [选项]

  --change <名称>      变更名（快照 = /tmp/spec-flow/<名称>/routing.md）
  --snapshot <路径>    直接指定快照文件（与 --change 二选一）
  --key <键>           路由键，默认 apply（读图任务 vision）
  --tier <档>          apply 池档位（${TIERS.join('|')}；池形态快照必填，仅 --key apply）
  --mapping <路径>     映射文件（默认仓库内 dsh/spec-workflow.yaml），用于核对快照是否过期
  --no-mapping         跳过快照与映射当前值的比对
  --help               显示本帮助

输出 ≤ ${MAX_LINES} 行；退出码 0 ready / 1 mismatch / 2 unchecked。详见 tools/spec-check/README.md。`;

const exitWith = (report, verdict, code) => {
  process.stdout.write(report.render(verdict));
  return code;
};

const isDirectTierKey = (key) =>
  TIERS.some(
    (tier) => key === tierSnapshotKeys(tier) || key === tierSnapshotKeys(tier, { fallback: true }),
  );

await main(async () => {
  const args = parseArgs(process.argv.slice(2), {
    flags: ['no-mapping'],
    values: ['change', 'snapshot', 'key', 'mapping', 'tier'],
  });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }

  const tier = args.get('tier');
  if (tier !== undefined && !TIERS.includes(tier)) {
    throw new ArgsError(`--tier 只支持 ${TIERS.join('|')}：${tier}`);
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
  if (tier !== undefined && key !== 'apply') {
    throw new ArgsError('--tier 仅适用于 --key apply');
  }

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

  const poolForm = isPoolSnapshot(snapshot.routes);
  if (poolForm && isDirectTierKey(key)) {
    throw new ArgsError('池快照以 --key apply --tier <档> 取参，不要直接 --key apply_<档>');
  }
  if (poolForm) {
    if (key === 'apply' && tier === undefined) {
      const available = snapshotPoolTiers(snapshot.routes);
      throw new ArgsError(`池形态快照必须提供 --tier <light|standard|heavy>（可用档：${available.join('|') || '无'}）`);
    }
  } else if (tier !== undefined) {
    throw new ArgsError('非池形态快照不接受 --tier（单路由快照）');
  }

  const tierPath = poolForm && key === 'apply';
  const snapshotKey = tierPath ? tierSnapshotKeys(tier) : key;
  const value = snapshot.routes.get(snapshotKey);
  const source = snapshot.meta.source ?? 'mapping';
  const head = tierPath
    ? `change=${label} key=apply tier=${tier} snapshot=${snapshotFile} written=${snapshot.meta.written ?? '?'} stage=${snapshot.meta.stage ?? '?'} source=${source}`
    : `change=${label} key=${key} snapshot=${snapshotFile} written=${snapshot.meta.written ?? '?'} stage=${snapshot.meta.stage ?? '?'} source=${source}`;
  report.line(head);
  if (value === undefined) {
    report.problem('KEY', `missing key=${snapshotKey}（快照键：${[...snapshot.routes.keys()].join(',') || '无'}；先补快照或改键，不猜）`);
    return exitWith(report, 'mismatch', 1);
  }
  if (value === 'invalid') {
    report.problem('SNAPSHOT', `key=${snapshotKey} route 非法（回读快照文件并重建）`);
    return exitWith(report, 'unchecked', 2);
  }

  const routeKeyLabel = tierPath ? `apply/${tier}` : key;
  if (value === 'inherit' || value === 'none') {
    report.line(`route=${value} src=snapshot`);
    report.line('args={}');
    if (tierPath) report.line(`prompt=路由键=${routeKeyLabel}｜快照=${snapshotFile}`);
    report.line(value === 'inherit'
      ? 'rule=inherit：不传 provider/model（继承主会话）；子代理按快照 inherit 自证'
      : 'rule=none：该键无路由（如无 fallback）；不作为派发参数');
    return exitWith(report, 'ready', 0);
  }

  const slash = value.indexOf('/');
  const provider = value.slice(0, slash);
  const model = value.slice(slash + 1);
  report.line(`route=${value} src=snapshot`);

  // STALE 矩阵：池档按池成员判定；形态切换按快照/映射形态判定；
  // 扁平快照仅当 source=--model 且覆盖键含 apply（整池扁平）才跳过池形态过期判定。
  const needsMapping =
    tierPath || source === 'mapping' || ((key === 'apply' || key === 'apply_fallback') && !poolForm);
  if (!args.has('no-mapping') && needsMapping) {
    const mapping = loadMapping(args.get('mapping', defaultMappingPath()));
    const mappingApply = mapping.models.get('apply') ?? null;
    if (tierPath) {
      if (mappingApply !== null) {
        if (!isPoolRoute(mappingApply)) {
          report.problem('STALE', 'mapping=single-route（快照为池形态、映射已改单路由：重跑 preflight-apply --write-snapshot，不按过期快照派发）');
          return exitWith(report, 'mismatch', 1);
        }
        if (!poolMemberSet(mappingApply).has(value)) {
          report.problem('STALE', `mapping=pool route=${value} not-in-pool（重跑 preflight-apply --write-snapshot 或改回映射值，不按过期快照派发）`);
          return exitWith(report, 'mismatch', 1);
        }
      }
    } else if ((key === 'apply' || key === 'apply_fallback') && !poolForm && isPoolRoute(mappingApply)) {
      const skipped = source === '--model' && Array.isArray(snapshot.meta.overrides) && snapshot.meta.overrides.includes('apply');
      if (!skipped) {
        report.problem('STALE', 'mapping=pool（快照为单路由形态：重跑 preflight-apply --write-snapshot；--model apply= 扁平除外，不按过期快照派发）');
        return exitWith(report, 'mismatch', 1);
      }
    } else if (source === 'mapping') {
      const current = key === 'apply_fallback'
        ? mappingApply?.fallback ?? null
        : mapping.models.get(key) ?? null;
      if (current !== null) {
        const mappingValue = `${current.provider}/${current.model}`;
        if (mappingValue !== value) {
          report.problem('STALE', `mapping=${mappingValue}（快照与映射不一致：重跑 preflight-apply --write-snapshot 或改回映射值，不按过期快照派发）`);
          return exitWith(report, 'mismatch', 1);
        }
      }
    }
  }

  report.line(`args=${JSON.stringify({ provider, model })}`);
  report.line(`prompt=路由键=${routeKeyLabel}｜快照=${snapshotFile}`);
  const rule = tierPath
    ? 'rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>；池成员判定见快照自证契约'
    : 'rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>';
  report.line(rule);
  return exitWith(report, 'ready', 0);
});
