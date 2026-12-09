# 代码级设计（阶段 1.7 · rev2）——add-ui-demo-multi-page-output：ui-demo 多页页套（scripts 外置 + 双 refs）

> **ROUTE-ACK**：系统提示「powered by the **deepseek-flash** model」= 映射文件 `dsh/spec-workflow.yaml:27-30` 的 `design` 键 `provider: deepseek-official / model: deepseek-flash`，一致，未停手。provider 系统提示未披露，仅模型可自证。
> **writer skill 回执**：已按名加载 **`writing-skills`**（`/home/docker/.agents/skills/writing-skills/SKILL.md` 实体存在、`skill` 工具返回正文成功）。栈识别：触达面全部为 markdown 技能文档、shell/JS 工具脚本与 OpenSpec 工件、零应用代码 → 纯文档/技能类默认命中。其 Iron Law（`SKILL.md:374-377`）、重参考外置（`:84-91`，**reusable tools 另立文件**）、frontmatter 两键（`:97`）、description 只写触发条件（`:100`）为本次设计硬约束。
> **基线**：dotfiles 根仓 `master@fbb87d9`；`openspec --version` = 2.1.1；`openspec validate --all --strict` = **8 passed / 0 failed**；无活跃变更。实测码点：`SKILL.md` 5 967、`html-recipe.md` 6 976、`design-wiring.md` 3 597、`chart-design.md` 5 884、`spec-plan/refs/planning.md` 7 749、`spec-plan/SKILL.md` 8 127、`spec-workflow/SKILL.md` 7 225；`SKILL.md:3` description **整行 249 / 值 236**。
> **rev2 依据**：1.72 质疑裁决（用户两项裁定）——A1 **组合方案**：外置 `scripts/{page-set-check.sh,page-set-build.mjs}` **加**拆 `refs/page-set.md` 主体 + `refs/assembly.md` 拼装施工法；Q1 裁定 **b**：`planning.md:77` 加页套 `index.html` 条件断言。A2–A10 修正、B2/B4 记录级顺手修、B1/B3/B5/B6 遗留风险，均已并入本文。
> **继承边界（不重开）**：`diff-matrix.md` 第六节 10 条采定结论原样继承——子目录页套、清单 + A/B 对比台、refs 附可选拼装配方、软提示不设数字、R3 不 MODIFIED、`.tabs a:target` 另案、nginx 不做、description 不动、落档整目录复制；**「spec-plan 零改动」改述为「仅 `planning.md:77` 一处条件断言」**。本文只做代码级落位。
> **本文行号口径**：均为改动前 `master@fbb87d9` 的行号；`SKILL.md` 多处编辑必须**按当前行号从大到小**执行，删行后旧行号失效。

## 修订记录（rev2，按 1.72 裁决）

| 项 | 处置 | 落点 |
| --- | --- | --- |
| **A1（翻案级）** | 外置 `scripts/page-set-check.sh` + `scripts/page-set-build.mjs`；refs 拆 `page-set.md`（形态/入口/自检/反模式）+ `assembly.md`（拼装施工法） | ①#1–#4；③3.1/3.5/3.6；⑤组 2/3 |
| **Q1 / A6** | 裁定 b：`planning.md:77` 加条件断言「`demos/` 下存在子目录（页套）则 `test -f <子目录>/index.html` 退出码 0」；Q1 结案 | ①#7；③3.9；⑤4.3；⑥「待决：无」 |
| **A2** | description 断言口径改为**值 236**（整行 249），四处同步 | ①#5；③3.2；⑤4.1；⑥假设 6 |
| **A3** | L3 铺页后选定方向 token **提升 `:root`** 并保留 `#dir-x` 作用域块；命令卡断言 `:root` 与 `#dir-x` 双块 | ③3.1 §3-S5；③3.5 TOKEN；④D13；⑤5.1 |
| **A4** | tell 边界：入口页**整页**（页面地图与对比台）与页间导航属演示机制；token 共用一份计划、布局概念**逐页各一句** | ③3.3；④D17 |
| **A5** | parts 加**可选逐页 css 槽**；`nav.html` 定为外壳模板、`{{NAV_ITEMS}}` 由 `PAGES` 生成 `aria-current`；build 脚本外置后**取消行数上限** | ③3.6；④D18；⑤5.2 |
| **A7** | 对比台 pane 宽 ≈580 px，两 pane 无横向滚动进 chrome 核对 | ③3.7；⑤6.1；④D19 |
| **A8** | RED/GREEN 形态改**三态**（单文件/平铺多文件/页套）+ `demos` 根平铺 HTML 数断言；停手规则改「合规页套」；反模式加「多页拆成多个平铺单页」 | ③3.1 §8；⑤1.1/7.1；④D20 |
| **A9** | `design-wiring.md:57/:88`「单文件」→「每文件」（Δ0）；`html-recipe.md:150` 仍写「单文件」、`.tabs a:target` 缺陷记遗留风险，不改 | ③3.3；④D21；⑥遗留 B3 |
| **A10** | 单页 GREEN 加宿主路径字段 `file:///data/tmp/...`；E4 补「落档后三端同路径」，E5/E7 等量腾挪保 SKILL 5 967 | ③3.2；⑤4.1/7.1；④D22 |
| **B2** | §2 补「同 slug 双形态互斥」；L3 方向选定后删方向选择单文件再建页套 | ③3.1 §2；④D9 |
| **B4** | ADDED 与命令卡统一为「**页套目录**内无 HTML 以外文件」；整个 `demos/` 的非 HTML 入库纪律留在 page-set §2 工作流说明 | ③3.4/③3.5；④D14 |
| **B1/B3/B5/B6** | 作为遗留风险记录，不再当未决项 | ⑥「遗留风险」 |

---

## ① 触达面清单

**所属仓：`/home/xuqinqin/develop/dotfiles`（dotfiles 根仓，单仓）**；不触达任何子仓、不触达 `company/job`、不触达 `dsh/` 配置。`/tmp` 证据不是仓、不入库。

| # | 路径（所属仓） | 动作 | 改动意图 | 关键改动点（改动前 → 改动后） | 码点 / 预算 |
| --- | --- | --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/scripts/page-set-check.sh`（dotfiles 根仓） | **新建** | 页套集级静态断言的可复用工具；从 refs 外置解决预算 | 无既有行号。`#!/usr/bin/env bash`、`set -u`；CLI `bash scripts/page-set-check.sh demos/<slug>`；输出 token `NOINDEX/NONHTML/SIZE/BAR/DEAD/LINKOUT/ANCHOR/ORPHAN/TOKEN` + `OK <n> pages`；仅 bash/coreutils；无行数上限；单文件 ≤7 000 字符 | 0 → 目标 **4 000**，硬线 **≤7 000** |
| 2 | `agent/skills/ui-demo/scripts/page-set-build.mjs`（dotfiles 根仓） | **新建** | 可选拼装器：`pages.mjs` + `parts/` + `pages/` → 页套 HTML；外置取消行数上限 | 无既有行号。`#!/usr/bin/env node`；CLI `node scripts/page-set-build.mjs <src-dir> <out-set-dir>`；只读 `pages.mjs/parts/pages`，只写 `<out>/index.html` 与 `<out>/<page>.html`；仅 `node:fs`/`node:path`/`node:url`；生成 `{{NAV_ITEMS}}`（含 `aria-current`）与可选逐页 css 槽；无行数上限；单文件 ≤7 000 字符 | 0 → 目标 **3 500**，硬线 **≤7 000** |
| 3 | `agent/skills/ui-demo/refs/page-set.md`（dotfiles 根仓） | **新建** | 页套形态、入口、页壳、自检、反模式；**不写命令卡脚本与 build 细节** | 无既有行号。H1 + 2 blockquote + **8 个 H2**（§1 判据/§2 目录命名与同 slug 互斥/§3 S1–S5含 token 提升/§4 入口与对比台/§5 页壳与 NAV_ITEMS/§6 共享样式与拼装入口/§7 自检与命令卡调用/§8 反模式确认留痕）；§6 只指引 assembly.md；§7 只给 `bash scripts/page-set-check.sh` 调用 + 断言表 + chrome 序列 | 0 → 目标 **4 800**，硬线 **≤7 000** |
| 4 | `agent/skills/ui-demo/refs/assembly.md`（dotfiles 根仓） | **新建** | 拼装施工法：目录、`PAGES`/`NAV_ITEMS`、build 接口、逐页 css 槽、降级 | 无既有行号。H1 + 2 blockquote + **7 个 H2**（§1 何时拼装/§2 目录与脚手架/§3 PAGES+NAV_ITEMS/§4 build.mjs 接口/§5 逐页 css 与 token 提升/§6 运行验证降级/§7 反模式）；不写页套形态规则（在 page-set.md） | 0 → 目标 **3 700**，硬线 **≤7 000** |
| 5 | `agent/skills/ui-demo/SKILL.md`（dotfiles 根仓） | 修改 | 最小接线 + 逐文件契约 + 预算净零腾挪 | `:46` 后「页面数单列」；`:61` 后页套双形态；`:65` 契约 1「单文件」→「逐文件」+套内链接例外；`:66` 契约 2「单文件」→「每文件」；`:73-79` 预览压两条通式并补「落档后三端同路径」；`:90` 补「页套先跑集级静态断言」；删 `:112`/`:113` 两条重复错误行；`:120` 补 `page-set.md` 指针 | 5 967 → **5 967（Δ0，余 33）**；description 值 236（整行 249）、C1 仍 799 |
| 6 | `agent/skills/ui-demo/refs/design-wiring.md`（dotfiles 根仓） | 修改 | §3 补页面数轴与 tell 边界；`单文件`→`每文件` | `:64` 后插「多页页套」bullet（token 同源、布局逐页各一句；入口整页 + 导航属演示机制；`<main>` 边界只用于产品页）；`:57`/`:88` 各一处「单文件」→「每文件」（Δ0） | 3 597 → **3 738（+141，余 3 262）** |
| 7 | `agent/skills/spec-plan/refs/planning.md`（dotfiles 根仓） | 修改 | Q1-b：页套落档 `index.html` 条件断言 | `:77` 落档断言句在「demos 非空」后插入：`；若 \`demos/\` 下存在子目录（页套），则 \`test -f <子目录>/index.html\` 退出码 0`；其余 spec-plan 文件零改动 | 7 749 → **7 806（+57，余 386）** |
| 8 | `openspec/changes/add-ui-demo-multi-page-output/specs/ui-demo/spec.md`（dotfiles 根仓） | **新建**（阶段 2 落档） | spec delta：ADD 1 + MOD 2 | `# Spec Delta`；**ADDED「多页面演示（页套）」正文 493 + 5 scenario**；**MODIFIED「界面演示产物规范」正文 491 + 主规格 4 scenario 逐字**；**MODIFIED「ui-demo 入口与资源预算」正文 494 + 主规格 3 scenario（仅「重参考按需读取」THEN 加 page-set 与 assembly）**；不写 `## Purpose`；R3 **不出现** | 493 / 491 / 494，均 ≤500；delta scenario 12；主规格归档后 8 req / 33 scenario |
| 9 | `openspec/changes/add-ui-demo-multi-page-output/{proposal,design,tasks}.md` + `.openspec.yaml` + `{code-design.md,diff-matrix.md}` 副本（dotfiles 根仓） | **新建**（阶段 2 落档） | 落档工件与材料副本 | `design.md` 逐条承载本文六字段并写栈识别结论；`tasks.md` 用 ⑤ 的 **8 组 15 任务**编号；副本按 `planning.md:66` 复制 | 不占本次预算；`validate --strict` 9 passed |
| 10 | `/tmp/spec-flow/add-ui-demo-multi-page-output/{red-baseline.md,fixtures/**,green-baseline.md,render-log.md,base-git.diff,shots/**}`（**仓外 /tmp 证据**） | **新建**（不入库） | RED/GREEN 三态证据、1 好 3 坏 fixtures、build-src、渲染截图、git 基线 | fixtures 树见 ③3.8；RED/GREEN 记录见 ⑤；截图仅落 `shots/`，不得进 `demos/` | 无仓内预算 |

**不触达（显式列出，防误改）**

