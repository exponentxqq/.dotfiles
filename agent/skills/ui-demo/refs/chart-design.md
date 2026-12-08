# 图表设计（ui-demo · refs）

> **消费时机**：演示页含 ≥1 个图表时、写页前读；主会话 inline 执行，不含图表的页面不读本文件。
>
> **权威关系**：本文件管「图表现场怎么做」，与 [SKILL.md](../SKILL.md) 同等权威；冲突时以 SKILL.md 的 HTML 契约与产物规范为准。零外链核对判据见 [html-recipe.md](html-recipe.md) §5 的图表页例外行，本文件给实现细则。
>
> **为何走 CDN 而非本地库**：演示页契约是单文件、≤100 000 字节，ECharts 未压缩 >1 MB；且生成期→落档→归档三层目录深度不同，相对路径无法同时成立。CDN 是唯一不破单文件契约的实现路径；正式实现可用本地库，option 结构不变。

## 1. 触发与选型

- **触发**：页面含 ≥1 个图表（折线、柱、条形、饼、散点、仪表盘）即读本文件。纯文字、纯表格、纯 KPI 数字卡不算图表，不必读。
- **一图一问**：每张图只回答一个问题；一屏 >4 图就拆屏或改表格。
- **禁**：3D、饼图 >5 类、双 Y 轴、无坐标的装饰图、把两个数字画成整张图。

| 要说的问题 | 图种 | 理由 |
| --- | --- | --- |
| 随时间怎么变 | 折线 | 连续变化与拐点可读 |
| 类别谁大谁小 | 柱（≤7 类）／横向条形（≥8 类） | 长度可直接比较 |
| 构成怎么变 | 堆叠条形 | 总量与占比同屏 |
| 单一时点占比 | 饼／环（≤5 类） | 整体感强，超 5 类不可读 |
| 分布形态 | 直方图 | 看出长尾与集中区 |
| 两变量关系 | 散点 | 相关性与离群点 |
| 单指标达标 | 仪表盘／进度条 | 一屏一个目标 |
| 多指标总览 | KPI 卡 + 迷你趋势 | 图不是越多越好 |

## 2. 编码与刻度

- **基线**：柱/条形基线必须为 0；折线可不从 0，但轴标题或脚注须写「轴起点 <n>」。
- **时间轴**：按真实时间顺序排列，不跳序、不按名称排序时间。
- **刻度**：每轴 3–5 个主刻度；单位写进轴名，不在每个刻度重复。
- **标注**：≤6 个数据点逐点标值；>6 个点只标首末与极值。
- **空值**：断线（`connectNulls:false`）不补零；缺数据处标「—」。

| 数据类型 | 轴名与标签格式 | 示例 |
| --- | --- | --- |
| 金额 | 轴名带单位，标签千分位 | `营收（万元）` / `12,480` |
| 比率 | 标签 1 位小数、带 % | `34.2%` |
| 时长 | 单位写轴名，标签纯数 | `平均时长（分钟）` / `3.2` |
| 计数 | 千分位、无小数 | `1,204 次` |

## 3. 色板与可访问性

- **继承设计计划**：先取 `:root` 的 `--brand/--accent/--danger/--ink*` 映射到 series 色；计划没有图表专用色时用下面的兜底。
- **兜底 hex**：类别 `#2563eb`、`#0d9488`、`#c8842c`、`#7c3aed`，中性 `#64748b`；顺序色阶用主色单相 4 阶（`#bfdbfe`→`#1e40af`）。
- **系列色上限 5**（类目数按 §1 选型表）：>5 个系列合并「其他」或改堆叠；出现第 6 种系列色即不合格。
- **对比度**：series 与 `--card` 背景 ≥3:1，轴标签与正文 ≥4.5:1；不用浅灰作唯一区分。
- **不只靠颜色**：系列同时用线型（实/虚）、点形或直接标注；红绿不并置（色盲），正负用蓝橙或 ↑↓。

