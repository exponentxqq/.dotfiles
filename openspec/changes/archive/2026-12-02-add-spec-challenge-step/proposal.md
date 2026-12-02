# Proposal

## Why

spec-* 规划流水线在方案定型（阶段 1.7 代码设计）后直接进入落档固化，全流程没有任何环节以「推翻既定整体方案」为显式目标：既有机制分别覆盖「未决」（grill-me 只问前沿未决项，不攻击已定）、「合并」（1.5 探索审视明文「不推翻已收敛共识」，且仅并行编排存在）、「局部反例」（1.7 设计契约的被否方案是决策内部论证，非整体攻击）、「实现一致性」（执行核对/验证门/auto 硬停是事后被动兜底）——方案级整体错误（走错路/漏更优解/边界情况使方案失效）只能等执行期才暴露，返工成本最高。

用户要求在 spec-* 流程中插入「质疑」环节（以最强反对者视角攻击既定方案）并评估增量价值。**评估结论：值得加（条件成立）**——价值依赖五项约束同时成立：独立 fresh 视角、证据门槛（攻击点必须带 file:line 或可复现命令）、严重度分级（翻案级/修正级/记录级）、覆盖核对（触达面逐项攻击）、翻案只上浮；弱化任一项则退化为多一轮盖章，增量价值转负。

## What Changes

- **插入阶段 1.72 方案质疑线**（1.7 回执核对通过后、1.75 界面演示前）：fresh 具名子代理以最强反对者视角攻击已定型方案（收敛结论 + 代码设计），核心提示词按用户给定思路逐字展开；产物 `challenge.md`（攻击点四字段：论点/证据 file:line/严重度/结论 + 覆盖核对 + 重评估 + 处置建议）落 `/tmp`，结论附录由主会话追加进 `code-design.md` 随第 5 材料入库（零落档断言改动）。
- **翻案处置**：翻案级结论上浮用户、并入落档分歧点提问（用户裁决回 1.5/1.7 或带已知缺陷落档），不自动重开收敛；修正级并入落档工件；记录级留痕。
-**降档**：沿 1.7 三档分降同构（L0 trivial 豁免派遣、主会话 inline 一行断言；L1 精简；L2 全深度；默认同 1.7 档位、只允许上调）。
- **新增 `challenge` 路由键**（`dsh/spec-workflow.yaml`，高/旗舰档：zcode-plan/glm-5.4 + 异家 fallback；两条路由均已在 profile 白名单，零 profile 改动）：`spec-plan` SKILL.md 入口骨架、新建 `refs/challenge.md`（模板全文与规程）、`refs/planning.md`/`refs/routing.md` 接线、`spec-workflow` SKILL.md 总览行同步。
- **同步硬编码键集与文档键表**：两个 spec-check 测试文件 3 行期望 7 键→8 键（bin/lib 脚本零改动，route-check 自动枚举 yaml 键）；`dsh/README.md` 与 `agent/skills/spec-apply/refs/routing.md` 键表/阶段描述同步（**用户已裁决 DQ2=c：本变更一并改，接受与在途变更 `harden-spec-dispatch-routing` 的同文件冲突**——执行期组收尾呈证混合 diff、由用户裁决提交方式，不静默吞并）。
- spec delta ×2（模式沿 `2026-11-23-add-ui-demo-gate` 先例，最小 delta：不增补「规划派发的路由显式化与压缩恢复」条，用户已裁决 DQ3=a）。

## Capabilities

### New Capabilities

（无——本变更不引入新 capability，质疑线归属既有 `spec-plan` 规划半程。）

### Modified Capabilities

- `spec-plan`: 新增 Requirement「阶段 1.72 方案质疑线」（独立派发与路由自证/翻案级上浮用户裁决/修正级并入落档/L0 豁免 inline 断言/未触发或降档留痕五场景）；MODIFIED「阶段级模型路由（规划键·恒适用）」——规划键列与对应关系加 `challenge`/质疑线。
- `spec-workflow`: MODIFIED「固定工作流入口」——规划半程在 1.7 后、1.75 前含阶段 1.72 方案质疑线，翻案级结论上浮用户裁决；MODIFIED「阶段级模型路由」——规划键消费分工加 `challenge`。

## Impact

- **触达面（全部 dotfiles 根仓，11 文件 + 2 spec delta + 变更工件）**：`agent/skills/spec-plan/SKILL.md`（7774→8128 码点，硬限 8192）、新建 `agent/skills/spec-plan/refs/challenge.md`（≤6000）、`refs/planning.md`（7666→7749）、`refs/routing.md`（3752→≤4002）、`agent/skills/spec-workflow/SKILL.md`（7211→7225）、`dsh/spec-workflow.yaml`（新增 challenge 键）、`dsh/commands/spec-plan.md`（description 一行）、`tools/spec-check/test/{mapping,cli.route-check}.test.mjs`（3 行期望）、`dsh/README.md`（+102，无码点约束）、`agent/skills/spec-apply/refs/routing.md`（4836→4846，硬限 8192）。
- **在途冲突（已授权）**：`dsh/README.md` 与 `agent/skills/spec-apply/refs/routing.md` 含在途变更未提交 diff；本变更触碰已获用户明示授权（落档分歧点 DQ2=c），其余 16 处脏改动仍不触碰。
- **零改动面**：profile 白名单（两条路由已在 allowedModels）、tools/spec-check bin/lib 脚本、spec-apply/spec-done 行为（T13 仅同步 refs 键表文字）、主规格 `openspec/specs/`（归档时同步）。
- 纯文档/技能类变更（触达面零应用代码），栈识别命中 `writing-skills`；阶段 1.75 界面演示未触发（C1 不成立）。
- 执行批次：6 组 17 任务（组间串行、组内无写冲突、单组 ≤6 ≤ parallelism 8），含 RED/GREEN 模板有效性 dry-run 与全量回归。
