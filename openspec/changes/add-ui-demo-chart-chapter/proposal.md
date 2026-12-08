# Proposal

## Why

ui-demo 的演示页一旦出现图表，目前没有任何图表设计规范可依：模型只能凭常识选型与配色，容易产出饼图超 5 类、双 Y 轴、彩虹色板、轴无单位这类返工点；而既有「零外部请求 + ≤50 行内联 JS」契约又让图表只能手绘，交互与观感都受限。本变更给 ui-demo 增加一个独立的图表设计章节（`refs/chart-design.md`），并把「图表页可引 ECharts CDN」作为条件化例外，使图表类演示有据可依、一次过审。

## What Changes

- `agent/skills/ui-demo/refs/chart-design.md`（新建）：7 节——触发与选型、编码与刻度、色板与可访问性、实现（统一 ECharts CDN）、状态与响应式、图表计划与自检、反模式清单；含可抄 HTML 片段与自检命令卡。
- `agent/skills/ui-demo/SKILL.md`：description 补图表场景词（图表、数据可视化、仪表盘）；「按需读取」增加「含图表时再读 chart-design」；HTML 契约第 1 条（零外部请求）与第 5 条（≤50 行 JS）追加图表页例外；自检降级表压缩为一段散文（预算腾挪 −98 码点）。
- `agent/skills/ui-demo/refs/html-recipe.md`：§5 零外链清单插入一条「图表页例外」判据（只加一行，不塞模板）。
- spec delta：`ui-demo` 能力新增「图表设计接线」requirement；修改「界面演示产物规范」（零外部请求条件化 + 外链禁令 scenario 改写）；修改「ui-demo 入口与资源预算」（refs 清单 +chart-design、description 场景词）。

不改：触发判定与分级（C1/C2/C3、L1/L2/L3）、`frontend-design` 与外部 skills、`agent/skills/README.md`、spec-plan / spec-workflow（下游以 ui-demo 为唯一权威源自动跟随）、主规格（只由归档经 delta 同步）。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `ui-demo`: 新增「图表设计接线」requirement（含图表即读章节、统一 ECharts CDN 钉死 5.5.0、离线占位与证据缺口、图表页 JS ≤120 行且限定用途、图表计划一句留痕、色板继承设计计划）；修改「界面演示产物规范」（零外部请求改为条件式：非图表页禁一切外链，图表页恰一个钉死 CDN）；修改「ui-demo 入口与资源预算」（图表设计细则外移 `refs/chart-design.md` 按需读取，description 中文场景词含图表）。

## Impact

- 触达面全部为 dotfiles 根仓 markdown 文件（5 个）：`agent/skills/ui-demo/SKILL.md`、`agent/skills/ui-demo/refs/html-recipe.md`、`agent/skills/ui-demo/refs/chart-design.md`（新建）、`openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md`、本变更目录工件与两材料副本。
- 无应用代码、无 API、无依赖变更；字符预算受控（SKILL.md ≤6 000、各 refs ≤7 000、description ≤400，硬线 8 192）。
- 残余风险：ECharts CDN 可用性（断网由 `onerror` 占位兜底、自检记证据缺口）、归档演示的长期可复现（钉死版本降低但不能消除上游删除风险）、软接线命中率（与 ui-demo 既有体系一致，不宣称必然触发）。
