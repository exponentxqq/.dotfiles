#!/usr/bin/env node
// 编排开工自检（spec-workflow §二）：OpenSpec 根、可选变更存在性、git 事实、能力自检。
// 恢复摘要由 recover 承担；路由自检由 route-check 承担。
import path from 'node:path';
import { parseArgs } from '../lib/args.mjs';
import { Report, main } from '../lib/report.mjs';
import { whichSync } from '../lib/proc.mjs';
import { findChange, listChanges } from '../lib/openspec.mjs';
import { isRepo, statusPorcelain } from '../lib/git.mjs';
import { findSkillsRoots, hasSkill } from '../lib/skills.mjs';

const USAGE = `用法：preflight-flow.mjs [选项]

  --change <变更名>   校验该变更已在 OpenSpec 清单（可选；continue 场景传入）
  --repo <目录>       运行 openspec/git 的目录（默认当前目录）
  --help              显示本帮助

只读入口；退出码 0 通过 / 1 确定问题 / 2 无法评估。详见 tools/spec-check/README.md。`;

await main(async () => {
  const args = parseArgs(process.argv.slice(2), { values: ['change', 'repo'] });
  if (args.has('help')) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const repo = path.resolve(args.get('repo', process.cwd()));
  const report = new Report({ maxLines: 25 });
  report.section('FLOW');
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
    report.kv('openspec', 'uninitialized');
    report.problem('OPENSPEC', 'root=null（未接入；绝不副作用创建 openspec/，问 init / store / 放弃）');
    return finish('openspec-uninitialized', 1);
  }
  if (list.status !== 'ok') {
    report.problem('OPENSPEC', `list 失败：${String(list.message ?? 'unknown').slice(0, 200)}`);
    return finish('unchecked', 2);
  }
  report.kv('openspec', `ok root=${list.root.path}`);

  const changeName = args.get('change');
  if (changeName) {
    const found = findChange(list.changes, changeName);
    if (found.matches.length === 0) {
      report.problem('CHANGE', `not-found ${changeName}（openspec list --json --all 无同名或归档匹配）`);
      return finish('change-not-found', 1);
    }
    const entry = found.active ?? found.archived[0];
    report.kv('change', `${changeName} state=${found.active ? 'active' : 'archived'} status=${entry.status} tasks=${entry.completedTasks ?? 0}/${entry.totalTasks ?? 0}`);
  } else {
    report.kv('change', 'none');
  }

  if (!whichSync('git')) {
    report.problem('GIT', 'CLI 缺失：git 不在 PATH（无法评估工作目录事实）');
    return finish('unchecked', 2);
  }
  if (!isRepo(repo)) {
    report.problem('GIT', 'not-a-repo（落档与批次提交需要 git 仓库，先 git init 或换目录）');
    return finish('blocked', 1);
  }
  const status = statusPorcelain(repo);
  report.kv('git', status.ok ? `repo dirty=${status.files.length}` : 'repo status-error');

  const roots = findSkillsRoots();
  if (roots.length === 0) {
    report.problem('SKILLS', 'root-missing（未找到 skills 聚合层；检查 ~/.agents/skills 或 DSH_SKILLS_ROOT）');
    return finish('unchecked', 2);
  }
  const skillsRoot = roots[0];
  report.kv('skills', skillsRoot);
  const required = ['spec-plan', 'spec-apply', 'spec-done', 'openspec-verify-change', 'openspec-archive-change'];
  let blockingMissing = 0;
  for (const name of required) {
    const ok = hasSkill(skillsRoot, name);
    report.line(`capability=${name} ${ok ? 'ok' : 'missing'}`);
    if (ok) continue;
    blockingMissing += 1;
    report.problem('CAP', `${name} missing（必须级：先核对聚合层与 /commands-reload，重启兜底）`);
  }
  if (blockingMissing > 0) return finish('skills-missing', 1);
  return finish('ready', 0);
});