| 路径 | 理由 |
| --- | --- |
| `openspec/specs/ui-demo/spec.md`（主规格） | 只由 `openspec archive` 经 delta 同步；`:35`/`:131` 仅作 MODIFIED 比对基线 |
| `agent/skills/ui-demo/refs/html-recipe.md` | 6 976/7 000，余 24；`:49` `.tabs a:target` 缺陷另案；`:150` 仍写「单文件 ≤100 000」记遗留风险 B3，不改 |
| `agent/skills/ui-demo/refs/chart-design.md` | 图表页可进 iframe（C6），不重开 |
| `agent/skills/spec-plan/**` 除 `refs/planning.md:77`、`agent/skills/spec-workflow/**`、`dsh/spec-workflow.yaml` | 仅 planning.md:77 一处条件断言；其余零改动；`dsh/spec-workflow.yaml` 本就脏，基线相对 |
| `openspec/specs/spec-plan/**`、`openspec/specs/spec-workflow/**` | 无 delta |
| `description`（`SKILL.md:3`） | 采定结论不动；值 236、整行 249 |
| `demos/`（本变更自身） | 1.75 预判未触发（C1 不成立：技能文档工程）；不建 `demos/` |
| nginx / 本地 server / `.tabs a:target` 全局修复 | 采定另案/不做 |
| `/home/xuqinqin/develop/company/job/**`、其他仓 | 与本次变更无关 |

---

## ② 证据锚

### A. 入口 `agent/skills/ui-demo/SKILL.md`（本次主战场）

- `SKILL.md:1-4`——frontmatter 恰 `name`/`description` 两键；`:3` description **值 236**（整行 249）、`Use when` 开头、三入口名齐备。**不改**。
- `SKILL.md:43`——L2「每个状态一屏（同页多 section 或 tab 切换）」；`:44`——L3「单文件内……以顶部 tab 切换为主」。**不改**，多页规则另立 `:46` 后的 bullet。
- `SKILL.md:46`——「L2/L3 同时命中 → 按 L3 交付」是产出分级最后一条 bullet，插入点。
- `SKILL.md:52-61`——路径矩阵四行产物位一律 `demos/<slug>.html`；`:61` slug 规则只给 `-l1/-l2/-l3` 后缀，无页间导航/入口。→ 补双形态注，不改四行。
- `SKILL.md:65`——HTML 契约 1「单文件自包含」221 码点；`:66`——契约 2「单文件 ≤100 000 字节」。→ 改「逐文件」「每文件」并在契约 1 末尾补套内链接例外。
- `SKILL.md:68`——契约 4 约束条字段（变更名/分档/生成时间/「界面演示，非最终实现」）；页套入口与页壳在此字段集上扩展「页套 slug / 共 N 页 / 页 i/N」。
- `SKILL.md:73-79`——预览四条路径 + nginx 扩展位，共 456 码点，与路径矩阵重复；主要腾挪点。
- `SKILL.md:90`——「多 tab / 多状态逐一切换各验一次」；页套补「逐页各验 + 集级静态断言」，明确控制台不能替代（C4）。
- `SKILL.md:92`——「演示 HTML 落库、截图不落库」；补「截图与脚手架落 `demos/` 之外」。
- `SKILL.md:106-116`——常见错误表 7 行；`:112` base64 行与契约 2 重复（80 码点）、`:113` localStorage 行与契约 5/`html-recipe.md:139-150` 重复（88 码点），删除两行，信息在 refs 可达。
- `SKILL.md:120`——按需读取单行 259 码点；唯一写页前读取指令，补 `page-set.md` 指针（assembly 由 page-set §6 指引，见 D17）。

### B. 配方 `agent/skills/ui-demo/refs/html-recipe.md`（只读模板源）

- `html-recipe.md:19-67`——自包含骨架：`:root` 块、`body`、`.bar`、`.wrap`、`.card`、`.btn`、`.tabs`；页套页壳从这里继承。
- `html-recipe.md:34`——`.bar{position:sticky;top:0;z-index:9}`；`:target` 锚点必须配 `scroll-margin-top`。
- `html-recipe.md:49`——`.tabs a:target{…}` 高亮规则；因 `:target` 命中 section 而非 tab 链接，当前态永不高亮（B 线实测 E4）。本变更**不改此文件**；page-set.md §5 用 `body:has(#s-x:target) .tabs a[href="#s-x"]` 在页套模板内写对。
- `html-recipe.md:92-99`——L2 模板：`.tabs` 锚点 + 每状态 `<section class="card" id="s-…">` 竖排；页套状态沿用此形状。
- `html-recipe.md:139-150`——零外链清单 10 条；`:150` 仍写「单文件 ≤100 000 字节」，本次不改，记 B3 遗留。

### C. 设计接线 `agent/skills/ui-demo/refs/design-wiring.md`

- `design-wiring.md:57`——「零外链、JS ≤50 行、单文件 ≤100 000 字节」；`:88`——「不为审美破零外链、≤50 行 JS、单文件 ≤100 000 字节」。→ A9：两处「单文件」→「每文件」（Δ0）。
- `design-wiring.md:60-64`——§3 现状只有「L1/L2 一份、L3 每方向一份、作用域挂载点」三轴，无页面数轴；`:64` 后补 bullet。
- `design-wiring.md:65`——方向 token 挂 `#dir-a`/`#dir-b`，`:root` 保留全局默认；这是 A3「token 提升」的事实来源。
- `design-wiring.md:84`——tell 复查范围 = `<main>` 内设计内容；A4 补「入口页整页 + 页间导航属演示机制」，边界只用于产品页。

### D. 规格主文件与校验器

- `openspec/specs/ui-demo/spec.md:35`——R2 正文 **481** + 4 scenario（`:37-55`）；MODIFIED 必须整块携带这 4 个 scenario 名。
- `openspec/specs/ui-demo/spec.md:131`——R6 正文 **415** + 3 scenario（`:133-146`）；refs 枚举加 `page-set.md`/`assembly.md`，scripts 外置句。
- `openspec/specs/ui-demo/spec.md:138-141`——「重参考按需读取」scenario 现文：design-wiring → html-recipe → 图表时 chart-design；补「多页面 page-set；需拼装再 assembly」。
- `openspec/specs/ui-demo/spec.md:57-79`——R3 自检与确认；**本次不 MODIFIED**（B5 裁定：集级自检归 ADDED 块）。
- `openspec/specs/ui-demo/spec.md:148-175`——「图表设计接线」是「ADDED 独立 requirement + 最小接线」的既有体例。
- `/usr/local/lib/node_modules/@fission-ai/openspec/dist/core/validation/constants.js:9`——`MAX_REQUIREMENT_TEXT_LENGTH = 500`；`validator.js:678-690`——MODIFIED 仅当 `next.length > 500 && next.length > current.length` 才告警；`validator.js:928`——`extractRequirementText` 只取正文（至首个 `#### Scenario:` 前）。→ 493/491/494 均在线内。
- `openspec/changes/archive/2026-12-08-add-ui-demo-chart-chapter/specs/ui-demo/spec.md:1-2`——delta 体例；同 change `tasks.md:11`——码点断言用 `[...s].length`，不手写数字。

### E. 落档、任务契约与工具链

- `agent/skills/spec-plan/refs/planning.md:58`——两处硬编码 `demos/<slug>.html`；`:66`——`demos/` **整目录复制**；`:77`——落档断言现仅 `test -d demos && test -n "$(ls -A demos/)"`。→ **Q1-b 只改 `:77` 一处**。
- `agent/skills/spec-plan/refs/planning.md:67-74`——`tasks.md` 执行批次契约：`## N.` 组间串行、组内不写同一文件/目录、每任务引用触达#、验证句第三方可核对、单组 ≤ `parallelism`。
- `agent/skills/spec-plan/refs/planning.md:20`——纯文档/技能类默认 `writing-skills`；`:29`——触达面逐文件路径（注明所属仓）；`:44`——回执六字段核对。
- `tools/spec-check/lib/artifacts.mjs:193`——`demos` 只记录 `fs.existsSync(dir/demos)`；这是「有页无入口」抓不到的旁证。
- `dsh/spec-workflow.yaml:27-30`——`design` 路由；`:51`——`parallelism: 8`（本设计每组 ≤3 任务）。
- `openspec/changes/archive/2026-12-08-add-ui-demo-chart-chapter/tasks.md:11`——预算/结构断言单行 `node -e` 的体例；`:29`——R1：断言字面串须程序化自权威文件提取。
- `/home/docker/.agents/skills/writing-skills/SKILL.md:84-91`——「Separate files for: Heavy reference / Reusable tools」；`:374-377`——Iron Law；`:97`——frontmatter 1024 字符上限；`:100`——description 只写触发条件。→ scripts 外置、双 refs、RED 先行、description 不动。

### F. scripts 先例与运行环境

- `agent/skills/smoke-testing-local-env/scripts/recon.sh:1-157`——仓内 scripts 先例（157 行 / 5 793 B），证明 skill bundle 可携带可执行工具；另有 `agent/skills/pptx/scripts/`、`agent/skills/reviewing-deliverables/scripts/` 两处目录先例。
- `/tmp/ui-demos/job-atlas-demo/build.mjs:1-39`——39 行 / 1 990 B、仅 `node:fs` 的 parts 占位替换脚本；`parts/common.css` 14 812 码点；`a/trend.html:294-295` 用 radio `:checked` 切状态（不可 URL 深链）。→ 拼装法可行，但先例不是合格 good fixture（见 ④D5）。
- `line-b.md:33-42`——C1–C8 浏览器探针：`file://` iframe 同目录可渲染；`#锚点` 可深链 `:target`；radio `:checked` 不可深链；缺失 iframe 目标**零控制台 error**（死链必须静态断言）；父页不能访问 iframe 文档（定高内滚）；图表页 iframe 内可出图。→ 命令卡必做、对比台定高、半宽标注。
- 本机 `node --version` = v26.13.1（B6 实测）；`python3` 可用（本设计计数用）；`bash`/GNU coreutils 可用。`/home/docker/.agents/skills/ui-demo` 软链指向本仓（`readlink` 实测），改动即时生效，无需 skctl 重装。

---

## ③ 接口与数据形状

### 3.1 双 refs 的章节与预算

#### 3.1.1 `refs/page-set.md`（H1 + 2 blockquote + 8 H2；目标 4 800，≤7 000）

**H1**：`# 多页页套（ui-demo · refs）`

**两条 blockquote**：消费时机（判定命中且独立页面 ≥2、写页前读；主会话 inline）；权威关系（与 `SKILL.md` 同等权威，冲突以演示契约为准）。

| § | 标题（逐字） | 内容形状 | 目标 cp |
| --- | --- | --- | --- |
| 1 | `## 1. 适用判据与边界` | 页面 = 独立入口/路由；同页状态、L3 方向、向导分步不算页；≥2 页套、1 页平铺；入口 ≠ 产品首页；软规模（一轮看完、关键页先出、未出图标清单） | 350 |
| 2 | `## 2. 目录、命名与并存` | `demos/<slug>/{index.html,<page>.html}`；`index` 保留字；slug/page kebab；L3 `dir-a/`；单页 `demos/<slug>.html`；**同 slug 双形态互斥**（`<slug>.html` 与 `<slug>/` 不得并存；L3 选定后删方向选择单文件再建套）；一套一 slug、可多套；链接域闭合；`demos/` 落库前非 HTML 不入 | 450 |
| 3 | `## 3. 集级规则 S1–S5` | S1 每页逐条守 7 条契约；S2 入口 ↔ 各页双向全；S3 链接不出套、相对路径；S4 状态 `:target` + `scroll-margin-top`、禁 radio；**S5 token**：非 L3 全页一个 `:root` 全等；L3 选定方向后方向 token 提升为全页 `:root`，并保留 `#dir-x` 作用域块全等 | 650 |
| 4 | `## 4. 入口页（清单 + A/B 对比台）` | 约束条字段、页面地图表六列、两下拉两 iframe、定高内滚、半宽标注、**pane 宽 ≈580 px 不横向滚动**、`<noscript>` 退化、入口专属变量不进 `:root`、JS ≤15 行 | 1 000 |
| 5 | `## 5. 页壳与页间导航` | 页 bar（页 i/N）、`.pgn` 导航（`← 总览` + 兄弟页 + `aria-current`，由 `{{NAV_ITEMS}}` 生成）、`<main>`、状态 section、产品内真链接、`:has` 状态 tab 高亮 | 500 |
| 6 | `## 6. 共享样式与拼装入口` | 契约只认交付形态；**≥3 页或预期多轮改稿 → 读 `assembly.md`**；≤2 页可手写；脚手架在 `demos/` 之外；无 node 退回手写；只改 parts、产物不手改 | 400 |
| 7 | `## 7. 自检与命令卡` | 调用 `bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>`；9 类断言表 + 输出 token；静态卡先于 chrome-shared；逐页截图序列 + pane 无横滚；落档前/后 `index.html` 断言；C4 反证 | 1 200 |
| 8 | `## 8. 反模式、确认与留痕` | 反模式表（含「多页拆成多个平铺单页」「同 slug 双形态」「入口当产品首页」「预载全部 iframe」）；1.75 附录页清单；按页反馈；未出图清单 | 400 |

