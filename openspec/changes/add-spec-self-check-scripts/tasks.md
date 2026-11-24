# Tasks

> 组间严格串行、组内可并行；`## N.` 即执行审核批次。`<change>` = `add-spec-self-check-scripts`。第 6 组为 Group A 检查点：用户确认前不执行第 7–8 组。所有验证句均可在 dsh 容器内第三方复跑。

## 1. 基线与公共契约

- [x] 1.1 固化基线：记录四技能 12 个触达 markdown 的字符数与行数、两份内联脚本字符数、`tasks.md`/`progress.md` 恢复样本大小、既有 4 个脏文件清单。验证：`test -s /tmp/spec-check-baseline.txt`；`grep -c '^FILE ' /tmp/spec-check-baseline.txt` = 12；`grep -c '^DIRTY ' /tmp/spec-check-baseline.txt` = 4。
- [x] 1.2 建 `tools/spec-check/package.json`（private、type=module、test 脚本）与 `README.md`（输出段名、`VERDICT`、退出码 0/1/2、`--authorized-stdin`、`--write-snapshot` 边界）。验证：`node -e 'JSON.parse(require("fs").readFileSync("tools/spec-check/package.json"))'` 退出 0；README 含 `VERDICT`、`ok-static`、`/tmp/spec-flow/<change>/routing.md` 三串。
- [x] 1.3 实现 `lib/args.mjs`、`lib/report.mjs`、`lib/proc.mjs` 及单测（段/`!`/`VERDICT`/退出码、超时与 ENOENT、参数解析）。验证：`node --test tools/spec-check/test/args.test.mjs tools/spec-check/test/report.test.mjs tools/spec-check/test/proc.test.mjs` 全绿。
- [x] 1.4 实现 `lib/git.mjs`、`lib/openspec.mjs`、`lib/skills.mjs` 及单测（临时 git 仓的 dirty/worktree、`openspec list --json --all` 解析、skills root 探测与缺失）。验证：对应 `node --test` 全绿；测试用临时目录，不写仓库。

## 2. 解析与路由自检

- [x] 2.1 实现 `lib/mapping.mjs`、`lib/whitelist.mjs` 定向解析器及守卫测试（块状 + 内联 `{}` + `fallback` + `vision` 单行；`allowedModels` 两种写法；未知形状大声失败）。验证：`node --test tools/spec-check/test/mapping.test.mjs tools/spec-check/test/whitelist.test.mjs` 全绿；守卫测试读取真实 `dsh/spec-workflow.yaml` 与 `dsh/profiles/web/cordis.patch.yml` 并解析出 7 个键。
- [x] 2.2 实现 `lib/routes.mjs`：映射/`--model` 覆盖/快照路由 ⊆ 授权面与 profile 白名单、`--image-key` 图片能力（profile 显式 `input` → 内置 pi-ai 数据）。验证：单测覆盖合法、越界、`inherit`、畸形授权、图片 yes/no/unknown；`node --test tools/spec-check/test/routes.test.mjs` 全绿。
- [x] 2.3 实现 `bin/route-check.mjs`（`--print-providers`、`--authorized-stdin`、`--no-authorized`、`--snapshot`、`--image-key`）及 CLI 测试。验证：真实仓 `node .../route-check.mjs` 退出 0 且 `VERDICT ok-static`；完整授权面经 stdin 注入得 `VERDICT ok`；`--model apply=zai/不存在` 退出 1；`--image-key vision` 含 `image=yes`；畸形 `--authorized-stdin` 退出 2。
- [x] 2.4 README 增加「混合路由授权」章节与可复制的 heredoc 示例。验证：示例中的 provider 清单与 `--authorized-stdin` 命令按文档可执行并产出 `AUTH checked`；`grep -c 'authorized-stdin' tools/spec-check/README.md` ≥2。

## 3. 工件解析与规划/编排自检

