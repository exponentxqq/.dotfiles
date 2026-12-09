# 页套拼装（ui-demo · refs）

> **消费时机**：仅在**选择拼装**后读——何时拼装由 [page-set.md](page-set.md) §6 指引，页套默认不加载本文件；拼装只替手写页套的重复施工，不改变页套形态与演示契约。
>
> **权威关系**：本文件与 [page-set.md](page-set.md) 同等权威，管「页套怎么拼出来」；页套判据、入口、页壳、S1–S5、命令卡归 page-set.md，本文件不重复；冲突以 [SKILL.md](../SKILL.md) 的演示契约为准。

## 1. 何时拼装

| 条件 | 做法 |
| --- | --- |
| ≥3 个产品页，或预计多轮改稿 | 拼装：只改 `parts/`，一次展开到全页 |
| ≤2 页且一次成型 | 手写，省脚手架与一次构建 |
| 无 node | 退回手写；check.sh 是 bash/coreutils 脚本，仍可跑 |

- **契约只认交付物**：合格与否看 `demos/<slug>/` 过不过 §6 的 check.sh；`page-set-src/` 不在契约内，也不入库。
- **拼装不改逐页自包含**：每页仍单文件、零外链、≤100 000 字节、套内相对链接；build 只把共享 parts 展开进每页。
- **只改一页也走拼装**：手改产物会与源漂移，下次重建即被覆盖。

## 2. 目录与脚手架

```text
/tmp/spec-flow/<change>/page-set-src/   # spec-plan / explore
/tmp/ui-demos/<change>/page-set-src/    # /plan（同形；即弃，不入库）
├── pages.mjs                           # export const SET / PAGES
├── parts/{head.html,common.css,nav.html,index.html}
├── pages/<file>.body.html              # 只放 <main> 内容
└── pages/<file>.css                    # 可选逐页 css 槽
```

- **在 `demos/` 之外**：`demos/` 只放产物 HTML（NONHTML 断言）；源进 `demos/` 会触发 NONHTML，还会被落档复制。
- **命名固定**：build 精确读四个 parts 与 `pages/<PAGES.file>.body.html`，缺一 fail-closed；`pages/<PAGES.file>.css` 可选。
- **模板分工**：`head.html` 从 doctype 到约束条（含 `{{SET}}`、`{{STYLE}}`、`{{PAGE_CSS}}`），不写 `</body>`；`nav.html` 只放导航段（含 `{{NAV_ITEMS}}`）；`index.html` 是完整入口（含 `{{INDEX_ROWS}}` 与两处 `{{OPTIONS}}`）；body 只写 `<main>` 内部（不参与占位符替换），build 补 `<main class="wrap">` 与收尾。
- **脚手架不入库**：`parts/`、`pages/` 是中间件，落档只复制 `demos/<slug>/`。

## 3. PAGES / NAV_ITEMS 数据形状

```js
export const SET = { slug: 'admin-user', change: 'add-xxx', grade: 'L2', generated: '2026-12-08 17:00' };
export const PAGES = [
  { file: 'list.html', title: '用户列表', route: '/users', grade: 'L2', confirm: '表格密度与筛选区',
    states: [{ id: 's-empty', label: '空态' }, { id: 's-loading', label: '加载' }] },
  { file: 'detail.html', title: '用户详情', route: '/users/:id', confirm: '信息分区与操作位',
    states: [{ id: 's-empty', label: '空态' }] },
];
```

| 字段 | 去向与约束 |
| --- | --- |
| `SET.{slug,change,grade,generated}` | 全必填；`slug` 必须等于输出目录 basename（§6），`generated` 写固定值保证幂等 |
| `PAGES[].file` | 产物名与全部链接目标：安全 `.html` basename、唯一、非 `index.html`、不含目录 |
| `PAGES[].title` | 导航文字、`<title>`、入口「页面」列、选项文字；必填 |
| `PAGES[].grade` / `route` / `confirm` | 逐页分档 / 路由列 / 确认点列；可省，缺省分别为 `SET.grade` / `—` / `—` |
| `PAGES[].states[]` | `{id,label}`：`id` 是页内锚点（`^[A-Za-z][A-Za-z0-9_-]*$`），`label` 是深链文字 |

- **`{{NAV_ITEMS}}` 由 PAGES 生成**：按序输出 `<a href="<file>">title</a>`，当前页带 `aria-current="page"`，入口取空串；parts 不写死兄弟页链接。
- **入口行与选项同源**：`{{INDEX_ROWS}}` 出六列表格行，`{{OPTIONS}}` 出 `<option value="<file>#<state>">`；`{{OPTIONS}}` 第 1 处 = A（PAGES 第一页）、第 2 处起 = B（第一页第一态），`parts/index.html` 保持先 A 后 B。
- **状态是锚点不是页**：`states` 只映射 body 里的 `<section id="…">`；别为状态加 PAGES 行（页数 = PAGES 行数，`built N pages` / `OK N pages` 同源）。

## 4. page-set-build.mjs 接口

**调用**：`node agent/skills/ui-demo/scripts/page-set-build.mjs <src-dir> <out-set-dir>`；缺参报用法并 exit 1，`src` 须为已存在目录且 `src !== out`。

**范围**：

- 只读 `<src>/pages.mjs`、`<src>/parts/{head.html,common.css,nav.html,index.html}`、`<src>/pages/<file>.body.html` 与可选 `pages/<file>.css`。
- 只写 `<out>/index.html` 与 `<out>/<file>`（`<out>` 自动创建）；不删文件、不写非 HTML、不碰目录外。
- 仅 import `node:fs`、`node:path`、`node:url`；无行数上限。

**占位符**（单遍替换，替换值不再展开；未声明的原样保留）：