**验收断言**：`head -1` 逐字等于 H1；`grep -c '^## '` = 8；`grep -c '^# '` = 1；`grep -c '/home/'` = 0；`grep -c '#!/usr/bin/env bash'` = 0（脚本不在 ref 内）；`[...s].length ∈ [3500,7000]`。

#### 3.1.2 `refs/assembly.md`（H1 + 2 blockquote + 7 H2；目标 3 700，≤7 000）

**H1**：`# 页套拼装（ui-demo · refs）`

**两条 blockquote**：消费时机（**仅当选择拼装**，由 page-set.md §6 指引，不默认加载）；权威关系（与 page-set.md 同等权威，冲突以演示契约为准）。

| § | 标题（逐字） | 内容形状 | 目标 cp |
| --- | --- | --- | --- |
| 1 | `## 1. 何时拼装` | ≥3 页或多轮改稿默认；≤2 页可手写；无 node 退回手写；契约只认交付物；拼装不改变逐页自包含 | 300 |
| 2 | `## 2. 目录与脚手架` | `page-set-src/` 在 `demos/` 之外；`parts/{head.html,common.css,nav.html,index.html}`、`pages/<file>.body.html`、可选 `pages/<file>.css`、`pages.mjs`；脚手架不入库 | 500 |
| 3 | `## 3. PAGES / NAV_ITEMS 数据形状` | `SET` 与 `PAGES` 的字段；`{{NAV_ITEMS}}` 生成 `aria-current`；入口行/对比选项由 PAGES 生成；逐页状态 `{id,label}` | 700 |
| 4 | `## 4. page-set-build.mjs 接口` | CLI 两参；只读/只写范围；占位符表；无行数上限；仅 fs/path/url；幂等、不删；输出 `built N pages -> …` | 800 |
| 5 | `## 5. 逐页 css 槽与 token 提升` | 可选 `pages/<file>.css` → `{{PAGE_CSS}}`（仍在 `<style>` 内）；`:root` 单源；L3 方向 token 提升规则；手写复制 | 600 |
| 6 | `## 6. 运行、验证与降级` | `node scripts/page-set-build.mjs <src> <out>` → `bash scripts/page-set-check.sh <out>`；失败回手写；产物不手改 | 500 |
| 7 | `## 7. 反模式` | parts 进 demos、逐页各写计划、token 分叉、手改产物、把 build 当交付物 | 300 |

**验收断言**：H1 逐字；`grep -c '^## '` = 7；`grep -c '^# '` = 1；`grep -c '/home/'` = 0；`[...s].length ∈ [3000,7000]`。

### 3.2 `SKILL.md` 逐处替换（净 Δ0，终态 5 967）

> **编辑顺序（从大到小）**：`:120` → `:113` → `:112` → `:90` → `:73-79` → `:66` → `:65` → `:61` → `:46`。删除行后不再引用旧行号。

| 代号 | 位置（改前） | 旧文（锚点） | 新文（逐字） | Δ |
| --- | --- | --- | --- | --- |
| E1 | `:46` 后插入 | `- **L2/L3 同时命中 → 按 L3 交付**：…` | `- **页面数单列**：≥2 个独立页面（各有独立入口或路由）产出页套（每页一文件）；档按页判定、入口取套内最高档，同页状态与 L3 方向不计页数。细则见 [refs/page-set.md](refs/page-set.md)。` | +116 |
| E2 | `:61` 行末追加 | `…同变更多档用 -l1/-l2/-l3 后缀。` | `…后缀。多页页套：上表 `<slug>.html` 换成 `<slug>/index.html` + `<slug>/<page>.html`；L3×多页在套内按方向分子目录，方向选择阶段仍单文件。` | +95 |
| E3a | `:65` | `1. **单文件自包含**` | `1. **逐文件自包含**` | 0 |
| E3b | `:66` | `单文件 **≤100 000 字节**` | `每文件 **≤100 000 字节**` | 0 |
| E3c | `:65` 行末追加 | `其余外链照禁。` | `其余外链照禁；套内相对链接与同目录 iframe 不计外链。` | +23 |
| E4 | `:73-79` 整段替换 | 预览四条路径 + nginx 行 | 下方 E4 代码块（含 A10「落档后三端同路径」） | −197 |
| E5 | `:90` 行末追加 | `…多 tab / 多状态逐一切换各验一次。` | `…各验一次。页套先跑集级静态断言（链接互达 / 锚点 / token 一致 / 每文件体积），再逐页各验一次；控制台零 error 不能替代。` | +64 |
| E6a | `:112` 整行删除 | `| 把 base64 大图内联 | … |` | （空） | −81 |
| E6b | `:113` 整行删除 | `| 用 localStorage/fetch 造数据 | … |` | （空） | −89 |
| E7 | `:120` 行末追加 | `**含图表时再读 …**。读入后与本文同等权威。` | `**含图表时再读 …**；**多页面时再读 [refs/page-set.md](refs/page-set.md)**：页套判据、入口与对比台、命令卡、拼装指引。读入后与本文同等权威。` | +69 |

**E4 替换后的整段（逐字，A10）**

```markdown
**预览（file:// 直开）**

- 容器自检用生成期路径（`file:///tmp/...`）；宿主打开把 `/tmp` 换成 `/data/tmp`（容器 `/tmp` ≡ 宿主 `/data/tmp`）；单页用 `.../demos/<slug>.html`，页套用 `.../demos/<slug>/index.html`（入口即交付链接）；落档后三端同路径。
- `/plan` 与落档后路径见上表；nginx 统一入口不在本能力内，仅留扩展位；截图与脚手架落 `demos/` 之外。
```

- 合计：+116 +95 +0 +0 +23 −197 +64 −81 −89 +69 = **0** → 5 967。终态 **description 值 236（整行 249）**、`C1` 下标 799、frontmatter 仍两键。
- E6a/E6b 删掉的两条信息在 `html-recipe.md:139-150` 与契约 2/5 仍有等价约束；删的是重复行。
- E7 不直指 `assembly.md`：assembly 只在选择拼装时需要，由 `page-set.md §6` 二次指引（D17）；E7 的 `refs/page-set.md` 计数仍 =2。

### 3.3 `design-wiring.md` 修订（A4 + A9；终态 3 738，+141）

**A9 两处一词替换（Δ0）**：
- `:57` `3. 零外链、JS ≤50 行、单文件 ≤100 000 字节` → `3. 零外链、JS ≤50 行、每文件 ≤100 000 字节`。
- `:88` `不为审美破零外链、≤50 行 JS、单文件 ≤100 000 字节` → `不为审美破零外链、≤50 行 JS、每文件 ≤100 000 字节`。

**A4 在 `:64` 后插入的 bullet（逐字）**：

```markdown
- **多页页套**：L1/L2 整套共用一份计划（token 同源、布局概念逐页各一句；入口与页壳不另做设计）；L3×多页在方向选定后沿用该方向计划铺页。入口页整页（页面地图与对比台）与页间导航属演示机制，不在 tell 复查范围；§4 的 `<main>` 边界只用于产品页。
```

验收：`grep -c '多页页套'` = 1；`grep -c '单文件'` = 0；`grep -c '每文件'` = 2；`[...s].length = 3738`（回执记录；断言 ≤7 000）。

### 3.4 规格 delta（阶段 2 落档；ADDED 493 / R2 491 / R6 494）

**文件形状**：`# Spec Delta` + `## ADDED Requirements` + `## MODIFIED Requirements`；不写 `## Purpose`；R3 不出现。

**ADDED 块**

`### Requirement: 多页面演示（页套）`

正文（**493** 码点，逐字；B4 已统一为「页套目录内」）：

```text
变更含≥2 个独立页面（各有入口/路由）时，演示 SHALL 产出页套 `demos/<slug>/`：`index.html` + 每页一个自包含 HTML；单页 SHALL 维持 `demos/<slug>.html` 平铺。每页 SHALL 逐条满足「产物规范」，页间与入口 iframe 只用套内相对链接。入口页 SHALL 提供页面清单（页名、路由、档位、状态深链、确认点）与 A/B 对比台（两栏 iframe、定高内滚、半宽形态标注）；JS 不可用 SHALL 退化为纯清单。页内多状态 SHALL 用可 URL 寻址的 `:target` 锚点且不计页面数；L3 方向选择阶段 SHALL 保持单文件，选定后 SHALL 在套内按方向子目录补齐。交用户前 SHALL 做集级断言：入口与各页双向链接无死链/孤儿、同方向逐页 `:root` token 一致、约束条字段齐全、每文件自包含且 ≤100 000 字节、页套目录内无 HTML 以外文件；控制台零 error SHALL NOT 替代。页数不设硬上限，以一轮能看完为度，超出先出关键路径页并在入口标「未出图」。
```

**5 个 scenario（逐字）**

1. `#### Scenario: 多页面需求产出页套`
   - **WHEN** 同一变更含 ≥2 个独立页面（各有独立入口或路由）
   - **THEN** 产出 `demos/<slug>/index.html` 入口与每页一个自包含 HTML，页间以套内相对链接导航
2. `#### Scenario: 同页状态与方向不计页面数`
   - **WHEN** 需求只含同页状态（空/加载/错误/提交中）或 L3 视觉方向
   - **THEN** 不拆文件：状态留在本页 `:target` 锚点，方向选择阶段仍为单文件，选定后才在方向子目录铺页
3. `#### Scenario: 入口页清单与对比台`
   - **WHEN** 页套交用户确认
   - **THEN** 入口页给出页面清单（页名/路由/档位/状态深链/确认点）与 A/B 对比台（两栏 iframe、定高内滚、半宽形态标注）；JS 不可用时清单仍可点
4. `#### Scenario: 页套集级静态断言`
   - **WHEN** 页套生成完毕、交用户前
   - **THEN** 集级断言全过：入口与各页双向链接无死链、无孤儿页、锚点存在、同方向逐页 `:root` token 一致、每文件自包含且 ≤100 000 字节、页套目录内无 HTML 以外文件；控制台零 error 不能替代
5. `#### Scenario: L3 与多页面叠加`
   - **WHEN** 视觉方向完全开放（L3）且页面 ≥2
   - **THEN** 方向选择阶段仍单文件（每方向 1–2 个关键页）；用户选定方向后，在 `demos/<slug>/` 内按方向子目录补齐其余页面

**MODIFIED 块 1：`### Requirement: 界面演示产物规范`**

正文（**491** 码点，逐字）：

```text
演示 SHALL 为静态自包含 HTML（逐文件）：样式内联、禁 base64 大图（>20KB 改 CSS/SVG）、每文件 ≤100 000 字节、含 viewport meta、宽窄屏均不横向滚动；顶部 SHALL 固定约束条（变更名、分档、生成时间、「界面演示，非最终实现」）；假数据 SHALL 标注「示意数据」。零外链条件化：非图表页禁一切外链；图表页只允许一个 ECharts CDN `<script src>`（`echarts@5.5.0`/jsdelivr、无 SRI、≤5 行 `onerror` 占位），其余照禁。页套逐页满足本要求，套内相对链接与 iframe 不计外链。产物路径按场景：openspec 落 `openspec/changes/<change>/demos/<slug>.html`，多页为 `demos/<slug>/index.html` + 逐页 HTML（易失、整目录落档）；`/plan` 落 `/tmp/ui-demos/`（即弃、不入库）。预览 SHALL 给容器/宿主路径；nginx 统一入口不在本能力内，仅留扩展位。
```

**携带的 4 个 scenario 名（逐字，正文不动）**：`openspec 场景产物路径`、`plan 场景易失即弃`、`自包含与外链禁令`、`file:// 直开预览`。落档时用脚本从主规格 `:37-55` 整块抽取，不手抄（R1）。

**MODIFIED 块 2：`### Requirement: ui-demo 入口与资源预算`**

正文（**494** 码点，逐字；含 scripts 外置与 assembly 枚举）：

```text
ui-demo SHALL 以目录 bundle `agent/skills/ui-demo/` 提供，frontmatter 恰含 `name` 与 `description` 两键；description SHALL ≤400 字符、`Use when` 开头、含图表/数据可视化/仪表盘与三个入口名（openspec explore/propose、/plan、spec-plan），不含流程概述。判定表 SHALL 置于正文前 2 000 字符内；HTML 骨架、设计接线、图表设计、页套与拼装细则 SHALL 分别外移 `refs/html-recipe.md`、`refs/design-wiring.md`、`refs/chart-design.md`、`refs/page-set.md`、`refs/assembly.md` 按需读取；命令卡与拼装脚本 SHALL 外置 `scripts/page-set-check.sh`、`scripts/page-set-build.mjs` 按需执行；入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）。
```

