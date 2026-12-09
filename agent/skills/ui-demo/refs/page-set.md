# 多页页套（ui-demo · refs）

> **消费时机**：判定命中且独立页面 ≥2、动笔写页前读；主会话 inline。只有 1 页时走 [html-recipe.md](html-recipe.md) 出平铺单文件，本文件不适用。
>
> **权威关系**：与 [SKILL.md](../SKILL.md) 同等权威，冲突时以演示契约（产物规范 / 自检 / 接线）为准；本文件只补页套形状，不复述判定与分级。

## 1. 适用判据与边界

| 算一页 | 不算页 |
| --- | --- |
| 有独立入口或路由（靠链接跳转，非滚动展开）：列表页、详情页、设置页 | 同页状态：空态 / 加载 / 提交中 / 校验失败 |
| 各自有页面级标题与主要区域划分 | L3 视觉方向（仍是单文件多方向）、向导分步、tab 面板、弹层、抽屉 |

- **≥2 页 → 页套**（`demos/<slug>/`）；**恰 1 页 → 平铺**（`demos/<slug>.html`），不放套内。
- **入口 ≠ 产品首页**：`index.html` 是演示导航（页面地图 + 对比台），不画产品首屏。
- **档位按页判**，入口取套内最高档；同页多状态只加锚点，不升页数。
- **软规模**：以一轮能看完为度，不设硬上限；页多时先出关键路径页，其余在入口标「未出图」清单（§8）。

## 2. 目录、命名与并存

```text
demos/<slug>/
├── index.html          # 入口：页面地图 + A/B 对比台，不是产品页
├── <page>.html         # 每页一个自包含 HTML
└── dir-a/              # 仅 L3：选定方向后按方向分子目录
    └── <page>.html
```

- `index` 是**保留字**，只给入口；产品页不得叫 `index.html`，也不计入「共 N 页」。
- `slug` 与 `<page>` 一律 kebab-case 且描述场景（`admin-user/`、`user-detail.html`）；同一变更多套用不同 slug，一套一 slug。
- **同 slug 双形态互斥**：`demos/<slug>.html` 与 `demos/<slug>/` 不得并存（命令卡只看套内，双形态须人工核对）。L3 方向选择阶段是单文件（`<slug>.html`），选定方向后**先删该单文件再建套**，套内不再保留方向选择页；此后链接与导航一律带方向前缀（`dir-a/<page>.html`）。
- **链接域闭合**：套内只写相对路径，`../` 不得逃出套根。
- **落库前 `demos/` 只放 HTML**：截图、parts、脚手架、说明都放套外；套内出现任何非 HTML 文件即 `NONHTML`。

## 3. 集级规则 S1–S5

- **S1 逐页守契约**：每页逐条满足 [SKILL.md](../SKILL.md)『产物规范』的 7 条 HTML 契约：自包含由「单文件」变「逐文件」；体积 ≤100 000 字节、viewport、不横向滚动、约束条、「示意数据」一条不少，页套不稀释任何一条。
- **S2 双向全**：入口页面表直接链到每一页（含状态深链），每页 `.pgn` 链回总览与兄弟页。少一条 = `ORPHAN`，目标不存在 = `DEAD`。
- **S3 不出套**：`href`/`src` 全用套内相对路径，禁 `../` 逃逸、绝对路径、`file:`；套外资源已被零外链契约禁掉。
- **S4 状态用锚点**：同页多状态 = 一个文件里多个 `<section id="s-…">` + `.tabs` 锚点，并加 `section[id]{scroll-margin-top:64px}` 防 sticky 约束条遮挡。**不用 radio/`:checked` 伪造 tab**——状态须可 URL 寻址、可截图复现。
- **S5 token 单源**：非 L3 每文件（含入口）恰一个 `:root{…}` 且逐字全等（脚本按行取整块比对，故写成单行块）。页级差异放页内类或页级 CSS，不进 `:root`。**L3 选定方向后**：把该方向 `#dir-a{…}` 的值提升为全页 `:root`，同时把同一 `#dir-a{…}` 块逐字复制到每个文件（含入口）——脚本对 `:root` 与 `#dir-x` 两套都做全等校验。入口专属变量（如 pane 高）不得写进 `:root`，否则入口与产品页对不上。

## 4. 入口页（清单 + A/B 对比台）

**约束条**（字段逐个被断言，顺序固定）：

