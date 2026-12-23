#!/usr/bin/env node
// 执行入口自检（spec-apply §二）：四件套/两材料、就绪窗口（WINDOW/TASK/DEFER，legacy 回退 GROUP/TASK）、
// 执行环境、快照、登记簿（/tmp/spec-flow/<change>/progress.md）、writer 记录。
// 默认只读；仅 --write-snapshot 时写 /tmp/spec-flow/<change>/routing.md。
import path from 'node:path';
import { ArgsError, parseArgs, parseModelOverride } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { findChange, listChanges } from '../lib/openspec.mjs';
import { findSkillsRoots } from '../lib/skills.mjs';
import { computeWindow, readChange, windowLines } from '../lib/artifacts.mjs';
import { readRegistry } from '../lib/registry.mjs';
import { deriveSnapshotRoutes, describeApplyRoutes, readSnapshot, snapshotPathFor, writeSnapshot } from '../lib/snapshot.mjs';
import { loadMapping } from '../lib/mapping.mjs';
import { loadWhitelist, whitelistRoutes } from '../lib/whitelist.mjs';

const USAGE = `用法：preflight-apply.mjs --change <变更名> [选项]

  --change <变更名>      必填；待执行的已落档变更
  --repo <目录>          运行 openspec 的目录（默认当前目录）
  --write-snapshot       生成/刷新 /tmp/spec-flow/<change>/routing.md（默认只读）
  --snapshot <路径>      指定快照路径（只读时有则核对，写入时作为目标）
  --model <键>=<provider>/<模型>  派生快照时的主路由覆盖（可重复，仅 apply/vision/verify 有意义；apply 为池形态时整池扁平为单路由（写扁平快照）；vision/verify 覆盖主路由）
  --help                 显示本帮助

并行度取快照 meta.parallelism（缺/非法按 3），--write-snapshot 时取映射 parallelism；
输出就绪窗口行（WINDOW/TASK/DEFER；legacy 回退 GROUP/TASK），登记簿读 /tmp/spec-flow/<change>/progress.md。

退出码 0 通过 / 1 确定问题 / 2 无法评估。详见 tools/spec-check/README.md。`;