- [x] 3.1 实现 `lib/artifacts.mjs`：四件套、`tasks.md` 分组/勾选/当前组/续行提取、两材料、执行环境块、writer 行。验证：单测覆盖完整、缺件、tasks 空、分组续行、`parse=partial`、执行环境块隔离/直用/缺失；`node --test tools/spec-check/test/artifacts.test.mjs` 全绿。
- [x] 3.2 实现 `lib/registry.mjs`、`lib/snapshot.mjs`：v4 行解析、legacy 识别、routing 快照键值。验证：单测覆盖 v4 active/stalled/pending、无 v4 行、缺文件、快照缺键；`node --test tools/spec-check/test/registry.test.mjs tools/spec-check/test/snapshot.test.mjs` 全绿。
- [x] 3.3 实现 `bin/preflight-plan.mjs`、`bin/preflight-flow.mjs` 及 CLI 测试（ready、`openspec-uninitialized`、store 错误、`skills-missing`、`change-not-found`、CLI 缺失）。验证：单测全绿；在无 openspec 根的临时目录运行**不创建** `openspec/`；真实仓 `preflight-plan` 退出 0 且 `VERDICT ready`。
- [x] 3.4 README 增加两步入口的用法与 `VERDICT` 表。验证：README 中两条命令按文档执行成功；`--help` 退出 0。

## 4. 执行/终末自检与恢复摘要

- [x] 4.1 实现 `bin/preflight-apply.mjs`（四件套/当前组/材料/执行环境/快照/登记簿/writer；`--write-snapshot`）及 CLI 测试。验证：单测覆盖 `ready`、`change-missing`、`not-landed`、`tasks-empty`、快照越界 exit 2；真实 active 变更 `VERDICT ready` 且含 `GROUP` 行。
- [x] 4.2 实现 `bin/preflight-done.mjs`（`list --all` + archive glob、执行环境、每仓 worktree/分支/dirty、`--probe` 可选）。验证：单测覆盖 `archived`、`ready-archive`、`tasks-incomplete`、`change-ambiguous`；真实已归档变更 `VERDICT archived`。
- [x] 4.3 实现 `bin/recover.mjs`（SEGMENT、tasks/当前组、登记簿、快照、工件、worktree、git 事实）。验证：单测覆盖 plan/apply/done 三态、legacy 登记簿、缺快照；真实仓 `recover --change add-spec-self-check-scripts` 含 `SEGMENT=apply`。
- [x] 4.4 建 `/tmp` 集成 fixtures（14KB `tasks.md`、16KB `progress.md`）与 `test/integration`：独立 openspec 项目 + 假变更，按四技能新文本顺序跑六条命令。验证：`node --test tools/spec-check/test` 全绿；集成断言恢复报告 ≤35 行且含当前组任务行；只清理精确临时路径。

## 5. 四技能接入与文档

- [x] 5.1 `spec-plan`：SKILL §二改为 `preflight-plan` + `route-check` 混合授权；`refs/planning.md` 前置检查收敛；`refs/routing.md` 删内联脚本、改阶段首读/异常再读；`refs/failure-modes.md` 加脚本不可用/`unchecked`/`mismatch` 行。验证：`grep -c 'node -e' agent/skills/spec-plan/refs/routing.md` = 0；`grep -c 'preflight-plan'` ≥1；`python3` 断言该文件 ≤ 原字符数。
- [x] 5.2 `spec-workflow`：SKILL §二 → `preflight-flow`；§五恢复第 1 步 → `recover`；`refs/failure-modes.md` 加脚本不可用行。验证：`grep -c 'preflight-flow'` ≥1、`grep -c 'recover'` ≥1；`openspec status` 不再作为恢复唯一入口的表述存在。
- [x] 5.3 `spec-apply`：SKILL §二 → `preflight-apply` + `route-check`；`refs/routing.md` 删内联脚本、加快照写/校验；`refs/execution.md` 注记 team 工具面自检不由脚本覆盖；`refs/failure-modes.md` 加脚本不可用/legacy 行。验证：`grep -c 'node -e' agent/skills/spec-apply/refs/routing.md` = 0；`grep -c 'preflight-apply'` ≥1；`grep -c 'team_task_' refs/execution.md` ≥1。
- [x] 5.4 `spec-done`：SKILL §二 → `preflight-done`；§三用脚本事实。验证：`grep -c 'preflight-done'` ≥1；`grep -c 'tasks-incomplete'` ≥1。
- [x] 5.5 文档：`dsh/README.md` 加脚本文件表行、「自检脚本（分步）」节、混合授权与恢复摘要；`agent/skills/README.md` 加共享自检脚本说明。验证：`dsh/README.md` 含 `tools/spec-check`、`route-check`、`recover` 三串；`agent/skills/README.md` 含「共享自检脚本」。

