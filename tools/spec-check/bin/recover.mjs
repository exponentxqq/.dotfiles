#!/usr/bin/env node
// 恢复摘要（spec-workflow §五恢复协议第 1 步）：判段 + tasks/当前组 + 登记簿 + 快照 +
// 工件 + worktree + git 事实。默认只读；--write-snapshot 仅在 SEGMENT=apply 时写快照。
import path from 'node:path';
import { ArgsError, parseArgs, parseModelOverride } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { whichSync } from '../lib/proc.mjs';
import { findChange, listChanges } from '../lib/openspec.mjs';
import { isRepo, logOneline, statusPorcelain, worktreeList } from '../lib/git.mjs';
import { currentGroupLines, readChange } from '../lib/artifacts.mjs';
import { readRegistry } from '../lib/registry.mjs';
import { deriveSnapshotRoutes, describeApplyRoutes, readSnapshot, snapshotPathFor, writeSnapshot } from '../lib/snapshot.mjs';
import { loadMapping } from '../lib/mapping.mjs';

const USAGE = `用法：recover.mjs --change <变更名> [选项]

  --change <变更名>   必填
  --repo <目录>       运行 openspec/git 的目录（默认当前目录）
  --write-snapshot    仅 SEGMENT=apply 时生成/刷新 /tmp/spec-flow/<change>/routing.md
  --snapshot <路径>   指定快照路径（只读时有则核对，写入时作为目标）
  --model <键>=<provider>/<模型>  派生快照时的主路由覆盖（可重复；apply 为池形态时整池扁平为单路由（写扁平快照）；vision/verify 覆盖主路由）
  --help              显示本帮助

退出码 0 通过（VERDICT=plan|apply|done）/ 1 确定问题 / 2 无法评估。
详见 tools/spec-check/README.md。`;