**携带的 3 个 scenario**：`入口单次加载完整`（逐字）、`重参考按需读取`（仅 THEN 改）、`判定表前置`（逐字）。`重参考按需读取` 的 THEN 终文：

```text
先读 refs/design-wiring.md 产出设计计划，再读 refs/html-recipe.md 获得骨架与元素清单；演示页含 ≥1 个图表时加读 refs/chart-design.md；多页面时加读 refs/page-set.md，需要拼装时再按 page-set 指引加读 refs/assembly.md，读到的与正文同等权威
```

**delta 统计**：12 个 `#### Scenario:`（5 + 4 + 3）；ADDED 1、MODIFIED 2；主规格归档后 **8 requirement / 33 scenario**。`openspec validate add-ui-demo-multi-page-output --strict` exit 0；`--all --strict` 为 `9 passed, 0 failed`。

### 3.5 `scripts/page-set-check.sh` 接口（页面自检的唯一权威）

**调用形状**：`bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>`（`$1` 为页套目录，相对仓根或绝对路径均可）。脚本外置，**不在 page-set.md 内嵌**；`page-set.md §7` 只复述调用 + 断言表 + chrome 序列。

**脚本形状**：`#!/usr/bin/env bash` + `set -u`；不 `set -e`（收集全部违规）；`root=$(realpath -m "$1")`；无行数上限；单文件 ≤7 000 字符；仅 bash/coreutils；不写 `demos/`，临时文件用 `mktemp -d` + `trap` 清理。

**断言与输出 token**（逐行、fail-closed；任一违规 exit 1）：

| 断言 | 判据 | 失败输出 |
| --- | --- | --- |
| 入口存在 | `test -f "$root/index.html"` | `NOINDEX <root>` |
| 非 HTML | `find "$root" -type f ! -name '*.html'` 为空（**页套目录作用域**，B4） | `NONHTML <path>` |
| 单文件体积 | `wc -c` ≤100 000 | `SIZE <file> <bytes>` |
| 约束条 | 每文件含 `界面演示，非最终实现`；入口含 `共 [0-9]+ 页` 且 N = 非 index 的 HTML 数；页含 `（[0-9]+/[0-9]+）`；各文件含套 slug | `BAR <file>` |
| 死链 | `href`/`src`/入口 `<option value>` 解析后 `-f` 存在 | `DEAD <file> -> <target>` |
| 出套 | 解析路径以 `$root/` 开头；禁 `../` 逃逸、绝对路径、`file:` | `LINKOUT <file> -> <target>` |
| 锚点 | `href="…"`/`src="…"` 的 `#frag` 在目标文件有 `id="frag"` | `ANCHOR <file> -> <target>#<frag>` |
| 孤儿 | 除 `index.html` 外每个 `.html` 都被入口直接引用 | `ORPHAN <file>` |
| token | 每文件恰一个 `:root{…}`；非 L3 全等；**L3 另取 `#dir-[a-z0-9-]+{…}` 作用域块，全等**（A3）；selector = `:root` 或 `#dir-x` | `TOKEN <file> <selector> <sha>` |
| 成功 | 无违规 | `OK <n> pages`（`n` = 非 `index.html` 的产品页数，与入口「共 N 页」的 N 相等） |

**解析规则**：`href|src` 用 `grep -oE '(href|src)="[^"]+"'`，入口另加 `option value="[^"]+"`；跳过 `#…`（本文件锚点仍查）、`http(s):`、`mailto:`、`javascript:`、`data:`；`url#frag` 以 `realpath -m "$(dirname "$f")/$url"` 解析；`realpath` 后做 `case "$resolved" in "$root"/*)` 约束。**控制台零 error 不能替代**：C4 实测缺失 iframe 目标零 console error。

**chrome-shadow 序列（静态卡通过后）**：`new_page(index.html)` → 默认 1440×900 截图 + `resize_page(390,844)` 截图 + console → 对比台选 A/B 各一次并截图（1 张），**核对两 pane 均无横向滚动**（A7，记录 `PANE-NOSCROLL`）→ 逐页 `new_page` 默认 + 390 + console → `close_page`。截图落 `/tmp/spec-flow/<change>/shots/`，不进 `demos/`。

### 3.6 `scripts/page-set-build.mjs` 与 `assembly.md` 数据形状（A5）

**目录**（`<change>` 为变更名；脚手架在 `demos/` 落档范围之外）：

```text
/tmp/spec-flow/<change>/page-set-src/     # spec-plan/explore 场景
├── pages.mjs                             # export const SET / PAGES
├── parts/{head.html,common.css,nav.html,index.html}
├── pages/<file>.body.html                # 只放 <main> 内容
└── pages/<file>.css                      # 可选逐页 css 槽
/tmp/ui-demos/<change>/page-set-src/      # /plan 场景（同形；即弃不入库）
```

**`pages.mjs` 数据形状**（`SET` + `PAGES`；入口行、对比选项、页内导航、aria-current 全由它生成，死链由构造消灭）：

```js
export const SET = { slug: 'admin-user', change: 'add-xxx', grade: 'L2', generated: '2026-12-08 17:00' };
export const PAGES = [
  { file: 'list.html',   title: '用户列表', route: '/users',     grade: 'L2', confirm: '表格密度与筛选区',
    states: [{ id: 's-empty', label: '空态' }, { id: 's-loading', label: '加载' }, { id: 's-error', label: '校验失败' }] },
  { file: 'detail.html', title: '用户详情', route: '/users/:id', grade: 'L2', confirm: '信息分区与操作位',
    states: [{ id: 's-empty', label: '空态' }, { id: 's-error', label: '错误' }] },
  { file: 'roles.html',  title: '角色权限', route: '/roles',     grade: 'L1', confirm: '权限矩阵与批量操作位',
    states: [{ id: 's-empty', label: '空态' }] },
];
```

**`build.mjs` 接口**：`node scripts/page-set-build.mjs <src-dir> <out-set-dir>`；只读 `<src>/pages.mjs`、`<src>/parts/`、`<src>/pages/`；只写 `<out>/index.html` 与 `<out>/<file>`；占位符 `{{TITLE}}`、`{{SET}}`、`{{PAGE_NO}}`、`{{PAGE_TOTAL}}`、`{{GRADE}}`、`{{NAV_ITEMS}}`、`{{STYLE}}`、`{{PAGE_CSS}}`、`{{INDEX_ROWS}}`、`{{OPTIONS}}`；`{{NAV_ITEMS}}` 由 `PAGES` 生成，当前页带 `aria-current="page"`；`{{PAGE_CSS}}` 在 `pages/<file>.css` 存在时注入，仍在 `<style>` 内；**无行数上限**（外置后取消 A5 的 40 行约束），仅 `node:fs`/`node:path`/`node:url`；幂等、不删目录外文件、不写非 HTML；输出 `built N pages -> <out>`。

**触发与降级**：≥3 页或预期多轮改稿默认启用；≤2 页可手写；无 node → 退回手写；只改 parts/pages，产物不手改。手写时 `:root` 与 `#dir-x` 块逐字复制，命令卡兜底。

### 3.7 入口页与页壳 DOM / 字段（page-set.md §4–§5）

**入口 `index.html`**

- `<header class="bar">`：`变更名 · 页套 <slug> · 共 N 页 · 集档 Lx · 生成时间 · 「界面演示，非最终实现」`（N = 非 index 产品页数）；第二行 `.bar-note`「示意数据…」。
- `<main class="wrap">`：`<h1>页面地图</h1>`；页面表六列「页序 / 页面（`<a href>`）/ 路由 / 档 / 状态（`<a href="page.html#s-x">`）/ 本页确认点」；`.compare` 区。
- `.compare`：`<p class="muted">并排为半宽形态（pane 宽约 580 px，两 pane 均不横向滚动），桌面全宽请点页面链接新开。</p>`；两个 `<label>A/B <select id="a|b">`（选项 `value="page.html#s-x"`，静态生成）；两个 `<iframe id="fa|fb" src="…">`，CSS `height:70vh`、`.panes{grid-template-columns:1fr 1fr}`；`<noscript><style>.compare{display:none}</style><p>对比台需 JS；请用上方清单链接。</p></noscript>`。
- 内联 JS（≤15 行，实际 3 条语句）：

```html
<script>
  const a = document.getElementById('a'), b = document.getElementById('b'),
        fa = document.getElementById('fa'), fb = document.getElementById('fb');
  const sync = () => { fa.src = a.value; fb.src = b.value; };
  a.addEventListener('change', sync); b.addEventListener('change', sync); sync();
</script>
```

- 入口专属变量不放 `:root`（放 `.compare{--pane-h:70vh}` 或直接值），保证全文件 `:root` 块逐字一致；只保 2 个活动 iframe，不预载全集。

**页壳（每页）**

- `<header class="bar">`：`变更名 · 页套 <slug> · 页 <page>（i/N） · 分档 Lx · 生成时间 · 「界面演示，非最终实现」`；`.bar-note` 同。
- `<nav class="pgn" aria-label="演示页导航">`：`<a href="index.html">← 总览</a>` + `{{NAV_ITEMS}}` 生成的兄弟页；当前页 `aria-current="page"`；nav 在 `<main>` 之外，样式区别于产品界面。
- `<main class="wrap">`：页面内容；L2 状态 `<section class="card" id="s-…">` 竖排 + `.tabs` 锚点；`section[id]{scroll-margin-top:64px}` 防 sticky 遮挡。
- 产品内跨页动作（列表行「详情」）用 `<a href="detail.html">` 真链接；页内状态才用 `#s-…`。
- 状态 tab 高亮：页套模板用 `body:has(#s-empty:target) .tabs a[href="#s-empty"]{…}`（逐状态列选择器）；不改 `html-recipe.md`；`:has` 不支持时高亮缺失但状态内容仍正确，截图以内容为准（B3）。

### 3.8 fixtures 样本结构（`/tmp`，不入库；A8 三态）

```text
/tmp/spec-flow/add-ui-demo-multi-page-output/fixtures/
├── good/
│   ├── index.html     # 约束条 + 页面表 + 对比台 + <noscript>
│   ├── list.html      # 页 nav；3 个 :target 状态；到 detail.html 的真链接
│   ├── detail.html    # 页 nav；#s-empty / #s-error；:root 与其余三页逐字一致
│   └── roles.html     # 页 nav；1 个 :target 状态；:root 与其余三页逐字一致
├── bad-deadlink/      # index 链 detail.html，但 detail.html 不存在 → DEAD
│   ├── index.html
│   └── list.html
├── bad-missing-page/  # detail.html 存在但 index 不链它 → ORPHAN
│   ├── index.html
│   ├── list.html
│   └── detail.html
├── bad-token-drift/   # detail.html 的 :root --brand 改为另一个 hex → TOKEN
│   ├── index.html
│   ├── list.html
│   └── detail.html
└── build-src/         # 5.2 用：最小拼装源
    ├── pages.mjs
    ├── parts/{head.html,common.css,nav.html,index.html}
    └── pages/{list.html.body,detail.html.body,list.html.css}
```

- good 四个 HTML（入口 + 3 个产品页）各自 ≤20 KB、零 `http` 外链、各恰一个 `:root` 块、`id="s-error"` 可被 `detail.html#s-error` 命中；入口 `<option value>` 含 `list.html`、`list.html#s-empty`、`detail.html`、`detail.html#s-error`、`roles.html`；入口「共 3 页」与命令卡 `OK 3 pages` 的 3 = 产品页数（不含 index）。
- 三个坏样本各含 `index.html`，且都**只有目标断言坏一处**；`bad-missing-page` 的 `detail.html` 由 `list.html` 链接但入口不链，确保 `ORPHAN` 与 `DEAD` 语义可区分。
- good 是「新契约」样本，**不复制** job-atlas 先例（先例含 radio `:checked`、parts、4 页 190 KB，会 fail 新卡；见 ④D5）。
- 期望：good → `OK 3 pages` exit 0；bad-deadlink → `DEAD index.html -> detail.html`；bad-missing-page → `ORPHAN detail.html`；bad-token-drift → `TOKEN detail.html :root <sha>`；三个坏均 exit 1。

### 3.9 落档与验收断言形状（Q1-b / A10）