## 6. Group A 集成验证与审阅检查点

- [x] 6.1 真实仓冒烟六命令（plan/flow/apply/route-check/apply --write-snapshot/recover），记录输出与退出码。验证：六条命令全部 exit 0（或预期 verdict）；`route-check --snapshot` 对写入快照 `VERDICT ok`。
- [x] 6.2 负例矩阵：无 openspec 根、无 skills root、畸形 `--authorized-stdin`、快照越界、legacy 登记簿、空 `tasks.md`。验证：每例 exit 码与 `VERDICT` 符合约定；无根用例后 `test ! -d <tmp>/openspec`。
- [x] 6.3 只读与门禁：`git status --porcelain` 与本轮预期改动比对、脚本运行前后关键文件 mtime 不变、`grep -c 'node -e'` 两份 routing.md = 0、`openspec validate --all --strict` 绿。验证：门禁逐项 `PASS`；4 个既有脏文件仍为基线。
- [x] 6.4 **检查点**：输出 Group A 实测、字符数/行数变化与 `git diff --stat`，等待用户确认后再进入第 7 组；未确认不执行 Group B。验证：用户明确回复「继续 B」或「只保留 A」。

## 7. Group B 热路径瘦身

- [x] 7.1 `spec-plan/refs/routing.md` 与 `spec-apply/refs/routing.md` 改「阶段首读 + 异常再读」，从 SKILL 的「派发前读」表移除；删两份内联脚本。验证：`grep -c '派发前读'` 在两 SKILL 中 = 0（或仅剩非 routing 资源行）；`grep -c 'node -e'` = 0；两份 routing.md 字符数较基线各降 ≥25%。
- [x] 7.2 压缩 `spec-plan/refs/planning.md` 前置检查展开与四 SKILL §二 散文，保留人工兜底与 verdict 表。验证：各文件字符数较基线下降且仍含脚本命令与 `VERDICT`；`grep -c '人工兜底'` ≥1/文件。
- [x] 7.3 `dsh/README.md` 补热路径策略与「阶段首读 + 异常再读」说明。验证：README 含该策略原文；`grep -c '每批读\\|派发前读 routing' dsh/README.md` = 0。

## 8. Group B 验证与收口

- [x] 8.1 token 结构门：恢复报告 ≤35 行且含当前组、六命令输出有界、派发路径工具调用数 ≤2、热路径字符数下降 ≥25%。验证：测量结果写入 `/tmp/spec-check-token.txt`；逐项 `PASS`。
- [x] 8.2 红线复核与全量收口：人工审阅 diff，确认显式路由/快照优先/三档回退/`ROUTE-ACK` 仍完整；重跑 `node --test`、六命令、`openspec validate --all --strict`、`git status` 基线。验证：全部绿；4 个既有脏文件零触碰；输出最终 diff 摘要，不提交、不归档。

## Workflow follow-up

- 用户审阅 Group A 与 Group B 的 diff 后，决定提交范围与信息。
- 用户确认后可经 `/spec-done` 或归档工作流归档并同步主规格。
- 脚本安装到其他机器时沿用 dotfiles 绝对路径；不新增 profile 依赖。