await main(async () => {
  const args = parseArgs(process.argv.slice(2), {
    flags: ['write-snapshot'],
    values: ['change', 'repo', 'snapshot', 'model'],
  });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const change = args.get('change');
  if (!change) throw new ArgsError('必须提供 --change <变更名>');
  const repo = path.resolve(args.get('repo', process.cwd()));
  const report = new Report({ maxLines: 35 });
  report.section('RECOVER');
  const finish = (verdict, code) => {
    process.stdout.write(report.render(verdict));
    return code;
  };

  const list = listChanges(repo, { all: true });
  if (list.status === 'cli-missing') {
    report.problem('OPENSPEC', 'CLI 缺失：openspec 不在 PATH（无法评估）');
    return finish('unchecked', 2);
  }
  if (list.status === 'store') {
    report.problem('OPENSPEC', `store 声明无法解析：${String(list.message ?? '').slice(0, 200)}`);
    return finish('store-unresolved', 1);
  }
  if (list.status === 'uninitialized') {
    report.problem('OPENSPEC', 'root=null（未接入）');
    return finish('openspec-uninitialized', 1);
  }
  if (list.status !== 'ok') {
    report.problem('OPENSPEC', `list 失败：${String(list.message ?? 'unknown').slice(0, 200)}`);
    return finish('unchecked', 2);
  }

  const found = findChange(list.changes, change);
  if (found.matches.length === 0) {
    report.problem('CHANGE', `not-found ${change}（活动与归档清单都无匹配）`);
    return finish('change-missing', 1);
  }
  if (found.matches.length > 1) {
    report.problem('CHANGE', `ambiguous ${change}：命中 ${found.matches.map((entry) => entry.name).join(',')}`);
    return finish('change-ambiguous', 1);
  }

  const root = list.root.path;
  const entry = found.matches[0];
  const archived = entry.archived === true;
  const dirName = archived ? `archive/${entry.name}` : change;
  const info = readChange(root, dirName);
  const tasks = info.tasks;
  const total = tasks ? tasks.total : entry.totalTasks ?? 0;
  const checked = tasks ? tasks.checked : entry.completedTasks ?? 0;

  let segment;
  if (archived) segment = 'done';
  else if (!info.exists || !tasks || tasks.empty) segment = 'plan';
  else if (tasks.unchecked === 0) segment = 'done';
  else segment = 'apply';

  report.kv('SEGMENT', segment);
  report.kv('change', `${change} state=${archived ? 'archived' : 'active'} tasks=${checked}/${total}${archived ? ` archive=openspec/changes/${dirName}` : ''}`);
  report.kv('artifacts', `${info.artifactCount}/4 materials=${info.materialCount}/2 demos=${info.demos ? 'yes' : 'no'}`);
  const partial = Boolean(tasks && tasks.parse === 'partial');
  if (partial) report.problem('TASKS', `parse-partial：${tasks.problems[0] ?? '分组/任务行不可靠'}（必须回读 tasks.md）`);

  const skillsNote = info.writer ? `writer=${info.writer.name}` : 'writer=unknown';
  report.line(skillsNote);
  report.line(`isolation=${info.isolation.mode}${info.isolation.repos.length > 0 ? ` repos=${info.isolation.repos.map((item) => item.name).join(',')}` : ''}`);

  const target = args.get('snapshot', snapshotPathFor(change));
  if (args.has('write-snapshot')) {
    if (segment !== 'apply') {
      report.problem('SNAPSHOT', `write 不适用于 SEGMENT=${segment}（仅执行段写快照）`);
      return finish('unchecked', 2);
    }
    const mapping = loadMapping();
    const overrides = new Map();
    for (const raw of args.all('model')) {
      const parsed = parseModelOverride(raw);
      if (!mapping.models.has(parsed.key)) throw new ArgsError(`--model 的键 ${parsed.key} 不在映射文件里`);
      overrides.set(parsed.key, { provider: parsed.provider, model: parsed.model });
    }
    const routes = deriveSnapshotRoutes(mapping, overrides);
    const written = writeSnapshot(target, {
      change,
      stage: 'apply',
      routes,
      engine: mapping.engine,
      parallelism: mapping.parallelism,
      source: overrides.size > 0 ? '--model' : 'mapping',
      overrides,
    });
    report.line(`snapshot=written path=${written.path} history=${written.history.length}`);
  } else {
    const snapshot = readSnapshot(target);
    if (!snapshot.exists) {
      report.line(`snapshot=missing path=${target}`);
    } else if (snapshot.problems.length > 0) {
      report.problem('SNAPSHOT', snapshot.problems[0]);
      return finish('unchecked', 2);
    } else {
      report.line(`snapshot=present stage=${snapshot.meta.stage ?? '?'} apply=${describeApplyRoutes(snapshot.routes)} verify=${snapshot.routes.get('verify') ?? '?'}`);
    }
  }

  if (!info.exists) {
    report.line('registry=missing');
  } else {
    const registry = readRegistry(info.dir);
    if (!registry.exists) report.line('registry=missing');
    else if (registry.format === 'legacy') report.line('registry=legacy（按 v3 人工读取，不推断 active）');
    else report.line(`registry=v4 active=${registry.active.length} stalled=${registry.stalled.length} pending=${registry.pending.length}`);
    if (registry.problems.length > 0) {
      report.problem('REGISTRY', registry.problems[0]);
      return finish('unchecked', 2);
    }
  }

  if (!whichSync('git')) {
    report.problem('GIT', 'CLI 缺失：git 不在 PATH（无法评估三方对齐）');
    return finish('unchecked', 2);
  }
  if (!isRepo(root)) {
    report.line('git=not-a-repo');
  } else {
    const dirty = statusPorcelain(root);
    const log = logOneline(root, 1);
    const branch = `feature/${change}`;
    const worktrees = worktreeList(root);
    const matched = worktrees.ok ? worktrees.entries.find((item) => item.branch === branch) : null;
    report.line(`git=dirty=${dirty.ok ? dirty.files.length : '?'} log=${log.lines[0] ?? 'none'}`);
    report.line(`worktree=${matched ? matched.path : 'none'} branch=${branch}`);
  }

  if (segment === 'apply') {
    const budget = report.remaining(2);
    const maxTasks = Math.min(12, Math.max(0, budget - 2));
    for (const line of currentGroupLines(tasks, { maxTasks })) report.line(line);
    const group = tasks.currentGroup;
    report.line(`NEXT=执行：再加载 spec-apply，从组 ${group ? group.n : '?'} 继续（不重跑已完成任务）`);
  } else if (segment === 'plan') {
    report.line('NEXT=回规划：再加载 spec-plan（变更未落档）');
  } else {
    report.line(`NEXT=收尾：再加载 spec-done（${archived ? '已归档' : '任务全勾'}）`);
  }

  if (partial) return finish('unchecked', 2);
  return finish(segment, 0);
});
