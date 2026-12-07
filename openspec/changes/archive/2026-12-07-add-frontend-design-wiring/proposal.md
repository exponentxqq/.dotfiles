# Proposal

## Why

ui-demo 生成演示页时默认套用 html-recipe 骨架的固定 token，容易产出模板化视觉；已安装的 frontend-design skill 提供两遍法设计计划与反 tell 清单，但两者互不感知。本变更在 ui-demo 中接线 frontend-design：写页前先计划、L3 每方向独立、冲突时演示契约优先，并把细则外移 refs，保持零外链与自检契约不变。

## What Changes

- `agent/skills/ui-demo/SKILL.md`：核心原则追加第 5 条「视觉先有计划再落页」（先加载 skill `frontend-design`，按其两遍法产出 token 设计计划并对照反 tell 清单自查）；「按需读取」改为先设计计划（design-wiring）后骨架（html-recipe）的消费顺序。
- `agent/skills/ui-demo/refs/design-wiring.md`（新建）：设计规范接线细则五节——触发时机与优先级、两遍法（先计划、后对照、再落页）、分级互动（L1/L2 一份、L3 每方向独立）、裁决规则（美学 vs 演示契约）、降级与留痕。
- `agent/skills/ui-demo/refs/html-recipe.md`：施工顺序六步→七步（第 2 步插入设计计划）；骨架 `:root` 加占位注记；L3 标题补「每方向独立设计计划」；删除与 SKILL.md 路径矩阵重复的 §7 以回预算线。
- `agent/skills/README.md`：登记 frontend-design 来源（anthropics/skills、commit c82f95bc、Apache 2.0）。
- spec delta：`ui-demo` 能力新增「设计规范接线」requirement，修改「ui-demo 入口与资源预算」requirement（refs 清单 +design-wiring.md）。

不改：frontend-design 本身（外部 skill，`skctl update` 覆盖手改）、触发判定与分级（C1/C2/C3、L1/L2/L3）、spec-plan / spec-workflow（以 ui-demo 为唯一权威源自动跟随）。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `ui-demo`: 新增「设计规范接线」requirement（写页前先加载 frontend-design 产出设计计划、L3 每方向独立、演示契约优先、不可用降级留痕）；修改「ui-demo 入口与资源预算」requirement（设计接线细则外移 `refs/design-wiring.md` 按需读取）。

## Impact

- 触达面全部为 dotfiles 根仓 markdown 文件（5 个）：`agent/skills/ui-demo/SKILL.md`、`agent/skills/ui-demo/refs/html-recipe.md`、`agent/skills/ui-demo/refs/design-wiring.md`（新建）、`agent/skills/README.md`、`openspec/changes/add-frontend-design-wiring/`（落档工件）。
- 无应用代码、无 API、无依赖变更；字符预算受控（SKILL.md ≤6 000、各 refs ≤7 000，硬线 8 192）。
- 软接线残余风险与 ui-demo 既有体系一致（不宣称必然触发）；frontend-design 升级漂移由「只引概念名不复述原文」+ D3 降级路径承接。