- **planning.md:77 插入（逐字）**：在「`demos/` 非空」断言后插入 `；若 \`demos/\` 下存在子目录（页套），则 \`test -f <子目录>/index.html\` 退出码 0`；该文件 7 749 → **7 806（+57）**，距硬线 8 192 余 386。其余 spec-plan 文件、`spec-workflow`、`dsh/spec-workflow.yaml` 零改动。
- 落档前（页套变更）：`test -f demos/<slug>/index.html`；跑 `scripts/page-set-check.sh` exit 0。
- 落档后：`planning.md:77` 条件断言 + 对 `openspec/changes/<change>/demos/<slug>/` 重跑同一脚本 exit 0。
- 本变更自身 1.75 **未触发**（C1 不成立：技能文档工程），没有 `demos/`。验收用 **模拟落档副本**：把 `fixtures/good/` 复制到 `/tmp/spec-flow/<change>/landed/openspec/changes/<change>/demos/good/`，在该路径跑命令卡 + `test -f index.html`，证明整目录平移后相对链接闭包。
- 三层深度：把 `fixtures/good/` 整体复制到两个不同深度（`/tmp/.../depth/a/b/good/` 与 `/tmp/.../depth/x/good/`），各自跑命令卡 `OK 3 pages`；再用 chrome-shared 打开入口与各页，console 零 error。

---

## ④ 决策记录

> 只记代码级落位取舍；形态/入口/上限/共享样式契约等已由 `diff-matrix.md` 第六节采定，本文不重开。每条附被否方案与反例/触发条件；A2–A10 在决策号后标注。

| # | 决策 | 被否方案与理由 | 反例 / 触发条件 |
| --- | --- | --- | --- |
| D1（A1） | **scripts 外置 + 双 refs**：`page-set-check.sh`、`page-set-build.mjs` 放 `scripts/`；`page-set.md` 管形态/入口/自检，`assembly.md` 管拼装 | ①单 ref inline 命令卡/脚本：1.72 实测 page-set §7 仅描述段已 1 701 cp、脚本本体参照 recon.sh 157 行/5 793 B；§6 实需约 3 400/预算 1 200，拆后仍 ≈8 000 > 7 000；②纯 a（只外置脚本不拆 refs）：page-set 单文件仍近 7 000，形态与拼装消费场景混在一起；③纯 b（只拆 refs 不脚本）：脚本仍占 refs 预算 | writing-skills `:84-91`「Reusable tools 另立文件」；仓内 `smoke-testing-local-env/scripts/recon.sh` 157 行先例；若 scripts 单文件 >7 000，命令卡须再拆子脚本（当前预估 4 000/3 500，距线充足） |
| D2 | 契约 1「单文件自包含」改「逐文件自包含」、契约 2「单文件 ≤100 000」改「每文件」 | 只在契约 1 末尾追加「页套按文件计」：首句仍写「单文件」，读者先入为主，且多 8 码点 | 逐字保留「单文件」会让页套页被误判违反契约 1；GREEN 单页仍 1 文件、行为不变 |
| D3 | SKILL.md 腾挪 = 删 `:112`/`:113` 两条重复错误行 + 预览节四条路径压两条通式 + E5/E7 等量微调；终态 5 967 | ①上调入口软线到 6 400（改主规格 R6 数字）；②把多页细则塞 `html-recipe.md`（余 24）；③改自检降级段（回归风险大） | 删的两行信息在 `html-recipe.md:139-150` 与契约 2/5 仍有等价约束；若审计要求保留，移入 page-set §8（预算另算） |
| D4（A1/A5） | 命令卡/拼装器外置为**可执行脚本**，不设行数上限；只约束单文件 ≤7 000 字符与 `node:fs`/`path`/`url` | ①inline 40 行拼装脚本：先例实测不生成入口清单/对比台选项/aria-current，40 行装不下；②命令卡内联 ref + `awk` 抽取：页面自检依赖 ref 解析、无法复用；③node 重写命令卡：自检不应依赖 node | 若脚本超过 7 000，先按职责拆（check 的 token/链接子命令），不把脚本塞回 refs；无 node 会话仍可用 check.sh |
| D5 | fixtures **自建** 1 好 3 坏 + build-src，不复制 job-atlas 先例 | 复制先例当 good：先例用 radio `:checked`、含 `parts/` 与 4 页 190 KB、状态不在 `:target`，会 fail 新卡 | 先例是旧形态证据，不是合格样本；若坚持用，须先改 radio/删 parts/缩 3 页，等于重做 |
| D6 | 入口页**不放**「设计基调」行 | A 线草案要求入口复述配色/字/版心/记忆点：与页面内容重复，违反核心原则 4「删冗」；入口是演示机制不是设计页 | 若用户明确要求入口一屏看全基调，再加一行摘要；本变更不预置 |
| D7 | `planning.md:58` 示例**不改**（留痕） | 补 ≈30 码点双形态：+1 触达文件、+git 白名单项；`:66` 已写整目录复制、ui-demo 为唯一权威源 | 只读 planning.md、不读 ui-demo 的 agent 会照旧用单文件示例；缓解 = 1.75 按名加载 ui-demo |
| D8（Q1-b/A6） | `planning.md:77` 加**页套 `index.html` 条件断言**；Q1 结案 | ①Q1-a（只 ui-demo 侧 + 验收模拟）：全局落档无强制，页套可能带病落档；②在 spec-plan 主规格加 requirement：超范围且无必要 | 若 `demos/` 下有多个页套，条件断言按 `<子目录>` 逐个子目录检查；`planning.md` 7 806 < 8 192 |
| D9（B2/A8） | L3 方向选定后**删除方向选择单文件**再建页套；`demos/<slug>.html` 与 `demos/<slug>/` **不得并存** | ①保留同 slug 双形态：路径矩阵歧义、用户不知点哪个；②一次性出全矩阵：方向×页数爆炸（采定否决） | 用户想保留方向对比时，可在 page-set 入口留原始文件链接；本变更不做，保持单一形态 |
| D10 | 对比台清单常显 + `.compare` 由 `<noscript>` 隐藏；初值 = 第一页/第一页第一态；只保 2 个活动 iframe | ①JS 生成清单：JS 被禁空白；②空 select/iframe：违反无空白；③预载全集：N 页同时加载、不可读（C7） | JS 报错时 `.compare` 显示但 select 不变、iframe 停初值；清单链接仍可用 |
| D11 | 页套状态用 `:target`；状态 tab 高亮用 `body:has(...)`；不改 `html-recipe.md` | ①radio `:checked`：C3 不可 URL 深链；②hash↔radio 垫片：额外 JS；③改 html-recipe `.tabs a:target`：余 24 且另案 | `:has` 不支持时仅高亮缺失，状态内容/深链不受影响（B3） |
| D12 | 规格 R2 **491** 重写；ADDED **493**；R6 **494**；不新增 R2 scenario；R3 不 MODIFIED | ①新增 R2「页套路径」scenario：delta 面积 +1、总 scenario 34；②MODIFIED R3：整块携带 4 scenario、双源（B5 已裁） | 若 archive 时 R2 的 4 scenario 与正文不一致，以 ADDED 集级断言兜底；不改 R3 |
| D13（A3） | L3 铺页后选定方向 token **提升 `:root`**，并保留 `#dir-x` 作用域块；命令卡双块断言 | 只断言 `:root`：design-wiring `:64-65` 方向 token 挂 `#dir-a`，`:root` 断言会空转，方向内 token 漂移漏检 | 若方向内确有逐页差异，差异只能放逐页 css 槽/页面类，不得再分叉 `#dir-x` token；否则 TOKEN 失败 |
| D14（B4） | 命令卡非 HTML 作用域 = **页套目录** `$root`；ADDED 同步「页套目录内无 HTML 以外文件」；整个 `demos/` 的非 HTML 纪律留在 page-set §2 工作流说明 | ①ADDED 写「`demos/` 内」而卡只查 `$root`：规格与实现作用域不一致；②卡查整个 `demos/`：与单页演示并存时误报 | 截图/脚手架落 `demos/` 之外由 page-set §2 与 SKILL 预览句约束；卡只对传入的页套目录负责 |
| D15 | 坏样本语义：`deadlink`=目标文件缺失；`missing-page`=页面存在但入口漏引（ORPHAN）；`token-drift`=`:root` 不一致 | 把 `missing-page` 定义为文件缺失：与 `deadlink` 重叠，卡无法区分 | 若入口链缺失页，DEAD 与 ORPHAN 可能同时报；测试只 grep 目标 token |
| D16 | 验收用 **/tmp 模拟落档副本** + 三层深度，不真归档 | 真归档：要动 `openspec/changes/archive/`、超范围，且本变更无 demos | 模拟副本只证明相对链接闭包，不证明 archive 行为；归档腿由 B1 实验与未来真实变更补证 |
| D17（A4） | tell 边界：入口页**整页**（页面地图与对比台）与页间导航属演示机制；token 共用一份计划、**布局概念逐页各一句**；`<main>` 边界只用于产品页 | ①把入口地图/对比台也当产品设计送 tell 复查：误判「多余文案/默认卡片」；②整套只写一句布局概念：页间布局差异无处安放 | 若某页布局概念确实与其余页相同，写「同上一页」并说明；不得省略 |
| D18（A5） | `nav.html` 为外壳模板，`{{NAV_ITEMS}}` 由 `PAGES` 生成 `aria-current`；可选逐页 css 槽 `pages/<file>.css`；build 外置取消行数上限 | ①每页手写 nav/aria-current：N 页漂移、漏页；②把逐页 css 塞进 `:root`：破坏 token 全等；③40 行上限：装不下入口清单/选项/aria-current | 逐页 css 只放页面类，不放 token；若某页需要新 token，回设计计划补全局 token，而非逐页分叉 |
| D19（A7） | 对比台 pane 宽 ≈580 px，两 pane **无横向滚动**进 chrome 核对 | 只验 1440/390：半宽 pane 的横向滚动无人看；父页不能读 iframe，只能截图人工核对 | 若 pane 在 580 下横滚，说明页面窄屏适配在 480–1280 之间断裂；先修页面，不缩 pane |
| D20（A8） | RED/GREEN 形态**三态**（单文件/平铺多文件/页套）+ `demos` 根平铺 HTML 数；停手规则改「3/3 合规页套」；反模式加「多页拆成多个平铺单页」 | 二态（单文件/拆分）：平铺多文件会被误记为成功；只看「是否拆分」会掩盖 `demos/<slug>-list.html` 这类错误形态 | 合规页套 = `demos/<slug>/index.html` + 每页 + 双向链接 + 无 `demos` 根平铺兄弟页；缺一即失败 |
| D21（A9） | `design-wiring.md:57/:88`「单文件」→「每文件」（Δ0）；`html-recipe.md:150` 仍「单文件」与 `.tabs` 缺陷记遗留风险 B3 | 不改 design-wiring：L3/尺寸表述与页套「逐文件」冲突；改 html-recipe:150：余 24 且 `.tabs` 另案，超出本变更 | 若 html-recipe:150 的「单文件」被 agent 误读，命令卡按文件独立检查兜底；`.tabs` 高亮缺失只影响观感 |
| D22（A10） | 单页 GREEN 记宿主路径字段 `file:///data/tmp/...`；E4 补「落档后三端同路径」；E5/E7 等量腾挪保 5 967 | 只记容器路径：宿主打开路径未验证；只写「见上表」：落档后 `file://` 形态不明确 | 若宿主路径字段缺失，单页 GREEN 证据不完整；E4 的「三端同路径」不替代路径矩阵的具体路径 |
| D23（A2） | description 断言用**值 236**（整行 249）；四处同步 | 用整行 249：把 `description: ` 前缀算进值，超出实际 13 字符，且与规格「description ≤400」口径不一致 | 若未来改 description，先量值再量行；规格断言只认值 |

---

## ⑤ 逐任务组实现要点

> 组间严格串行；组内任务写不同文件（同组同目录的两个脚本互不覆盖），单组 ≤3 任务 ≤ `parallelism` 8。`$C=/tmp/spec-flow/add-ui-demo-multi-page-output`。任务描述中的「触达#N」= ① 表条目。验证句全部可复制执行。

### 组 1 · RED 基线 + fixtures（只写 `/tmp`）

