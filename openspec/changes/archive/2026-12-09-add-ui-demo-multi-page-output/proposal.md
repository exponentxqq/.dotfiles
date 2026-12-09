# Proposal

## Why

ui-demo 契约只有「单文件」一种产出形态：同一变更涉及多个独立页面（各有入口/路由）时，全部页面被压进一个自包含 HTML 的 section/tab——查看（非真实视口）、对比（无法并排）、改稿（动一处重写整页且逼近 100 KB 上限）三重不便。本机 5 个含 demos 的变更样本中 2 例多页堆积、1 例已自发绕开契约拼出「入口 + 每页一文件」并通过 4 轮验收：需求真实、方案可行，但规则未成文，其他会话无法复用。

## What Changes

- **多页页套形态**：≥2 个独立页面（各有独立入口/路由；同页状态与 L3 方向不计页数）产出页套 `demos/<slug>/`——`index.html` 入口 + 每页一个自包含 HTML；单页需求（1 页）行为逐字零回归（仍 `demos/<slug>.html` 平铺）。L3×多页在方向选定后于套内按方向子目录铺页。
- **入口页 = 页面清单 + A/B 对比台**：清单（页名/路由/档位/状态深链/本页确认点，零 JS 基座）；对比台（两个下拉选「页面·状态」→ 左右 iframe 并排，≈15 行内联 JS、定高内滚、半宽形态标注；JS 被禁退化为纯清单）。集级自检加死链/孤儿/token/锚点/体积静态断言（控制台零 error 不能替代——死链不报控制台已实证）。
- **共享样式施工法**：契约只认「每页自包含」交付形态；拼装施工法（parts + node:fs 占位替换脚本）外置为可复用工具与独立 refs，脚手架落 `demos/` 之外不入库。
- **落点**：ui-demo 新增 `refs/page-set.md`（页套形态）、`refs/assembly.md`（拼装施工法）、`scripts/page-set-check.sh`（集级静态断言）、`scripts/page-set-build.mjs`（可选拼装脚本）；SKILL.md 最小接线（十处编辑、预算净 Δ0）；design-wiring §3 补「页面数」轴；spec-plan `planning.md:77` 加页套 `index.html` 条件断言（全局落档闸门）。
- **规格**：ui-demo delta——ADDED「多页面演示（页套）」+ MODIFIED「界面演示产物规范」「ui-demo 入口与资源预算」；上限采软提示（页数不设数字，以一轮能看完为度，超出先出关键路径页并在入口标「未出图」）。

## Capabilities

### New Capabilities

（无——本变更扩展既有 ui-demo 能力，不引入新能力。）

### Modified Capabilities

- `ui-demo`：产物形态（单文件 → 单文件/页套双形态，按页面数分流）、入口与对比能力、集级自检、资源预算 refs/scripts 枚举。
- `spec-plan`：落档断言补页套入口存在性条件断言（仅 `planning.md:77` 一处，作业规则不变）。