```html
<header class="bar">
变更名 · 页套 <slug> · 共 3 页 · 集档 L2 · 生成时间 2026-12-08 17:00 · 「界面演示，非最终实现」
<span class="bar-note">示意数据：页面地图与条目均为虚构。</span>
</header>
```

`N` = 非 `index.html` 的产品页数，脚本比对入口「共 N 页」；`.bar-note` 固定第二行。

**页面地图表**（六列，顺序固定）：页序 / 页面（`<a href="<page>.html">`）/ 路由 / 档 / 状态（`<a href="<page>.html#s-x">`）/ 本页确认点；入口不写产品界面内容。

**A/B 对比台**（`.compare`）：

- 说明句：`并排为半宽形态（pane 宽约 580 px，两 pane 均不横向滚动），桌面全宽请点页面链接新开。`
- **两下拉两 iframe**：`<select id="a|b">` 的 option 静态生成，`value` 与清单同源（`<page>.html` 或 `<page>.html#s-x`）；`<iframe id="fa|fb" src=…>` **只保两个活动实例，不预载全集**。
- CSS：`.panes{display:grid;grid-template-columns:1fr 1fr}`、`.pane iframe{height:70vh;border:0}` **定高内滚**（滚动发生在 iframe 内），窄屏改单列。pane 内宽 ≈580 px 时产品页须不横向滚动，否则回 §5 改页壳。
- `<noscript><style>.compare{display:none}</style><p>对比台需 JS；请用上方清单链接。</p></noscript>`——JS 不可用时清单仍可点。

```html
<script>
  const a=document.getElementById('a'), b=document.getElementById('b'),
        fa=document.getElementById('fa'), fb=document.getElementById('fb');
  const sync=()=>{fa.src=a.value;fb.src=b.value;};
  a.addEventListener('change',sync); b.addEventListener('change',sync); sync();
</script>
```

内联 JS ≤15 行、只做 A/B 同步；不 fetch、不留状态。入口专属变量放 `.compare{--pane-h:70vh}`，不进 `:root`。

## 5. 页壳与页间导航

**页 bar**：`变更名 · 页套 <slug> · 页 <page>（i/N） · 分档 Lx · 生成时间 · 「界面演示，非最终实现」`——`（i/N）` 是 BAR 断言的一半，缺了整页判坏；`.bar-note` 同入口。

**`.pgn` 页间导航**（在 `<main>` 之外，样式与产品界面明显不同）：

```html
<nav class="pgn" aria-label="演示页导航">
<a href="index.html">← 总览</a>
<a href="list.html" aria-current="page">用户列表</a>
<a href="detail.html">用户详情</a>
</nav>
```

- 首项固定「← 总览」回入口；兄弟页由 `{{NAV_ITEMS}}` 按 `PAGES` 生成（手写时逐页对齐，别漏页）。
- `<main class="wrap">` 内是产品页内容；页 bar 与 `.pgn` 都在它之外，别混进产品界面。
- 当前页 `aria-current="page"`；当前页也保留可点链接，不要换成 `<span>`。
- **产品内真链接**：列表行「详情」用 `<a href="detail.html">`；页内状态才用 `#s-…`，两者不混用。
- **状态 tab 高亮**：`body:has(#s-empty:target) .tabs a[href="#s-empty"]{…}` 逐状态一条；`:has` 不支持时只丢高亮，内容仍正确，截图以内容为准。

## 6. 共享样式与拼装入口

- **契约只认交付形态**：无论手写还是拼装，交付物都是 `demos/<slug>/` 的逐页自包含 HTML；共享源不进产物。
- **≥3 页，或预期多轮改稿** → 读 [assembly.md](assembly.md)：`parts/` 单源、`pages.mjs` 生成清单与导航、`:root` 与 `#dir-x` 块由模板单点产出。**≤2 页可手写**，手写时把 `:root` 与 `#dir-x` 块逐字复制到每个文件。
- 脚手架放 `demos/` 之外（`page-set-src/`，位置与形状见 assembly.md）；套内出现 `parts/`、`.css`、`.mjs` 一律 `NONHTML`。
- 无 `node` 环境 → 退回手写，不半拼装。
- 拼装只改 `parts/` 与 `pages/`，**产物不手改**；改完重跑 §7 命令卡。build 接口、占位符、降级细则一律以 assembly.md 为准，本文不复述。

## 7. 自检与命令卡

```bash
bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>
```

在仓根执行；`<slug>` 也可给绝对路径。退出码 0 且最后一行 `OK <n> pages` 才算静态卡通过——`n` = 非 `index.html` 的产品页数，与入口「共 N 页」的 N 相等。

