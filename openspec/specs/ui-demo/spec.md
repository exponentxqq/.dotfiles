# ui-demo Specification

## Purpose

界面演示能力：当需求涉及界面设计且无 Figma、原型、截图等设计依据、需要 AI 自行设计界面时，先产出静态自包含演示并经用户确认，再进入实现——把界面方向的返工从执行后前移到规划期。本能力是触发判定、产出分级、产物规范与自检序列的唯一权威源，三个开发流程（spec-workflow、openspec explorer、/plan）经接线引用而不复述。

## Requirements

### Requirement: 界面演示触发判定与产出分级

三条件同时成立且不命中排除表 SHALL 进入界面演示：C1 需求涉及界面产出（页面/组件/弹窗/表单/仪表盘/移动端页面/布局或视觉改版/交互流程可视化）；C2 用户未提供任何设计依据（无 Figma 链接、无截图、无原型图、无可照抄的既有页面，含「你看着办」式授权）；C3 AI 须自行决定视觉与布局方向（非纯后端/数据/配置，非设计体系内零视觉决策的机械改动）。排除表五类 SHALL NOT 进入：纯后端/CLI/迁移/脚本；已有设计稿或 figma MCP 可取；仅文案/token 局部替换；用户明示豁免（须留痕）；需求本身即成品视觉。分级 SHALL 取语义判据最高档：L1 默认静态布局；含关键交互流或多状态升 L2；视觉方向完全开放且用户未给偏好出 2-3 个并列方向。

#### Scenario: 界面需求无设计稿命中判定

- **WHEN** 需求为「给列表页加一个筛选面板，我没有设计稿，你看着办」
- **THEN** 三条件成立且不命中排除表，进入界面演示并默认按 L1 产出

#### Scenario: 命中排除表不进入演示

- **WHEN** 需求附带 Figma 链接或明确说「不用演示，直接做」
- **THEN** 不进入演示；用户豁免情形记录豁免事实留痕

#### Scenario: 含关键交互流升级 L2

- **WHEN** 需求包含提交中、校验失败、空/加载/错误等多状态流转
- **THEN** 按 L2 产出，每个状态一屏（同页多 section 或切换），含禁用/悬停态与错误提示文案位

#### Scenario: 视觉方向开放出多方案 L3

- **WHEN** 无品牌与设计系统可依且用户未给视觉偏好
- **THEN** 单文件内 2-3 个方向并列，以 tab 切换为主（每方向独占视口宽度并附一句设计意图），并排缩略形态仅在用户显式要求一屏对比时提供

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
### Requirement: 界面演示自检与用户确认

演示交用户前 SHALL 自检：以 chrome-devtools MCP（chrome-shared）新开标签页 file:// 导航、整页截图（约束条在顶、无空白区块、无溢出横向滚动）、控制台零 error 且无 Failed to load resource、用毕关闭标签页；默认视口与窄屏（约 390px 宽）各验一次；多方向/多状态页逐一切换各验一次。共享浏览器 SHALL 用独立标签页防多会话干扰。MCP 不可用 SHALL 降级：如实告知未做渲染自检、给宿主路径请用户自行打开、在确认留痕标注证据缺口。确认 SHALL 以三选一提问（确认/要改/降档或豁免）；未取得确认 SHALL NOT 视为通过；用户豁免 SHALL 留痕。

#### Scenario: 自检通过后交用户确认

- **WHEN** 演示页自检截图与控制台核对均通过
- **THEN** 以宿主可打开的路径交用户，附三选一确认问法

#### Scenario: 自检不可用降级如实标注

- **WHEN** chrome-shared MCP 不可用或导航报错
- **THEN** 告知「未做渲染自检」并给宿主 file:// 路径，留痕标注证据缺口

#### Scenario: 用户否决则改稿重出

- **WHEN** 用户选「要改」并给出修改点
- **THEN** 按反馈改演示并重新自检后再次交确认，不进入落档

#### Scenario: 用户豁免须留痕

- **WHEN** 用户选「降档或豁免」并写明依据
- **THEN** 豁免依据写入该流程的留痕位置，后续可审计

### Requirement: 三个流程的接线与留痕

spec-plan SHALL 在阶段 1.7 之后、落档之前执行界面演示 gate（硬 gate：未确认不得落档；未命中 SHALL 记未触发事实）；openspec explore/propose 与 `/plan` SHALL 经 skill 目录 description 触发词软接线（不宣称强制，命中率依赖触发词覆盖度，属已知情接受的残余风险）。三者留痕位置 SHALL 各自规定：spec-plan 于代码设计草案「阶段 1.75」附录并随落档入 design 决策记录；explore/propose 于会话产出与对话摘要（有 code-design 时同左）；`/plan` 于计划文本「界面演示」行（路径 + 确认状态）。