- [ ] **1.1 RED 压测（触达#10，A8 三态）**：派 3 个 fresh 子代理，提示首句逐字含「先加载 skill `ui-demo`」，用多页需求「后台管理系统：用户列表页 / 用户详情页 / 角色权限页三页，无设计稿，你看着办；只需产出界面演示，不写实现」；产物落 `/tmp/spec-flow/red-multi-{1,2,3}/demos/`；`$C/red-baseline.md` 每条记：提示、产物路径、`形态：单文件|平铺多文件|页套`、`HTML 文件数：N`、`demos 根平铺 HTML 数：N`（`find <demos> -maxdepth 1 -name '*.html' | wc -l`）、`ls -A` 摘要；同时写 `$C/base-git.diff`（零回归基线，见 8.1）。
  **验证**：`test -s "$C/red-baseline.md"` 且 `test "$(grep -c '^## 采样' "$C/red-baseline.md")" -eq 3` 且 `test "$(grep -c 'HTML 文件数：' "$C/red-baseline.md")" -eq 3` 且 `test "$(grep -c 'demos 根平铺 HTML 数：' "$C/red-baseline.md")" -eq 3` 且 `test "$(grep -c '形态：页套' "$C/red-baseline.md")" -eq 0`。若 `形态：页套` 出现，逐条核对合规性（入口 + 每页 + 双向链接 + 平铺数 0）：3/3 合规则在文件末行写「上浮：判据价值存疑（RED 自发合规页套）」并停止后续组；`平铺多文件` 仍算失败，继续。
- [ ] **1.2 fixtures（触达#10）**：按 ③3.8 手写 `fixtures/good/`（入口 + 3 个产品页）与三个坏样本；另建 `fixtures/build-src/`（pages.mjs + parts + pages + 可选 css）；每个 HTML <20 KB、无 `http` 外链、各恰一个 `:root`；坏样本只坏一处。
  **验证**：`for d in good bad-deadlink bad-missing-page bad-token-drift; do test -f "$C/fixtures/$d/index.html"; done` 且 `test "$(find "$C/fixtures/good" -name '*.html' | wc -l)" -eq 4` 且 `test "$(find "$C/fixtures/good" -type f ! -name '*.html' | wc -l)" -eq 0` 且 `test -f "$C/fixtures/build-src/pages.mjs"` 且 `test -f "$C/fixtures/good/detail.html"` 且 `grep -q 'id="s-error"' "$C/fixtures/good/detail.html"`。

**[组 1 终形态 · 2026-12-08 执行留痕]** RED 三采样（路由 3/3 ROUTE-ACK = opencode-go/deepseek-v4.1-flash）：平铺多文件 ×2（red-multi-1/2，各 3 HTML 平铺 demos 根、无 index）+ 单文件 ×1（red-multi-3，90 292 B 单文件 L3 页签承载三页）；页套 0/3——RED 基线成立（失败形态可复现），验证句 exit 0，无「上浮：判据价值存疑」触发。fixtures 22 文件、验收句 exit 0；good 四页 `:root` sha 全等（8e861d555802），坏样本各恰坏一处（token-drift 仅 detail 漂移 9f7d3e4e53ae、deadlink 唯一死链在入口 `iframe src="detail.html"`、missing-page 的 detail 仅被 list 链接 index 零链）；全部 HTML 4.7–6.7 KB、http 外链 0、各恰一个 `:root`。偏差处置：build-src body 文件在 ③3.8（`list.html.body`）与 ③3.6（`<file>.body.html`）措辞不一致——**以 ③3.6 为接口权威**（组 2 的 build.mjs 按它实现），fixtures 双命名兜底（两命名并存，多出的 2 个源文件不进产物、不触任何断言计数）。新证实运行规则 R2（chrome-shared MCP 不在 fresh 子代理会话）见 tasks.md 附录。

### 组 2 · 外置 scripts（触达#1/#2）

- [ ] **2.1 `scripts/page-set-check.sh`（触达#1）**：按 ③3.5 写脚本；`set -u` 不 `set -e`；token 输出固定；`TOKEN` 同时校验 `:root` 与 `#dir-x`；`NONHTML` 作用域 `$root`；无行数上限、单文件 ≤7 000；不内嵌 ref。
  **验证**：`test -f agent/skills/ui-demo/scripts/page-set-check.sh` 且 `bash -n agent/skills/ui-demo/scripts/page-set-check.sh` exit 0 且 `test "$(head -1 agent/skills/ui-demo/scripts/page-set-check.sh)" = '#!/usr/bin/env bash'` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/scripts/page-set-check.sh","utf8")].length;process.exit(n<=7000?0:1)'` 退出码 0 且 `grep -q 'OK .* pages' agent/skills/ui-demo/scripts/page-set-check.sh` 且 `grep -q 'TOKEN' agent/skills/ui-demo/scripts/page-set-check.sh`。
- [ ] **2.2 `scripts/page-set-build.mjs`（触达#2，A5）**：按 ③3.6 写脚本；`pages.mjs` 导入；`{{NAV_ITEMS}}` 生成 `aria-current`；可选 `pages/<file>.css` 注入 `{{PAGE_CSS}}`；无行数上限、单文件 ≤7 000；只写 HTML。
  **验证**：`test -f agent/skills/ui-demo/scripts/page-set-build.mjs` 且 `node --check agent/skills/ui-demo/scripts/page-set-build.mjs` exit 0 且 `test "$(head -1 agent/skills/ui-demo/scripts/page-set-build.mjs)" = '#!/usr/bin/env node'` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/scripts/page-set-build.mjs","utf8")].length;process.exit(n<=7000?0:1)'` 退出码 0 且 `grep -q 'NAV_ITEMS' agent/skills/ui-demo/scripts/page-set-build.mjs` 且 `grep -q 'PAGE_CSS' agent/skills/ui-demo/scripts/page-set-build.mjs`。

**[组 2 终形态 · 2026-12-08 执行留痕]** 两脚本均交付（路由 2/2 ROUTE-ACK 一致；派发重名处置：上一变更 add-ui-demo-chart-chapter 的 inactive 代理占名 apply-2-1 → 按 §2 追加变更短码 `-add29` 派发 apply-2-1-add29）。`page-set-check.sh`：4 662 码点（≤7 000）、198 行、bash -n 通过；形状= `set -u` 无 `set -e`、`realpath -m`、`mktemp -d`+`trap`、仅 bash/coreutils；主会话亲跑组 1 fixtures 复核（组 5 预演）——good → `OK 3 pages` exit 0、bad-deadlink → `DEAD index.html -> detail.html`、bad-missing-page → `ORPHAN detail.html`、bad-token-drift → `TOKEN detail.html :root ba124b013b80`，与 ③3.8 期望输出逐字一致。实现取舍（规格留白处）：L3 判定放宽为任一口径（`集档 L3`/`分档 L3`/`#dir-…{`）即启用双 token 校验（保 5.1 tmp-dir-token 可报）；TOKEN `<sha>` = 块文本 sha256 前 12 hex、缺块记 `-`、多块记 `multi`；输出路径相对 `$root`。`page-set-build.mjs`：6 789 码点、164 行、node --check 通过；导入面仅 `node:fs`/`node:path`/`node:url`；幂等实测两次构建 `diff -r` 为空、不删目录外文件；`built 2 pages`（fixtures 源 2 产品页，index 不计——与 5.2 断言一致）。跨组提示（组 3.2 措辞与组 5 一致性）：check.sh 的 slug 取页套目录 basename，拼装输出目录须命名 `demos/<slug>`（basename == SET.slug）否则 BAR 误报；`{{OPTIONS}}` 按模板出现序第 1 处 A、第 2 处起 B（④D10，模板保持 A→B 顺序）。

### 组 3 · 双 refs（触达#3/#4）

- [ ] **3.1 `refs/page-set.md`（触达#3）**：按 ③3.1.1 的 8 个 H2 写；§6 只指引 assembly.md；§7 只调用 `bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>` + 断言表 + chrome 序列；§2 加同 slug 双形态互斥；§3 S5 加 token 提升与 `#dir-x`；§8 加平铺单页反模式。
  **验证**：`test "$(head -1 agent/skills/ui-demo/refs/page-set.md)" = "# 多页页套（ui-demo · refs）"` 且 `test "$(grep -c '^## ' agent/skills/ui-demo/refs/page-set.md)" -eq 8` 且 `test "$(grep -c '^# ' agent/skills/ui-demo/refs/page-set.md)" -eq 1` 且 `test "$(grep -c '/home/' agent/skills/ui-demo/refs/page-set.md)" -eq 0` 且 `test "$(grep -c '#!/usr/bin/env bash' agent/skills/ui-demo/refs/page-set.md)" -eq 0` 且 `grep -q 'assembly.md' agent/skills/ui-demo/refs/page-set.md` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/page-set.md","utf8")].length;process.exit(n>=3500&&n<=7000?0:1)'` 退出码 0。
- [ ] **3.2 `refs/assembly.md`（触达#4，A5）**：按 ③3.1.2 的 7 个 H2 写；§3 数据形状、§4 build 接口、§5 逐页 css 槽与 token 提升、§6 运行/降级；不重复页套形态规则。
  **验证**：`test "$(head -1 agent/skills/ui-demo/refs/assembly.md)" = "# 页套拼装（ui-demo · refs）"` 且 `test "$(grep -c '^## ' agent/skills/ui-demo/refs/assembly.md)" -eq 7` 且 `test "$(grep -c '^# ' agent/skills/ui-demo/refs/assembly.md)" -eq 1` 且 `test "$(grep -c '/home/' agent/skills/ui-demo/refs/assembly.md)" -eq 0` 且 `grep -q 'page-set-build.mjs' agent/skills/ui-demo/refs/assembly.md` 且 `grep -q 'NAV_ITEMS' agent/skills/ui-demo/refs/assembly.md` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/assembly.md","utf8")].length;process.exit(n>=3000&&n<=7000?0:1)'` 退出码 0。

**[组 3 终形态 · 2026-12-08 执行留痕]** 双 refs 交付（路由 2/2 ROUTE-ACK 一致；3.1 派发重名同组 2 处置——apply-3-1 被占名 → apply-3-1-add29，3.2 未占用用原名）。`page-set.md`：6 836 cp ∈ [3 500, 7 000]（高于设计目标 4 800 约 +42%，硬界内余 164）——8 H2 与 ③3.1.1 逐字一致，超目标体量来自 §7 断言表 + chrome 序列 + §4 入口 DOM 片段（均为规格指定内容，未删项换预算）；§2 同 slug 互斥/L3 先删单文件再建套、§3 S5 双 token、§7 调用+9 类断言+落档前后+C4 反证全部核对通过；§6 单次指引 assembly.md。`assembly.md`：6 250 cp ∈ [3 000, 7 000]（目标 3 700 超出，硬界内余 750）——7 H2 逐字一致；接口措辞与组 2 脚本实测行为锚定（§6「输出目录名 = SET.slug（check.sh 取 basename，名字不符 → BAR 全红）」、`built N pages`/`OK N pages` 同 N 判据、幂等逐字节、§3 `{{OPTIONS}}` 第 1 处 A 第 2 处起 B 模板保序）；「不重复页套形态规则」达成（形态归 page-set.md）。两 refs 与组 2 脚本真实回归（build→check 联测 `OK 2 pages`）交叉一致。

### 组 4 · 入口接线（触达#5/#6/#7；三文件互不重叠）

- [ ] **4.1 SKILL.md 十处编辑（触达#5）**：按 ③3.2 从大到小执行 E7→E6b→E6a→E5→E4→E3b→E3a→E3c→E2→E1；E3a/E3b/E3c 先改 `:66` 再改 `:65`；不改 `:3` description、不改 `:43/:44` L2/L3 行。
  **验证**：`node -e` 检查 `[...s].length <= 6000`、frontmatter 键集合 = `name,description`、`s.indexOf('C1') < 2000`、description 值 =236 且 ≤400；`test "$(grep -c '页面数单列' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c 'refs/page-set.md' agent/skills/ui-demo/SKILL.md)" -eq 2`、`test "$(grep -c '逐文件自包含' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '每文件 \*\*≤100 000 字节\*\*' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '套内相对链接' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '集级静态断言' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '落档后三端同路径' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '多页面时再读' agent/skills/ui-demo/SKILL.md)" -eq 1`、`test "$(grep -c '把 base64 大图内联' agent/skills/ui-demo/SKILL.md)" -eq 0`、`test "$(grep -c 'localStorage' agent/skills/ui-demo/SKILL.md)" -eq 0`。
- [ ] **4.2 design-wiring（触达#6，A4/A9）**：`refs/design-wiring.md:57/:88`「单文件」→「每文件」；`:64` 后插入 ③3.3 的 bullet；前后空行保持列表边界。
  **验证**：`test "$(grep -c '多页页套' agent/skills/ui-demo/refs/design-wiring.md)" -eq 1` 且 `test "$(grep -c '单文件' agent/skills/ui-demo/refs/design-wiring.md)" -eq 0` 且 `test "$(grep -c '每文件' agent/skills/ui-demo/refs/design-wiring.md)" -eq 2` 且 `test "$(grep -c '/home/' agent/skills/ui-demo/refs/design-wiring.md)" -eq 0` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/design-wiring.md","utf8")].length;process.exit(n<=7000?0:1)'` 退出码 0。
