#!/usr/bin/env node
// 收尾前置自检（spec-done §二）：归档状态、任务勾选、执行环境与各仓 git 事实。
// 默认离线；--probe 才 fetch 并报告合并状态（显式网络开关）。
import fs from 'node:fs';
import path from 'node:path';
import { ArgsError, parseArgs } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { whichSync } from '../lib/proc.mjs';
import { findChange, listChanges } from '../lib/openspec.mjs';
import { fetchOrigin, git, isRepo, remoteBranchesContaining, statusPorcelain, worktreeList } from '../lib/git.mjs';
import { readChange } from '../lib/artifacts.mjs';

const USAGE = `用法：preflight-done.mjs --change <变更名> [选项]

  --change <变更名>   必填；待归档/收尾的变更（可为已归档变更）
  --repo <目录>       运行 openspec 的目录（默认当前目录）
  --probe             显式联网：git fetch 后报告远端合并状态（默认不做网络访问）
  --help              显示本帮助

退出码 0 通过 / 1 确定问题 / 2 无法评估。详见 tools/spec-check/README.md。`;

const stateOf = (checked, total) => (total > 0 && checked === total ? 'complete' : total === 0 ? 'empty' : 'incomplete');

await main(async () => {
  const args = parseArgs(process.argv.slice(2), { flags: ['probe'], values: ['change', 'repo'] });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const change = args.get('change');
  if (!change) throw new ArgsError('必须提供 --change <变更名>');
  const repo = path.resolve(args.get('repo', process.cwd()));
  const report = new Report({ maxLines: 25 });
  report.section('DONE');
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
    report.problem('CHANGE', `ambiguous ${change}：命中 ${found.matches.map((entry) => entry.name).join(',')}（活动与归档同名，需人工确认）`);
    return finish('change-ambiguous', 1);
  }

  const root = list.root.path;
  const archived = found.matches[0].archived === true;
  const dirName = archived ? `archive/${found.matches[0].name}` : change;
  const info = readChange(root, dirName);
  const tasks = info.tasks;
  const total = tasks ? tasks.total : found.matches[0].totalTasks ?? 0;
  const checked = tasks ? tasks.checked : found.matches[0].completedTasks ?? 0;
  const state = stateOf(checked, total);

  report.kv('change', `${change} state=${archived ? 'archived' : 'active'}${archived ? ` archive=openspec/changes/${dirName}` : ''}`);
  report.kv('tasks', `${checked}/${total} state=${state}`);
  if (tasks && tasks.parse === 'partial') report.problem('TASKS', `parse-partial：${tasks.problems[0] ?? '分组/任务行不可靠'}`);
  report.line(`isolation=${info.isolation.mode}${info.isolation.repos.length > 0 ? ` repos=${info.isolation.repos.map((item) => item.name).join(',')}` : ''}`);

  if (!whichSync('git')) {
    report.problem('GIT', 'CLI 缺失：git 不在 PATH（无法评估 worktree/分支事实）');
    return finish('unchecked', 2);
  }
  if (!isRepo(root)) {
    report.problem('GIT', 'not-a-repo（归档提交与收尾需要 git 仓库）');
    return finish('blocked', 1);
  }

  const branch = `feature/${change}`;
  const worktrees = worktreeList(root);
  if (!worktrees.ok) {
    report.problem('GIT', 'worktree list 失败');
    return finish('unchecked', 2);
  }
  const target = info.isolation.repos.length > 0 ? info.isolation.repos[0].path : null;
  const matched = worktrees.entries.find((entry) => entry.branch === branch);
  const targetPath = target ?? matched?.path ?? null;
  if (targetPath && fs.existsSync(targetPath)) {
    const dirty = statusPorcelain(targetPath);
    report.line(`worktree=present path=${targetPath} branch=${branch} dirty=${dirty.ok ? dirty.files.length : '?'}`);
  } else {
    report.line(`worktree=none branch=${branch}${targetPath ? ` expected=${targetPath}` : ''}`);
  }

  const localBranch = git(root, ['show-ref', '--verify', '--quiet', `refs/heads/${branch}`]).ok;
  report.line(`branch=${branch} local=${localBranch ? 'yes' : 'no'}`);

  if (args.has('probe')) {
    const fetched = fetchOrigin(root);
    if (!fetched.ok) {
      report.problem('GIT', `fetch origin 失败（${String(fetched.stderr || fetched.code).trim().slice(0, 120)}）；合并状态未核实`);
      report.line('probe=failed');
    } else {
      const tip = git(root, ['rev-parse', branch]);
      if (!tip.ok) {
        report.line('probe=fetched merged=unknown（本地无该分支）');
      } else {
        const contains = remoteBranchesContaining(root, tip.stdout.trim());
        const mainRemote = contains.branches.find((name) => /^origin\/(main|master)$/.test(name));
        const merged = contains.branches.length > 0;
        report.line(`probe=fetched merged=${merged ? 'yes' : 'no'}${mainRemote ? ` (${mainRemote})` : ''} remoteBranches=${contains.branches.length}`);
      }
    }
  } else {
    report.line('probe=skipped（未联网；需要合并事实时加 --probe）');
  }

  if (archived) return finish('archived', 0);
  if (state === 'complete') return finish('ready-archive', 0);
  report.problem('TASKS', `incomplete ${checked}/${total}（未全勾；先经 spec-apply 完成执行）`);
  return finish('tasks-incomplete', 1);
});