| 设计计划 token | ECharts 落点 |
| --- | --- |
| `--brand` | `color[0]`、主 series |
| `--accent` | `color[1]`、对比系列 |
| `--danger` | 负值/告警系列；红绿不并置时改蓝橙 |
| `--ink` / `--ink2` | `textStyle.color` / `axisLabel.color` |
| `--line` | `splitLine.lineStyle.color` |
| `--card` | 容器与 tooltip 背景 |

## 4. 实现（统一 ECharts CDN）

- **钉死**：`https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js`（jsdelivr、5.5.0、不加 SRI）；容器 Chrome 实测可加载，`echarts.version` = `5.5.0`，控制台零消息。
- **不加 SRI、版本权威在本行**：[html-recipe.md](html-recipe.md) §5 例外行与 SKILL.md 契约第 1 条为引用点，升级时三处同改并同改 §6 的版本断言。
- **引入顺序**：script 块放在最后一个图表容器之后；先 `<script src=… onerror=…>`，再内联 `<script>`；内联脚本判 `window.echarts` 存在才初始化（占位已由 onerror 落位）。若必须在容器前，onerror 改用 `document.currentScript.nextElementSibling` 或延后到 `DOMContentLoaded`。
- **为何用 onerror 而非轮询**：`onerror` 在加载失败瞬间落位；轮询会延迟首屏并在断网时反复重试。
- **离线占位（≤5 行）**：把图表容器替换为文本「图表需联网加载：<图表名>」并保留 `.muted` 样式；不得白屏、不得吞错。
- **容器**：宽 100%、高 240–320px，`aria-label` 写图名与结论；`echarts.init` 后 `setOption` 一次，不反复 setOption 造动画。
- **响应式**：`addEventListener('resize', () => chart.resize())` 一行；不套横向滚动容器。
- **可访问性**：canvas 无文本，图旁必须有可读摘要（标题 + 一句结论 + 关键数值）；不得只有图。
- **示意数据**：图注写「示意数据」，数据写死在 option 里，不 fetch、不读 localStorage。
- **JS 预算**：整页内联 JS ≤120 行（计数口径见 §6 命令卡），只允许 option 配置、离线占位、状态切换；禁业务计算、请求、存储，禁 ECharts 之外的第二个库；内联 script 出现 >200 字符的单行（minify 规避）即不合格。
- **与正式实现的分工**：正式页可用本地 ECharts 或框架，option 同构；演示页只确认视觉与交互形状。

```html
<!-- 本块必须放在 #chart-1 容器之后（见 §4「引入顺序」） -->
<script src="https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js"
  onerror="document.getElementById('chart-1').innerHTML='<p class=muted>图表需联网加载：季度营收</p>'"></script>
<script>
  if (window.echarts) {
    const chart = echarts.init(document.getElementById('chart-1'));
    chart.setOption({
      color: ['#2563eb'],
      tooltip: { trigger: 'axis' },
      grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
      xAxis: { type: 'category', data: ['Q1', 'Q2', 'Q3', 'Q4'] },
      yAxis: { type: 'value', name: '营收（万元）', splitLine: { lineStyle: { color: '#e5e7eb' } } },
      series: [{ type: 'line', data: [820, 932, 901, 1290], label: { show: true } }]
    });
    addEventListener('resize', () => chart.resize());
  }
</script>
```

## 5. 状态与响应式

- **三态（与正常态同页）**：空态不画空白坐标系，失败态必须显示联网提示，加载态不引 loading 库。

| 状态 | 触发 | 呈现 | 文案 |
| --- | --- | --- | --- |
| 空 | 无数据 | 占位块 + 图标位 | 「暂无数据：<原因>」 |
| 加载 | 首屏 | CSS 骨架条 | 无文案 |
| 失败 | CDN 断网 | `onerror` 文本块 | 「图表需联网加载：<图表名>」 |
| 正常 | 数据就绪 | 图表 + 图注 | 「示意数据」 |