const missingArtifacts = (artifacts) =>
  Object.entries(artifacts)
    .filter(([, ok]) => !ok)
    .map(([name]) => name)
    .join(',');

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
  const report = new Report({ maxLines: 25 });
  report.section('APPLY');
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
    report.problem('OPENSPEC', 'root=null（未接入；绝不副作用创建 openspec/）');
    return finish('openspec-uninitialized', 1);
  }
  if (list.status !== 'ok') {
    report.problem('OPENSPEC', `list 失败：${String(list.message ?? 'unknown').slice(0, 200)}`);
    return finish('unchecked', 2);
  }

  const found = findChange(list.changes, change);
  if (found.matches.length === 0) {
    report.problem('CHANGE', `not-found ${change}（openspec list --json --all 无匹配）`);
    return finish('change-missing', 1);
  }
  if (!found.active) {
    report.problem('CHANGE', `archived ${change}（已归档；改走 spec-done）`);
    return finish('change-archived', 1);
  }

  const root = list.root.path;
  const skillsRoots = findSkillsRoots();
  const skillsRoot = skillsRoots[0] ?? null;
  const info = readChange(root, change, { skillsRoot });
  if (!info.exists) {
    report.problem('CHANGE', `dir-missing openspec/changes/${change}`);
    return finish('not-landed', 1);
  }
  if (info.artifactCount < 4) {
    report.problem('ARTIFACT', `missing ${missingArtifacts(info.artifacts)}（四件套不全 = 未落档，回规划）`);
    return finish('not-landed', 1);
  }
  if (!info.tasks) {
    report.problem('TASKS', 'missing（tasks.md 为空 = 未落档，回规划）');
    return finish('not-landed', 1);
  }
  if (info.tasks.empty) {
    report.problem('TASKS', 'empty（tasks.md 无 - [ ] N.M 任务行）');
    return finish('tasks-empty', 1);
  }
  const partial = info.tasks.parse === 'partial';
  if (partial) {
    report.problem('TASKS', `parse-partial：${info.tasks.problems[0] ?? '分组/任务行不可靠'}（必须回读 tasks.md）`);
  }

  report.kv('change', `${change} state=active`);
  report.kv('artifacts', `${info.artifactCount}/4 materials=${info.materialCount}/2 demos=${info.demos ? 'yes' : 'no'}`);
  if (info.materialCount < 2) {
    const missingMaterials = [
      info.materials.codeDesign ? null : 'code-design.md',
      info.materials.matrix ? null : 'diff-matrix.md 或 decisions.md',
    ].filter(Boolean);
    report.problem('MATERIAL', `missing=${missingMaterials.join('、')}（按恢复协议补复制后再派发）`);
  }
  report.kv('tasks', `${info.tasks.total} checked=${info.tasks.checked} unchecked=${info.tasks.unchecked}`);

  // 就绪窗口事实提前就绪：登记簿读 /tmp/spec-flow/<change>/（A1；--snapshot 取其所在目录），
  // 并行度取快照 meta.parallelism（整数 1..64，缺/非法按 3）；--write-snapshot 时取映射 parallelism。
  const target = args.get('snapshot', snapshotPathFor(change));
  const registry = readRegistry(path.dirname(target));
  const writeSnapshotMode = args.has('write-snapshot');
  let mapping = null;
  let snapshot = null;
  let parallelism = 3;
  if (writeSnapshotMode) {
    mapping = loadMapping();
    parallelism = mapping.parallelism;
  } else {
    snapshot = readSnapshot(target);
    const rawParallelism = snapshot.meta?.parallelism;
    const parsedParallelism =
      typeof rawParallelism === 'string' && /^\d+$/.test(rawParallelism) ? Number(rawParallelism) : NaN;
    if (Number.isInteger(parsedParallelism) && parsedParallelism >= 1 && parsedParallelism <= 64) parallelism = parsedParallelism;
  }

  // 就绪窗口行（legacy 复用 GROUP/TASK）；动态预算：WINDOW + DEFER 行占位，maxTasks = budget - 3，保证总行数 ≤ 25
  const window = computeWindow(info.tasks, registry, { parallelism });
  const budget = report.remaining(5);
  const maxTasks = Math.min(12, Math.max(0, budget - 3));
  for (const line of windowLines(info.tasks, registry, { parallelism, maxTasks })) report.line(line);
  if (window.scopeUnknown.length > 0) {
    report.problem('SCOPE', `missing ${window.scopeUnknown.join(',')}（回读 tasks.md 补范围或人工调度，不猜）`);
  }

  if (!skillsRoot) {
    report.problem('SKILLS', 'root-missing（无法核对 writer skill；检查 ~/.agents/skills 或 DSH_SKILLS_ROOT）');
    return finish('unchecked', 2);
  }
  report.line(`writer=${info.writer ? `${info.writer.name} source=${info.writer.source}` : 'unknown'}`);
  if (!info.writer) {
    report.problem('WRITER', 'record-missing（从 design.md 决策记录重识别一次并更新落档记录，不静默跳过）');
  }
  report.line(`skills=${skillsRoot}`);

  const isolation = info.isolation;
  report.line(`isolation=${isolation.mode}${isolation.repos.length > 0 ? ` repos=${isolation.repos.map((item) => item.name).join(',')}` : ''}`);
  if (isolation.mode === 'unknown') {
    report.problem('ENV', 'execution-environment-block-missing（按非隔离处理并如实告知，不假设曾隔离）');
  }

  if (!registry.exists) {
    report.line('registry=missing');
  } else if (registry.format === 'legacy') {
    report.line('registry=legacy（按 v3 人工读取，不推断 active/stalled）');
  } else {
    report.line(`registry=v4 active=${registry.active.length} stalled=${registry.stalled.length} pending=${registry.pending.length}`);
  }
  if (registry.problems.length > 0) {
    report.problem('REGISTRY', registry.problems[0]);
    return finish('unchecked', 2);
  }

  const routeBad = [];
  if (writeSnapshotMode) {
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
    const allowed = whitelistRoutes(loadWhitelist());
    for (const [key, value] of Object.entries(routes)) {
      if (value === 'none' || value === 'inherit') continue;
      if (!allowed.has(value)) routeBad.push(`${key}=${value}`);
    }
    report.line(`snapshot=written path=${written.path} history=${written.history.length}`);
  } else {
    if (!snapshot.exists) {
      report.line(`snapshot=missing path=${target}`);
      report.problem('SNAPSHOT', 'missing（派发前先 --write-snapshot 生成；重建完成前不派发）');
    } else if (snapshot.problems.length > 0) {
      report.problem('SNAPSHOT', snapshot.problems[0]);
      return finish('unchecked', 2);
    } else {
      report.line(`snapshot=present stage=${snapshot.meta.stage ?? '?'} apply=${describeApplyRoutes(snapshot.routes)} verify=${snapshot.routes.get('verify') ?? '?'}`);
    }
  }

  for (const value of routeBad.slice(0, 3)) {
    report.problem('ROUTE', `snapshot ${value} static=missing-in-allowedModels（改映射或白名单后重写）`);
  }

  if (routeBad.length > 0) return finish('mismatch', 1);
  if (partial) return finish('unchecked', 2);
  return finish('ready', 0);
});