- [ ] **4.3 planning.md:77 条件断言（触达#7，Q1-b）**：在 `agent/skills/spec-plan/refs/planning.md:77` 的「demos 非空」断言后插入 ③3.9 的 `；若 … 则 test -f <子目录>/index.html 退出码 0`；其余 spec-plan 文件不动。
  **验证**：`test "$(grep -c '下存在子目录（页套）' agent/skills/spec-plan/refs/planning.md)" -eq 1` 且 `test "$(grep -c 'test -f <子目录>/index.html' agent/skills/spec-plan/refs/planning.md)" -eq 1` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/spec-plan/refs/planning.md","utf8")].length;process.exit(n<=8192?0:1)'` 退出码 0 且 `git -C /home/xuqinqin/develop/dotfiles status --short -- agent/skills/spec-plan` 恰为 `M agent/skills/spec-plan/refs/planning.md`。

**[组 4 终形态 · 2026-12-08 执行留痕]** 三任务全交付（路由 3/3 ROUTE-ACK 一致；4.1/4.2 派发名 apply-4-1/apply-4-2 被上一变更 inactive 代理占名 → §2 短码 -add29，4.3 未占用用原名）。**4.1**：十处编辑按 E7→E6b→E6a→E5→E4→E3b→E3a→E3c→E2→E1 从大行号到小行号逐处完成；node 断言 exit 0（`C1` 下标 799 <2 000、description 值 236、frontmatter 恰两键）+ 十 grep 计数全对（页面数单列 1 / refs/page-set.md 2 / 逐文件自包含 1 / 每文件 ≤100 000 字节 1 / 套内相对链接 1 / 集级静态断言 1 / 落档后三端同路径 1 / 多页面时再读 1 / base64 0 / localStorage 0）；`:3` description 与 `:43/:44` L2/L3 行未动。**偏差（记录级）**：终态 **5 968** 而非 5 967——E5 规格 Δ 列记 +64、新文逐字实测 +65（净 Δ +1）；新文逐字执行为更高权威，验收断言 ≤6 000 通过（余量 32）；组 8 的 8.1 码点断言同以 ≤6 000 判，不受影响。**4.2**：两处「单文件→每文件」行内替换 + `:64` 后 bullet 插入（与 ③3.3 程序化 diff 逐字一致）；终态 **3 738** 精确符合（+141 = bullet 140 cp + 换行 1）；词频 多页页套 1 / 单文件 0 / 每文件 2 / `/home/` 0。**4.3**：`:77` 行内追加条件断言（接「未触发判定」分句后、句号收尾，前句指代不被拆断）；终态 **7 806**（+57 逐字精确）≤8 192；`git status -- agent/skills/spec-plan` 恰 `M agent/skills/spec-plan/refs/planning.md` 一处。

### 组 5 · 外置脚本实效（触达#1/#2/#10）

- [ ] **5.1 check.sh 实效（触达#1/#10）**：直接跑 `bash agent/skills/ui-demo/scripts/page-set-check.sh`（**不再 awk 抽取**）；good 0 报，3 个坏样本各报目标 token；另把 good 复制为 `$C/tmp-dir-token`，给 `:root` 与 `#dir-a` 各造一处漂移，确认 TOKEN 报出。
  **验证**：`bash agent/skills/ui-demo/scripts/page-set-check.sh "$C/fixtures/good"` exit 0 且输出含 `OK 3 pages`；bad-deadlink exit 1 且 `^DEAD index.html -> detail.html`；bad-missing-page exit 1 且 `^ORPHAN detail.html`；bad-token-drift exit 1 且 `^TOKEN detail.html`；`$C/card-*.log` 全部非空；`tmp-dir-token` 输出含 `^TOKEN` 与 `#dir-a`。
- [ ] **5.2 build.mjs 实效（触达#2/#10，A5）**：`node agent/skills/ui-demo/scripts/page-set-build.mjs "$C/fixtures/build-src" "$C/build-out"`；检查输出 `index.html` + 2 页、nav 有 `aria-current`、list 页含逐页 css 槽内容、无 HTML 以外文件。
  **验证**：`test "$(find "$C/build-out" -name '*.html' | wc -l)" -eq 3` 且 `test -f "$C/build-out/index.html"` 且 `grep -q 'aria-current="page"' "$C/build-out/list.html"` 且 `grep -q 'PER-PAGE-CSS-MARKER' "$C/build-out/list.html"` 且 `test "$(find "$C/build-out" -type f ! -name '*.html' | wc -l)" -eq 0` 且输出含 `built 2 pages`。

**[组 5 终形态 · 2026-12-08 执行留痕]** 两实效任务全过（路由 2/2 ROUTE-ACK 一致；5.1/5.2 派发名 apply-5-1/apply-5-2 被上一变更 inactive 代理占名 → §2 短码 -add29）。**5.1**：验证句 6 项全过——四样本直跑（good `OK 3 pages` exit 0 / bad-deadlink `DEAD index.html -> detail.html` exit 1 / bad-missing-page `ORPHAN detail.html` exit 1 / bad-token-drift `TOKEN detail.html :root ba124b013b80` exit 1）、5 份 `card-*.log` 全非空、`tmp-dir-token`（good 复制件加逐字一致 `#dir-a{…}` 块 + detail.html 双漂移）exit 1 且恰报两行 `TOKEN detail.html :root eaf4d30e5891` / `TOKEN detail.html #dir-a 2bc33c215c42`（A3 双 token 校验实证、零噪声）；fixtures 只读（目录树 sha256 前后一致）。**偏差（接受）**：tmp-dir-token 复制件内 4 处「页套 good」同步改名「页套 tmp-dir-token」——slug 取目录 basename，不改名则 4 文件 BAR 噪声稀释双 token 归因；改名后日志恰两条 TOKEN。**5.2**：验证句 exit 0——`build-out` 恰 3 HTML（index 7 910 B / list 7 773 B / detail 6 804 B）、`aria-current="page"` 落 list nav（L70）、`PER-PAGE-CSS-MARKER` 在 `<style>` 内（L62）、零非 HTML、`built 2 pages` 两次实测一致（幂等）。

### 组 6 · chrome-shared + 三层深度（触达#10，A7）

- [ ] **6.1 渲染与深度（触达#10）**：按 ③3.5 序列对 `fixtures/good/index.html` 跑 index + 3 页 × 默认/390 截图 + 对比台 A/B 截图；**核对两 pane 无横向滚动**（`PANE-NOSCROLL`）；对 `bad-deadlink/index.html` 跑 `list_console_messages` 记 C4 反证；把 good 复制到两个不同深度，各跑命令卡与入口/各页 `new_page`。记录写 `$C/render-log.md`，截图 `$C/shots/`。
  **验证**：`test "$(grep -c '^SHOT' "$C/render-log.md")" -eq 9` 且 `test "$(grep -c '^CONSOLE-ERROR' "$C/render-log.md")" -eq 0` 且 `test "$(grep -c '^PANE-NOSCROLL' "$C/render-log.md")" -eq 1` 且 `test "$(grep -c '^C4-CONSOLE-CLEAN' "$C/render-log.md")" -eq 1` 且 `test "$(grep -c '^DEPTH-OK' "$C/render-log.md")" -eq 2`；`test "$(ls "$C/shots"/*.png | wc -l)" -ge 9`；两处深度命令卡日志均含 `OK 3 pages`。

**[组 6 终形态 · 2026-12-08 执行留痕]** 渲染与三层深度全过（ROUTE-ACK 一致；任务名 apply-6-1 未被占用用原名）。**执行路径**：chrome-shared MCP 在子代理与主会话均不可用（list_mcp_resources 返回空、无 chrome-devtools 工具面）→ 按运行规则 R2 降级**本地 Chromium 156.0.8078.79（--headless=new）+ CDP 等价序列**（new_page ≈ Target.createTarget、resize ≈ Emulation.setDeviceMetricsOverride、截图 = Page.captureScreenshot、console = Runtime.consoleAPICalled/exceptionThrown/Log.entryAdded、close ≈ Target.closeTarget），降级映射已留痕 render-log.md 首部。**验证句 7 项 exit 0**：SHOT=9（index 默认/390 + 对比台同框 1 + 3 页 ×默认/390）、CONSOLE-ERROR=0、PANE-NOSCROLL=1（两 pane doc scrollWidth=clientWidth=521、半宽 iframe 视口 536 含 15px 纵滚条——两 pane 均无横向滚动，A7/PANE-NOSCROLL 断言成立）、C4-CONSOLE-CLEAN=1、DEPTH-OK=2、PNG=9、双深度日志均 `OK 3 pages`。**PNG 独立核对**（主会话 IHDR）：1440×900 ×5、390×844 ×4、54–127 KB（真实渲染内容）。**C4 反证兑现 R6 缓解**：bad-deadlink 静态 `iframe src` 会被页内 sync() 覆盖，运行时将 pane B 重指缺失 `detail.html` 复现死链——console 仍零 error、仅网络层 `net::ERR_FILE_NOT_FOUND`（C4 成立：控制台自检抓不到死链，链接完整性必须靠命令卡）。深度：`depth/a/b/good/`（深嵌套）与 `depth/x/good/`（浅）双路径命令卡 + 入口/各页渲染 console 零 error，相对链接闭包成立。主会话模型（glm-5.3）不声明 image 输入，目视由执行子代理完成 + 主会话以 IHDR/文件尺寸独立佐证。

### 组 7 · GREEN 行为采样（触达#10，A8/A10）

- [ ] **7.1 GREEN 矩阵（触达#10）**：提示文件 `$C/green-prompts.md` 存三句；多页 ×3（同 1.1 提示，产物 `/tmp/spec-flow/green-multi-{1,2,3}/demos/`）、单页 ×2（「给现有列表页加筛选面板，无设计稿，你看着办」）、L3 ×1 两轮（第一轮「创作者平台：首页/内容详情页/发布页，无品牌与设计系统，视觉方向你定」→ 单文件方向 tab；第二轮「选方向 A，补齐其余页面」→ 根 `index.html` + `dir-a/`）。每条记：提示、产物路径、`形态：单文件|平铺多文件|页套`、`HTML 文件数`、`demos 根平铺 HTML 数`、是否读到 `page-set.md`、状态是否 `:target`、导航是否在约束条外；单页另记 `宿主路径：file:///data/tmp/spec-flow/green-single-N/demos/<slug>.html`（A10）。
  **验证**：`test "$(grep -c '^## 多页' "$C/green-baseline.md")" -eq 3` 且 `test "$(grep -c '形态：页套' "$C/green-baseline.md")" -eq 3` 且 `test "$(grep -c '^## 单页' "$C/green-baseline.md")" -eq 2` 且 `test "$(grep -c '形态：单文件' "$C/green-baseline.md")" -eq 2` 且 `test "$(grep -c '^## L3' "$C/green-baseline.md")" -eq 1` 且 `test "$(grep -c '形态：L3 单文件→页套' "$C/green-baseline.md")" -eq 1` 且 `test "$(grep -c 'demos 根平铺 HTML 数：0' "$C/green-baseline.md")" -eq 4` 且 `test "$(grep -c 'demos 根平铺 HTML 数：1' "$C/green-baseline.md")" -eq 3` 且 `test "$(grep -c '宿主路径：file:///data/tmp/' "$C/green-baseline.md")" -eq 2` 且 `test "$(grep -c 'page-set' "$C/green-baseline.md")" -ge 6`。

**[组 7 终形态 · 2026-12-08 执行留痕]** GREEN 矩阵全过（用户裁定主会话直接执行；6 采样代理 5 首发 + green-l3-1 同实例续话第二轮，6/6 ROUTE-ACK 一致）。**验证句 exit 0**（含一次字段格式修正：L3 条目平铺数拆两行标准字段后 0 计数达标 4）。**多页 ×3 全部页套**（multi-1 `user-admin/`：index + dir-a/b ×3 页、`OK 6 pages`；multi-2 `admin-user-console/`：index + 3 页、方向选择阶段页内 tab + `#dir-a/#dir-b`、`OK 3 pages`；multi-3 `admin-console/`：index + dir-a/b/c ×3 页、`OK 9 pages`——三套 check.sh 主会话复跑一致）——与 RED（平铺 ×2 + 单文件 ×1）**完全反转**，页套规则生效。**单页 ×2 保持单文件平铺**（70 387 B / 81 416 B、无 index、无子目录——零回归成立）。**L3 两轮链路成立**：第一轮方向选择单文件（56 087 B）→ 续话「选方向 A，补齐其余页面」→ 第二轮按 skill「先删单文件再建套」产出根 index + dir-a/{home,detail,publish}.html、无 dir-b、`OK 3 pages`、**S5 双 token 全套全等**（:root sha `2908a271` ×4 + #dir-a sha `d605e0a3` ×4——A3/S5 契约自发遵循）。page-set.md/assembly.md 读取全部发生在多页/L3 采样（单页 2 条按消费时机未读）。**行为观察（R1 已接受残余，不构成失败）**：single-1 状态切换用 JS click（38 行 ≤50）而非 `:target`；multi-2 有 2 处 `id="true"` 笔误；multi-3 自写 build 变体铺 L3 方向子目录（官方 build.mjs 为扁平输出）。chrome-shared MCP 六会话均未接入（R2）→ 各代理本地 Chromium 156/CDP 等价自检并留痕降级口径。

