# Spec Delta

## ADDED Requirements

### Requirement: 多页面演示（页套）

变更含≥2 个独立页面（各有入口/路由）时，演示 SHALL 产出页套 `demos/<slug>/`：`index.html` + 每页一个自包含 HTML；单页 SHALL 维持 `demos/<slug>.html` 平铺。每页 SHALL 逐条满足「产物规范」，页间与入口 iframe 只用套内相对链接。入口页 SHALL 提供页面清单（页名、路由、档位、状态深链、确认点）与 A/B 对比台（两栏 iframe、定高内滚、半宽形态标注）；JS 不可用 SHALL 退化为纯清单。页内多状态 SHALL 用可 URL 寻址的 `:target` 锚点且不计页面数；L3 方向选择阶段 SHALL 保持单文件，选定后 SHALL 在套内按方向子目录补齐。交用户前 SHALL 做集级断言：入口与各页双向链接无死链/孤儿、同方向逐页 `:root` token 一致、约束条字段齐全、每文件自包含且 ≤100 000 字节、页套目录内无 HTML 以外文件；控制台零 error SHALL NOT 替代。页数不设硬上限，以一轮能看完为度，超出先出关键路径页并在入口标「未出图」。

#### Scenario: 多页面需求产出页套

- **WHEN** 同一变更含 ≥2 个独立页面（各有独立入口或路由）
- **THEN** 产出 `demos/<slug>/index.html` 入口与每页一个自包含 HTML，页间以套内相对链接导航

#### Scenario: 同页状态与方向不计页面数

- **WHEN** 需求只含同页状态（空/加载/错误/提交中）或 L3 视觉方向
- **THEN** 不拆文件：状态留在本页 `:target` 锚点，方向选择阶段仍为单文件，选定后才在方向子目录铺页

#### Scenario: 入口页清单与对比台

- **WHEN** 页套交用户确认
- **THEN** 入口页给出页面清单（页名/路由/档位/状态深链/确认点）与 A/B 对比台（两栏 iframe、定高内滚、半宽形态标注）；JS 不可用时清单仍可点

#### Scenario: 页套集级静态断言

- **WHEN** 页套生成完毕、交用户前
- **THEN** 集级断言全过：入口与各页双向链接无死链、无孤儿页、锚点存在、同方向逐页 `:root` token 一致、每文件自包含且 ≤100 000 字节、页套目录内无 HTML 以外文件；控制台零 error 不能替代

#### Scenario: L3 与多页面叠加

- **WHEN** 视觉方向完全开放（L3）且页面 ≥2
- **THEN** 方向选择阶段仍单文件（每方向 1–2 个关键页）；用户选定方向后，在 `demos/<slug>/` 内按方向子目录补齐其余页面

## MODIFIED Requirements

### Requirement: 界面演示产物规范

演示 SHALL 为静态自包含 HTML（逐文件）：样式内联、禁 base64 大图（>20KB 改 CSS/SVG）、每文件 ≤100 000 字节、含 viewport meta、宽窄屏均不横向滚动；顶部 SHALL 固定约束条（变更名、分档、生成时间、「界面演示，非最终实现」）；假数据 SHALL 标注「示意数据」。零外链条件化：非图表页禁一切外链；图表页只允许一个 ECharts CDN `<script src>`（`echarts@5.5.0`/jsdelivr、无 SRI、≤5 行 `onerror` 占位），其余照禁。页套逐页满足本要求，套内相对链接与 iframe 不计外链。产物路径按场景：openspec 落 `openspec/changes/<change>/demos/<slug>.html`，多页为 `demos/<slug>/index.html` + 逐页 HTML（易失、整目录落档）；`/plan` 落 `/tmp/ui-demos/`（即弃、不入库）。预览 SHALL 给容器/宿主路径；nginx 统一入口不在本能力内，仅留扩展位。

#### Scenario: openspec 场景产物路径

- **WHEN** spec-plan 阶段 1.75 或 explore/propose 触发演示
- **THEN** 演示先落易失区，落档时整目录复制入 `openspec/changes/<change>/demos/` 随工件入库

#### Scenario: plan 场景易失即弃

- **WHEN** `/plan` 模式呈交计划前触发演示
- **THEN** 演示落 `/tmp/ui-demos/` 易失区供确认，不写入项目仓

#### Scenario: 自包含与外链禁令

- **WHEN** 演示页生成完毕
- **THEN** 不含图表的页面 `src="http`、`href="http`、`@import` 计数为 0；含图表的页面外链计数恰为 1 且为钉死的 `echarts@5.5.0` 地址、其余同类计数为 0；均无 base64 大图且 ≤100 000 字节

#### Scenario: file:// 直开预览

- **WHEN** 演示产出并交用户
- **THEN** 同时给出容器内自检路径 `file:///tmp/...` 与宿主打开路径 `file:///data/tmp/...`（或落档后三端同路径位置）

### Requirement: ui-demo 入口与资源预算

ui-demo SHALL 以目录 bundle `agent/skills/ui-demo/` 提供，frontmatter 恰含 `name` 与 `description` 两键；description SHALL ≤400 字符、`Use when` 开头、含图表/数据可视化/仪表盘与三个入口名（openspec explore/propose、/plan、spec-plan），不含流程概述。判定表 SHALL 置于正文前 2 000 字符内；HTML 骨架、设计接线、图表设计、页套与拼装细则 SHALL 分别外移 `refs/html-recipe.md`、`refs/design-wiring.md`、`refs/chart-design.md`、`refs/page-set.md`、`refs/assembly.md` 按需读取；命令卡与拼装脚本 SHALL 外置 `scripts/page-set-check.sh`、`scripts/page-set-build.mjs` 按需执行；入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）。

#### Scenario: 入口单次加载完整

- **WHEN** skill 加载进会话
- **THEN** 正文无裁剪标记，判定表完整可见

#### Scenario: 重参考按需读取

- **WHEN** 进入写演示页环节
- **THEN** 先读 refs/design-wiring.md 产出设计计划，再读 refs/html-recipe.md 获得骨架与元素清单；演示页含 ≥1 个图表时加读 refs/chart-design.md；多页面时加读 refs/page-set.md，需要拼装时再按 page-set 指引加读 refs/assembly.md，读到的与正文同等权威

#### Scenario: 判定表前置

- **WHEN** 正文生成完毕
- **THEN** C1 首次出现位置 < 2 000 字符（可机械断言）