#### Scenario: spec-plan 阶段 1.75 硬 gate

- **WHEN** spec-plan 规划半程命中判定
- **THEN** 阶段 1.75 产出演示并取得用户确认后才允许落档

#### Scenario: explore 场景接线

- **WHEN** explore/propose 会话的需求描述命中 ui-demo 触发词
- **THEN** 加载 ui-demo 产出演示，变更目录已建则直接落其 demos/，未建则先落易失区后迁入并告知最终位置

#### Scenario: plan 场景接线

- **WHEN** `/plan` 模式探索完成、呈交计划前命中判定
- **THEN** 先产出演示并确认，计划文本含演示路径与确认状态

#### Scenario: 软接线不宣称强制

- **WHEN** 模型在软接线场景未触发 ui-demo
- **THEN** 系统不保证演示发生；该残余风险由 description 触发词（Use when 开头、中文场景词、三入口名）覆盖度缓解

### Requirement: 设计规范接线

命中界面演示后，写页前 SHALL 先加载 skill `frontend-design`，按其两遍法产出紧凑 token 设计计划并对照其「AI 生成页面 tell」清单复查修订；计划定稿后才 SHALL 取用 HTML 骨架。L1/L2 SHALL 用一份计划；L3 SHALL 为每个方向各出一份独立计划，不得只换主色。设计建议与演示契约冲突时 SHALL 以演示契约为准；frontend-design 不可用 SHALL 按默认骨架出页并在确认留痕声明「设计规范缺失」，SHALL NOT 阻断演示。

#### Scenario: 写页前先产出设计计划

- **WHEN** 界面演示判定命中并准备写页
- **THEN** 先加载 frontend-design 产出 token 计划并对照反 tell 清单复查，计划定稿后才取骨架

#### Scenario: L3 每方向独立计划

- **WHEN** 产出 L3 的 2–3 个方向
- **THEN** 每个方向各有一份独立设计计划（色 / 字 / 布局），不得只换主色

#### Scenario: 设计建议与演示契约冲突

- **WHEN** frontend-design 的建议与零外部请求、≤50 行 JS 或单文件上限冲突
- **THEN** 以演示契约为准，并在计划中记录裁决（如 webfont → 系统字体栈）

#### Scenario: frontend-design 不可用降级

- **WHEN** frontend-design 未安装、被 session-tool-toggle 关闭或按名加载失败
- **THEN** 按默认骨架出页并在确认留痕声明「设计规范缺失」，不阻断、不宣称已套用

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
### Requirement: 图表设计接线

演示页含 ≥1 个图表时 SHALL 按需读取 `refs/chart-design.md`（7 节：触发与选型、编码与刻度、色板与可访问性、实现、状态与响应式、图表计划与自检、反模式），图表实现 SHALL 统一用 ECharts CDN：钉死 `https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js`、不加 SRI、配 ≤5 行 `onerror` 占位（断网显示「图表需联网加载」）；CDN 失败 SHALL 记证据缺口，不得静默通过；图表页内联 JS SHALL ≤120 行，只允许 option 配置、离线占位与状态切换，禁业务逻辑/请求/存储；写页前 SHALL 留一句「图表 N 个 + 各自选型理由」；色板 SHALL 继承设计计划 token，不可用时用章节兜底 hex。

#### Scenario: 含图表页读取图表章节

- **WHEN** 演示页含 ≥1 个图表、准备写页
- **THEN** 先读 `refs/chart-design.md`，按 7 节出图规范执行，读到的与正文同等权威

#### Scenario: 图表实现统一 ECharts CDN

- **WHEN** 页面需要任何图表
- **THEN** 只用钉死的 `echarts@5.5.0` jsdelivr CDN 一个 `<script src>`，不引本地库、不引第二个图表库、不以手绘 SVG 代替

#### Scenario: CDN 加载失败离线占位

- **WHEN** ECharts CDN 断网或被拦截
- **THEN** 图表位显示「图表需联网加载：<图表名>」占位、不白屏；自检记「图表自检证据缺口」，不宣称通过

#### Scenario: 图表页 JS 预算与用途

- **WHEN** 图表页含内联 JS
- **THEN** ≤120 行且只做 option 配置、离线占位、状态切换；出现业务逻辑、请求或存储即不合格

#### Scenario: 图表计划与色板留痕

- **WHEN** 写图表页之前
- **THEN** 回执或确认留痕给一句「图表 N 个 + 各自选型理由」；色板取设计计划 token，frontend-design 不可用时用章节兜底 hex 并声明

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