| 断言 | 判据 | 失败输出 |
| --- | --- | --- |
| 入口存在 | `index.html` 存在 | `NOINDEX <root>` |
| 非 HTML | 套目录内无 `*.html` 以外文件 | `NONHTML <path>` |
| 单文件体积 | `wc -c` ≤100 000 | `SIZE <file> <bytes>` |
| 约束条 | 每文件含 `界面演示，非最终实现` 与套 slug；入口含 `共 [0-9]+ 页`；页含 `（[0-9]+/[0-9]+）` | `BAR <file>` |
| 死链 | `href`/`src`/入口 `<option value>` 解析后文件存在 | `DEAD <file> -> <target>` |
| 出套 | 解析路径以套根开头；禁 `../` 逃逸、绝对路径、`file:` | `LINKOUT <file> -> <target>` |
| 锚点 | `#frag` 在目标文件有 `id="frag"` | `ANCHOR <file> -> <target>#<frag>` |
| 孤儿 | 除 `index.html` 外每个 `.html` 都被入口直接引用 | `ORPHAN <file>` |
| token | 每文件恰一个 `:root{…}` 且全套全等；L3 另验 `#dir-[a-z0-9-]+{…}` 全等 | `TOKEN <file> <selector> <sha>` |
| 成功 | 无违规 | `OK <n> pages` |

`TOKEN` 行同时给 selector（`:root` 或 `#dir-x` 实值）与块 sha 前 12 位，按文件定位坏点；L3 判定放宽为任一口径（出现 `集档 L3`、`分档 L3` 或 `#dir-…{`）即启用双 token 校验。

**chrome-shared 序列（静态卡通过后）**：`new_page(index.html)` → 默认 1440×900 截图 + `resize_page(390,844)` 截图 + console → 对比台选 A/B 各一次并截图（1 张），**核对两 pane 均无横向滚动**（记录 `PANE-NOSCROLL`）→ 逐页 `new_page` 默认 + 390 + console → `close_page`。截图落 `/tmp/spec-flow/<change>/shots/`，不进 `demos/`。

**落档前后**：落档前 `test -f demos/<slug>/index.html` 且命令卡 exit 0；落档后整目录复制到 `openspec/changes/<change>/demos/<slug>/`，对落档路径重跑命令卡 exit 0——`demos/` 有子目录就必须有 `index.html`。预览入口 `file:///tmp/spec-flow/<change>/demos/<slug>/index.html`（宿主 `/tmp` 换 `/data/tmp`，入口即交付链接）。

**C4 反证**：控制台零 error 不能替代静态卡——缺 iframe 目标时 console 仍可能零 error，而 `DEAD`/`ORPHAN` 必报。两道卡都过才交用户。

## 8. 反模式、确认与留痕

| 反模式 | 为什么坏 | 正确做法 |
| --- | --- | --- |
| 多页拆成多个平铺单页（`a.html`、`b.html` 平级） | 无入口即无集级断言与双向链接，只能逐个猜 | 收进 `demos/<slug>/`，入口 + 逐页 |
| 同 slug 双形态并存 | 两套内容分叉，落档时不知信谁 | 只留页套、删平铺；L3 选定后先删方向选择单文件 |
| 入口当产品首页画 | 入口是导航，产品首屏缺失、对比台无处安放 | 入口只放清单 + 对比台，产品内容进 `<page>.html` |
| 预载全部 iframe | 套内页同时加载，对比台失真、状态互扰 | 只保 A/B 两个活动 iframe，`change` 时改 `src` |
| 逐页各写一份 `:root` | token 分叉，`TOKEN` 必报，改色要改 N 处 | 一套一个 `:root` 块逐字复制，或按 assembly.md 单源 |

- **1.75 附录 / design.md 决策记录按页列**：页名 · 路由 · 档 · 状态深链 · 确认点，并写明「页套 `demos/<slug>/`：N 页」与入口路径。
- **按页反馈**：意见定位到 `<page>.html`，只改该页与受影响的入口表/导航；`:root`/`#dir-x` 改一处必须同步全套，否则下次命令卡必红。
- **未出图清单**：入口标「未出图：`<page>`（原因）」；只出关键路径页也不得虚构页面或留空白占位。
- **确认**：交用户仍按 [SKILL.md](../SKILL.md) 的三选一（确认 / 要改 / 降档或豁免），不得用「静态卡已过」代替用户确认。