| 占位符 | 入口 `index.html` / 产品页 |
| --- | --- |
| `{{TITLE}}` | `页面地图 · 页套 <slug>` / `<title> · 页套 <slug>` |
| `{{SET}}` | 约束条整句：入口「变更 · 页套 · 共 N 页 · 集档 · 生成时间 · 「界面演示，非最终实现」」；页「变更 · 页套 · 页 <title>（i/N） · 分档 · 生成时间 · 同尾」 |
| `{{PAGE_NO}}` / `{{PAGE_TOTAL}}` | `1` / `N`，产品页 `i` / `N` |
| `{{GRADE}}` | `SET.grade` / 该页 `grade` |
| `{{NAV_ITEMS}}` | 空串 / 导航锚串（含 `aria-current`） |
| `{{STYLE}}` | `parts/common.css` 全文（去尾空白） |
| `{{PAGE_CSS}}` | 空串 / `pages/<file>.css` 全文，缺省空串 |
| `{{INDEX_ROWS}}` | 六列表格行 / 空串 |
| `{{OPTIONS}}` | 第 1 处 A、第 2 处起 B / 不替换（产品页别放） |

- `N` = 产品页数，不含 `index.html`；`built N pages` 同义。
- **fail-closed**：SET 字段非空、PAGES 非空、file 唯一且安全、title 非空、states 合法、body 存在、逐页 css 不含 `</style`；错误走 stderr（前缀 `page-set-build:`）并 exit 1。
- **幂等**：同源连跑两次逐字节相同；**输出** `built N pages -> <out>`，接着跑 §6 的 check.sh。

## 5. 逐页 css 槽与 token 提升

- **槽位**：`pages/<file>.css` 可选，存在即注入 `{{PAGE_CSS}}`；位置在 `parts/head.html` 的 `<style>` 内、`{{STYLE}}` 之后——同级选择器后者生效，逐页差异不必抬优先级。
- **槽只放页面类**：列宽、断点、局部布局放这里；不要写 `:root{…}`、`#dir-…{…}`，也不要新声明 `--token`（新 token 属全局设计计划）。
- **token 单源**：全站唯一 token 块是 `parts/common.css` 里的 `:root{…}`，由 `{{STYLE}}` 展开进每页，故天生全等。写成**单行块**：check.sh 用 `:root\{[^}]*\}` 取整块原文比对，换行或块内 `}` 会取错。
- **L3 方向 token 提升**：方向选定后，把该方向 `#dir-a{…}` 的变量提升进 `:root{…}`，并保留 `#dir-<x>{…}` 作用域块（同样写进 `common.css`，让每页含同一份）。方向内的逐页差异只放页面类/逐页槽，不得再分叉 token。
- **手写兜底**：不走 build 时，从最终页逐字复制 `:root{…}`（L3 另复制 `#dir-<x>{…}`）到每个新页，改一个字节都算漂移；核对仍走 page-set.md §7 命令卡。

## 6. 运行、验证与降级

```bash
node agent/skills/ui-demo/scripts/page-set-build.mjs <page-set-src> <demos 根>/<slug>
bash agent/skills/ui-demo/scripts/page-set-check.sh <demos 根>/<slug>
```

- **输出目录名 = `SET.slug`**：check.sh 取套目录 basename 当 slug，逐文件断言含该串；名字不符 → `BAR` 全红。
- **成功判据**：`built N pages -> …` 与 `OK N pages` 的 N 相等，且等于入口「共 N 页」；断言明细与 chrome 序列见 [page-set.md](page-set.md) §7，不重复。
- **失败回源**：build 报错按 stderr 修 `pages.mjs`/`parts/`/`pages/`；check.sh 报 `NOINDEX/NONHTML/SIZE/BAR/DEAD/LINKOUT/ANCHOR/ORPHAN/TOKEN` 同样修源重跑。**产物不手改**——下次构建覆盖，源与产物从此漂移。
- **重建不删文件**：从 PAGES 删掉的页，旧 HTML 仍留在输出目录（build 不删）；改页表后先清该目录再构建，否则 `ORPHAN`。
- **落档**：只复制 `demos/<slug>/`；`page-set-src/`、截图、临时输出都不进 `demos/`。

**降级**

| 缺失 / 失败 | 做法 |
| --- | --- |
| 无 node | 退回手写页套（形态照 page-set.md），check.sh 仍可用 |
| build 修不好 | 改手写交付；删半成品输出目录，别让残留触发 `ORPHAN`/`NONHTML` |
| check.sh 不通过 | 不能交用户；按 token 修源重跑，或按上两行降级并留痕 |
| chrome-shared MCP 不可用 | 按 page-set.md §7 降级并声明「未做渲染自检」 |

## 7. 反模式

| 反模式 | 后果 | 正确做法 |
| --- | --- | --- |
| `page-set-src/`、`parts/` 放进 `demos/` | `NONHTML` 报错，脚手架误入库 | 源在 `demos/` 之外，落档只复制产物 |
| 逐页各写一份计划、各改一遍 token | token 漂移，`TOKEN … :root <sha>` | 一份计划（[design-wiring.md](design-wiring.md) 多页条）、`common.css` 单源 |
| 在逐页槽里定义 token / `:root` / `#dir-x` | `TOKEN … multi` 或 sha 不等 | 槽只放页面类；新 token 回全局 |
| 手改 `demos/<slug>/` 的 HTML | 下次构建被覆盖，源与产物漂移 | 改源重跑 |
| 把 build 当交付物、引用 `page-set-src/` | 交付形态不是源，源不入库 | 交付 = `demos/<slug>/` 的 HTML |
| parts 里手写兄弟页链接 / 导航 | 漏页、死链、缺 `aria-current` | 用 `{{NAV_ITEMS}}`，由 PAGES 生成 |