- **窄屏 390**：图表高 220–260px；x 轴标签最多 6 个，超出用 `axisLabel.interval` 抽稀或转 45°；图例移到图下横排；不得横向滚动。
- **桌面**：容器随栅格伸缩，图表宽随卡片宽变化；≥1280 一屏最多两列图。
- **交互上限**：只做 hover 高亮（ECharts 默认 tooltip）与点击切假状态；不做缩放/筛选/钻取，需要复杂交互就降级 L2 多屏静态。

## 6. 图表计划与自检

- **图表计划（写页前，一句留痕）**：`图表 2 个：季度营收 用折线 因为看趋势拐点；渠道占比 用环图 因为只有 4 类`。写进回执或确认留痕，不写进页面正文。
- **自检命令卡**（chrome-shared MCP，`pageId` 取新标签页）：

```
list_console_messages(pageId)                            # 断言无 error、无 Failed to load resource
evaluate_script(pageId, "() => window.echarts.version")  # 断言 "5.5.0"
take_screenshot(pageId, fullPage=true)                   # 图不被截断、无空白区块
resize_page(pageId, 390, 844) → take_screenshot(pageId)  # 窄屏不横向滚动
grep -Ec 'fetch|XMLHttpRequest|localStorage' demos/<slug>.html   # 断言 0
awk '/^<script>$/{f=1;next}/^<\/script>$/{f=0}f' demos/<slug>.html | wc -l   # 断言 ≤120 行
```

- **逐项打勾**：
  1. 图数 = 计划图数；每图有标题、单位、「示意数据」标注。
  2. 柱图基线为 0；截断轴已注明起点。
  3. 类别色 ≤5；series 对比度 ≥3:1、文字 ≥4.5:1。
  4. 整页内联 JS ≤120 行；无 fetch/XHR/localStorage/业务计算。
  5. 断网路径抽验：临时改坏 URL，占位文案出现。
- **证据缺口**：CDN 加载失败、无法抽验断网、canvas 截图空白——任一出现都写进确认留痕「图表自检证据缺口：<项>」，不宣称图表已验。

## 7. 反模式清单

| 反模式 | 为什么错 | 正确做法 |
| --- | --- | --- |
| 3D 饼图 / 立体柱 | 遮挡数据、无信息增量 | 平面图 + 直接标注 |
| 双 Y 轴 | 两轴可任意缩放，能编造相关性 | 拆两张图或归一化后同轴 |
| 饼图 >5 类 | 小扇区不可读 | 堆叠条形或合并「其他」 |
| 柱图基线不从 0 | 视觉夸大差异 | 基线 0；确需截断须标注 |
| 无单位 / 千分位混乱 | 读不出量级 | 轴名带单位，数字统一格式 |
| 彩虹色板 / 红绿并置 | 不可访问，色盲不友好 | ≤5 类 + 蓝橙 + 形状区分 |
| 图例代替直接标注 | 来回对照，增加认知负担 | ≤6 点直接标值 |
| 两个数字画满整图 | 信息密度过低 | 换 KPI 卡 |
| 动画 / 交互堆满 | 演示页是确认工具，不是产品 | 只留 hover 高亮 |
| 引第二个库 / 多版本 ECharts | 破坏单文件与可复现 | 只用钉死的 5.5.0 一个 |
| 断网白屏 | 演示失败且无解释 | ≤5 行 onerror 占位 + 证据缺口 |
| 图表无标题 / 无结论 | 只看颜色不知说什么 | 标题 + 一句结论 + 关键值 |
| 图表高度随内容撑开 | 一屏比例失衡 | 固定 240–320px |
| 多图共用一套 option 只换数据 | 视觉同质，重点不突出 | 每图按结论选图种与标注 |
| tooltip 塞全部数据 | 演示时无法截图核对 | 直接标注 + 图注摘要 |
