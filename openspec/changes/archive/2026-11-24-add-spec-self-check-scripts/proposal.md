# Proposal

## Why

四个 spec-* skill 的「自检 / 前置检查 / 恢复事实采集」目前由模型逐项执行：跑 `openspec list`/`git status`/聚合层检查，调 `list_subagent_models` 后人工比对白名单，恢复时再读 `tasks.md`（样本 7.3–14.4KB）与 `progress.md`（最大 16.5KB），并手动拼写路由快照。这带来两个问题：

- **token 浪费**：同一批事实每次开工/压缩后重复采集；恢复期读取大文件；两份 `refs/routing.md` 各复制一份约 30 行内联脚本，升级要改两处。
- **确定性不足**：映射 ⊆ 白名单靠人工比对，易漏；恢复的三方对齐靠心算；快照手工拼写会出现 `ROUTE-MISSING` 与漂移。

实测表明路由自检工具本身不贵（单 provider 1–3 行，合计约几百 token），真正贵的是恢复期大文件读取与技能正文固定加载。因此本变更把**机械事实**交给只读脚本，把**决策与红线**留给 skill；token 收益集中在恢复摘要、当前组提取、路由资料退出热路径与删重复脚本，确定性收益集中在路由双比对与恢复事实。

## What Changes

- 新增 `tools/spec-check/`：六个按步骤分开的只读入口 `preflight-plan` / `preflight-flow` / `preflight-apply` / `preflight-done` / `route-check` / `recover`，共享 `lib/` 解析器与 `test/`；零 npm 依赖、默认无网络（`--probe` 例外）。
- **路由自检改为混合授权**：`list_subagent_models` 取会话授权面 → heredoc 传给 `route-check --authorized-stdin`，脚本同时核对「映射 ⊆ 会话授权」与「映射 ⊆ profile `allowedModels`」；授权面不可用时显式降级 `ok-static` 并留痕。
- **当前组提取**：`preflight-apply`/`recover` 输出当前最小编号未完成组的组标题与本组未勾选任务原文（12 行/200 字符上限，`parse=partial` 时回读文件），接续/压缩后不必先读 `tasks.md` 全文。
- **恢复摘要**：`recover` 输出 `SEGMENT`、tasks 勾选/当前组、登记簿 v4 active/stalled、路由快照、两材料落档副本、worktree 匹配与 git 事实；legacy 登记簿明示不臆测。
- **路由资料退出热路径**：`refs/routing.md` 改为「阶段首读 + 异常再读」；执行侧每次派发前只跑 `route-check --snapshot`（规划期无快照，只要求不重读），报错/改道/快照缺失才回读。
- **快照生成确定性化**：`preflight-apply`/`recover --write-snapshot` 由映射 + `--model` 派生并写入 `/tmp/spec-flow/<change>/routing.md`（仅显式开启、仅限该前缀、写后由 `route-check --snapshot` 校验）；其余情况脚本严格只读。
- 四技能文本接入脚本与 `VERDICT` 处置表；保留紧凑人工兜底；删两份内联脚本；压缩前置检查散文。
- 新增 capability `spec-self-check`，并以 delta 修改 `spec-plan` / `spec-apply` / `spec-done` / `spec-workflow` 的加载与自检行为。
- 交付分两组：Group A（脚本 + 接入 + 测试）完成后硬停审阅；Group B（热路径瘦身）可单独回退。

## Capabilities

### New Capabilities

- `spec-self-check`: 六个分步只读自检入口、报告/退出码契约、混合路由授权、恢复摘要与当前组提取、快照生成与只读边界、不可用降级、测试与零依赖。

### Modified Capabilities

- `spec-plan`: 规划开工自检脚本化；路由资料按需加载（阶段首读 + 异常再读）；派发前路由双比对。
- `spec-apply`: 执行入口自检与批量任务提取；恢复摘要；路由资料按需加载；快照生成/校验。
- `spec-done`: 收尾前置自检脚本化（归档态/执行环境/git/推送探测）。
- `spec-workflow`: 编排开工自检脚本化；恢复协议改用 `recover` 摘要；路由资料按需加载。

## Impact

- **新增代码**：`tools/spec-check/`（bin/lib/test，零依赖）；无 DSH 平台层改动、无新插件。
- **技能文本**：四个 SKILL.md 的 §二、`spec-plan/refs/planning.md`、两份 `refs/routing.md`、四份 `refs/failure-modes.md`、`spec-apply/refs/execution.md`、`spec-done/SKILL.md`。
- **文档**：`dsh/README.md`、`agent/skills/README.md`。
- **运行期状态**：仅新增可选的 `/tmp/spec-flow/<change>/routing.md` 写入路径（已有工件，易失、不入库）；不新增持久状态。
- **零改动**：`dsh/spec-workflow.yaml` 键值、profile 白名单、现有 4 个既有脏文件（`dsh/profiles/web/*` 3 个 + `opencode/opencode.jsonc`）。
- **兼容**：脚本缺失/依赖不可用时退回原人工检查；legacy 登记簿按 v3 规则经人工读取，不阻断在途变更。