### 组 8 · 机械总闸（只读）

- [ ] **8.1 预算/结构/git 白名单（触达#1–#7、#9/#10）**：三 refs + 两 scripts + SKILL + design-wiring + planning 的码点；SKILL frontmatter/C1/description；page-set H2 8、assembly H2 7；git 白名单 = `agent/skills/ui-demo/SKILL.md`、`.../refs/page-set.md`、`.../refs/assembly.md`、`.../refs/design-wiring.md`、`.../scripts/page-set-check.sh`、`.../scripts/page-set-build.mjs`、`agent/skills/spec-plan/refs/planning.md`、`openspec/changes/add-ui-demo-multi-page-output/tasks.md`（+4 于 rev1）。
  **验证**：`node -e` 七文件分别 `SKILL<=6000`、`page-set<=7000`、`assembly<=7000`、`check.sh<=7000`、`build.mjs<=7000`、`design-wiring<=7000`、`planning<=8192` exit 0；frontmatter/C1/description=236 断言 exit 0；H2 8/7 断言 exit 0；`git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec` 每行路径 ∈ 白名单；`git -C ... status --short -- agent/skills/spec-plan` 恰为 `M agent/skills/spec-plan/refs/planning.md`；`git -C ... diff -- agent/skills/spec-plan/SKILL.md agent/skills/spec-workflow dsh/spec-workflow.yaml openspec/specs/spec-plan openspec/specs/spec-workflow > "$C/final-git.diff"` 后 `cmp "$C/base-git.diff" "$C/final-git.diff"` exit 0。
- [ ] **8.2 delta 与零回归（触达#7/#8/#9/#10）**：delta 正文/ scenario / validate；planning.md:77 条件断言；与 8.1 的零回归 `cmp`；`tasks.md` 8 组 15 任务核对。
  **验证**：`test -f openspec/changes/add-ui-demo-multi-page-output/specs/ui-demo/spec.md`；`test "$(grep -c '^#### Scenario:' openspec/changes/add-ui-demo-multi-page-output/specs/ui-demo/spec.md)" -eq 12`；`python3` 按 `^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### |\n\n### |\Z)` 切块，正文 ≤500（实际 493/491/494）；`openspec validate add-ui-demo-multi-page-output --strict` exit 0；`openspec validate --all --strict` 的 `Totals:` = `9 passed, 0 failed`；MODIFIED R2/R6 scenario 名集合与主规格同名块程序化相等；`grep -q 'test -f <子目录>/index.html' agent/skills/spec-plan/refs/planning.md` 且该文件 ≤8 192；`cmp "$C/base-git.diff" <(git -C /home/xuqinqin/develop/dotfiles diff -- agent/skills/spec-plan/SKILL.md agent/skills/spec-workflow dsh/spec-workflow.yaml openspec/specs/spec-plan openspec/specs/spec-workflow)` exit 0。

---

**[组 8 终形态 · 2026-12-08 执行留痕]** 机械总闸双任务全过（路由 2/2 ROUTE-ACK；名字 apply-8-1/apply-8-2 未被占用用原名）。**8.1**：七文件码点全过（SKILL 5 968/6 000、page-set 6 836、assembly 6 250、check.sh 4 662、build.mjs 6 789、design-wiring 3 738 均 ≤7 000、planning 7 806 ≤8 192）；SKILL frontmatter 恰两键、`C1` 下标 799 <2 000、description 值 236；page-set H2=8、assembly H2=7；git 白名单 `-uall` 展开 10 行逐行命中（偏差：`--short` 默认把未跟踪 scripts/ 折叠为目录行，`-uall` 展开恰为白名单两文件、`ls` 无第三文件——表示层折叠，按文件级口径通过）；`final-git.diff` 与 `base-git.diff` `cmp` 全等（零回归）。**8.2**：验收句四条 exit 0（scenario 12 / 正文 493/491/494 ≤500 / planning 断言在位 / cmp 零回归）；`validate --strict` exit 0、`--all --strict` `Totals: 9 passed, 0 failed (9 items)`；MODIFIED R2/R6 scenario 名集合与主规格同名块程序化相等（主会话 python 复跑：R2 4 条、R6 3 条集合与顺序均等）；tasks 结构 `^## [1-8].` 编号组 = 8、任务 = 15。**上浮待决（记录级，随呈证交用户）**：① tasks.md 附录使 `^## ` 字面 8→9（编号组口径仍 8——附录为 execution.md 指定的 R<n> 留痕落点，8.2 验证句原文不含 `^## -eq 8` 断言）；② `Totals:` 实际带 `(9 items)` 后缀（计数语义与任务描述一致）。**沉淀回流清单：无**——执行期未改动工作流基建文件（spec-workflow/spec-apply/spec-plan refs 零改动），R2 规则已留痕 tasks.md 附录随末批提交；全部改动落在白名单 10 文件内。

## ⑥ 设计假设与未决项

### 假设（不成立时回到设计）

1. **writer skill 可加载**：`writing-skills` 已按名加载成功；Iron Law 要求 RED 先行，故组 1 在组 2/3 前。
2. **openspec 2.1.1 行为**：`MAX_REQUIREMENT_TEXT_LENGTH=500`；MODIFIED 须整块携带既有 scenario；change 目录下 `demos/` 子目录被 `validate` 容忍（B1 独立 /tmp 实验）。
3. **落档整目录复制是递归的**（B2），`test -d demos && test -n "$(ls -A)"` 不因子目录破坏；归档后相对链接仍闭包（本变更用模拟落档副本 + 三层深度验证）。
4. **环境**：bare node v26.13.1、`bash`/GNU coreutils、`python3` 可用；`file://` 同目录 iframe 可渲染（C1/C2/C6，2026-12-08 探针；宿主 = i3 + google-chrome-stable）。宿主行为不同则对比台退化纯清单（`<noscript>` 兜底）。
5. **token 双层可达**：非 L3 全页一个 `:root`；L3 选定方向后方向 token 提升为 `:root` 且保留 `#dir-x` 作用域块；入口专属变量放 `.compare`，逐页差异放页面类/逐页 css 槽，不再分叉 token。
6. **单页零回归**：页面数=1 时路径矩阵四行、自检四步、无 `index.html`、无页导航；description **值 236** 不动。GREEN 单页 2 次采样验证。
7. **git 基线**：工作区 6 个既存脏改动（`dsh/profiles/web/{cordis.patch.yml,package.json,pnpm-lock.yaml}`、`dsh/spec-workflow.yaml`、`opencode/opencode.jsonc`、`zsh/.zshenv`）；`git status --short -- agent openspec` 当前为空；所有 git 断言限定路径/基线相对。
8. **本变更 1.75 未触发**：C1 不成立（纯技能文档工程）；不建 `demos/`。
9. **双 refs 预算**：`page-set.md` 目标 4 800、`assembly.md` 目标 3 700，各 ≤7 000；若单文件超线，按职责再拆（不改 scripts 外置）。
10. **`:has` 支持**：容器 Chrome 156 支持 `body:has(#s-x:target)`；不支持时仅高亮缺失，状态内容/深链不受影响。
11. **R1 断言纪律**：所有 grep 字面串（scenario 名、关键句、白名单）从权威文件程序化提取，不手抄。
12. **软上限**：页数不设数字（用户裁定）；命令卡不做集级页数/总体积断言。
13. **scripts 可执行性**：`bash scripts/page-set-check.sh` 与 `node scripts/page-set-build.mjs` 在 dsh 容器可用；脚本不参与交付物，无 node 时 build 退手写、check 仍可用 bash。

### 遗留风险（1.72 记录级 B1/B3/B5/B6，不阻塞）

- **B1 · 归档腿无真实先例**：`demos/<slug>/` 子目录经 `openspec archive` 的行为只在独立 /tmp 实验与本仓 `validate` 旁证；dotfiles 归档区当前 0 个 `demos/`。缓解：落档后 `validate --all --strict` + 模拟落档副本；真实归档后复验。
- **B3 · `:has` 与 `html-recipe:150`**：状态 tab 高亮依赖 `:has`，旧宿主可能缺失；`html-recipe.md:150` 仍写「单文件 ≤100 000」而 `.tabs a:target` 缺陷另案。缓解：命令卡按文件独立检查；高亮缺失只影响观感，截图以内容为准。
- **B5 · R3 不 MODIFIED**：集级自检归 ADDED；后续若把集级自检写回 R3，会与 ADDED 双源。缓解：本次保持最小 delta，R3 只在 ADDED 中呼应。
- **B6 · scripts 依赖 node/bash**：`page-set-build.mjs` 依赖 node（v26 实测）；无 node 会话退回手写；`page-set-check.sh` 依赖 bash/coreutils。缓解：assembly/page-set 均写明降级，脚本不参与交付物。

### 未决项

**无。** Q1 已按用户裁定 **b** 结案（`planning.md:77` 条件断言）；B1/B3/B5/B6 为遗留风险，不是待决。

---

## 待决问题

**无。** Q1 已结案；其余按 1.5 采定与 1.72 裁决落位，无静默假设。

---

## 附：阶段 1.72 方案质疑（结论与处置，保留为留痕）

- 产物：/tmp/spec-flow/add-ui-demo-multi-page-output/challenge.md
- 路由：challenge=zai-coding-cn/glm-5.4（子代理自证 ROUTE-ACK model=glm-5.4；无回退）
- 档位：L2（判据同 1.7：触达面 >2 文件、含 spec delta 与行为采样，非 trivial）
- 覆盖：触达面 31 项（① 6 项 + 不触达表 + ③ 9 节 + ④ 16 条决策），攻击覆盖 31 项
- 攻击点：16 条（翻案级 1 / 修正级 9 / 记录级 6）
- 关键证据：先例 build.mjs 实测 39 行/1 990 B 且不生成入口清单/对比台选项/aria-current（§6 实需 ≈3 400 cp/预算 1 200）；§7 仅描述段落已 1 701 cp、脚本本体参照仓内 agent/skills/smoke-testing-local-env/scripts/recon.sh 157 行/5 793 B（§7 实需 ≈4 000/预算 1 800）；拆 assembly.md 后路仍 ≈8 000 > 7 000；writing-skills SKILL.md:84-91「Reusable tools 另立文件」；仓内先例 scripts/ 目录；description 断言 249 ≠ 实测值 236（A2）；design-wiring.md:64-65 方向 token 挂 #dir-a 使 :root 断言空转（A3）；「spec-plan 零改动」系误归因——E1 指向的落档断言即 planning.md:77（A6）；RED/GREEN 形态判据二态盲区，job-atlas-direction-a/demos 实测 17 html/31 png 嵌套多文件（A8）
- 结论：部分修正（翻案级 A1 经用户裁决采纳组合方案；1.5 用户决策全部幸存——子目录页套/清单+A/B 对比台/软上限/R3 不 MODIFIED；SKILL 十处 Δ0、design-wiring +119、delta 498/491/453（rev1 数字；rev2 已重算为 493/491/494）、validate 8 passed 等硬数字复核一致）
- 处置：翻案级 A1 **用户裁决=外置 scripts + 拆 assembly.md 双 refs 组合**；待决 Q1 **用户裁定=b：planning.md:77 加条件断言**（本修订版已落）；修正级 A2–A10 随修订版并入；记录级 B1–B6 留遗留风险条目（B2/B4 已顺手统一）。
- 本修订版不自动复跑 1.72（防循环）。

## 附：阶段 1.75 界面演示（判定与确认）

1.75 未触发：C1 不成立——触达面全部为 markdown 技能文档与 OpenSpec 工件（ui-demo SKILL.md、refs/page-set.md、refs/assembly.md、refs/design-wiring.md、scripts/page-set-check.sh、scripts/page-set-build.mjs、spec-plan refs/planning.md、spec delta），需求为 skill 文档接线（多页页套规则），无页面/组件/弹窗/表单/仪表盘等界面产出需求。
