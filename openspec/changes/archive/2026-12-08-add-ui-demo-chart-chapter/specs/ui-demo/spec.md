# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: 界面演示产物规范

界面演示 SHALL 为静态自包含单 HTML：样式内联、禁 base64 大图（>20KB 改 CSS/SVG 造型）、单文件 ≤100 000 字节、含 viewport meta、宽窄屏均不横向滚动；顶部 SHALL 固定演示约束条（变更名、分档、生成时间、「界面演示，非最终实现」）；假数据 SHALL 标注「示意数据」。零外部请求 SHALL 条件化：非图表页禁一切外链（CDN/webfont/http 图）；图表页 SHALL 只允许一个 ECharts CDN `<script src>`（`echarts@5.5.0`/jsdelivr、不加 SRI、≤5 行 `onerror` 占位），其余照禁。产物路径 SHALL 按场景：openspec 场景落 `openspec/changes/<change>/demos/<slug>.html`（生成期易失、落档复制）；`/plan` 场景落 `/tmp/ui-demos/`（即确认即弃、不入库）。预览 SHALL 给出容器/宿主双路径映射；nginx 统一入口不在本能力内，仅留扩展位。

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

ui-demo SHALL 以目录 bundle `agent/skills/ui-demo/` 提供，frontmatter 恰含 `name` 与 `description` 两键；description SHALL ≤400 字符、以 `Use when` 开头、含中文场景词（含图表、数据可视化、仪表盘）与三个入口名（openspec explore/propose、/plan、spec-plan）、不含流程概述。判定表 SHALL 置于正文前 2 000 字符内；HTML 骨架与分档元素清单 SHALL 外移 `refs/html-recipe.md` 按需读取，设计接线细则 SHALL 外移 `refs/design-wiring.md` 按需读取，图表设计细则 SHALL 外移 `refs/chart-design.md` 按需读取；入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）。

#### Scenario: 入口单次加载完整

- **WHEN** skill 加载进会话
- **THEN** 正文无裁剪标记，判定表完整可见

#### Scenario: 重参考按需读取

- **WHEN** 进入写演示页环节
- **THEN** 先读 refs/design-wiring.md 产出设计计划，再读 refs/html-recipe.md 获得骨架与元素清单；演示页含 ≥1 个图表时加读 refs/chart-design.md，读到的与正文同等权威

#### Scenario: 判定表前置

- **WHEN** 正文生成完毕
- **THEN** C1 首次出现位置 < 2 000 字符（可机械断言）
