# Design

> 逐断言承载 `code-design.md`（落档副本在本变更目录）的深度契约 ①–⑥；逐字稿与命令级细节以该副本为准（rev2，含 1.72 质疑修正），本文件记结构、决策、断言与修正级落点，不复制全文（防双源漂移）。

## Context

- 触达仓 = **dotfiles 根仓（唯一）**；openspec 根在位（`spec-driven` schema，zh-CN，结构标题与 SHALL/MUST 英文）；`openspec --version` = **2.1.1**；`openspec validate --all --strict` 基线 **8 passed / 0 failed**。
- 规划链：并行双线（line-a/line-b）+ panel 复算线 → 1.5 收敛（`diff-matrix.md`：三分类 + 三线对照 + 用户三问：子目录页套 / 清单+A/B 对比台 / 软上限）→ 1.7 设计（rev1）→ 1.72 质疑（16 攻击点：翻案 1 / 修正 9 / 记录 6）→ 用户两裁决（A1 外置 scripts+双 refs 组合；Q1 = planning.md:77 条件断言）→ 1.7 修订（rev2）。
- 码点基线（实测，pruner 硬线 8 192）：`ui-demo/SKILL.md` **5 967**/6 000（余 33）、`refs/html-recipe.md` **6 976**/7 000（不动）、`refs/design-wiring.md` 3 597/7 000、description 值 **236**/400（整行 249）；`spec-plan/refs/planning.md` **7 749**/8 192（余 443）。
- openspec 2.1.1 硬约束：requirement 正文 ≤500 字符；MODIFIED 按 scenario 名与主规格比对且须整块携带；change 目录下 `demos/` 子目录经独立 /tmp 实验证实被 `validate --strict` 完全容忍。
- 浏览器实证（容器 Headless Chrome 156，file:// 场景）：入口页 iframe 引同目录页可渲染；`#锚点` 可深链 `:target`；含 ECharts CDN 页 iframe 内可出图；radio `:checked` 不可 URL 深链；**缺失 iframe 目标零控制台 error**（死链必须静态断言）；父页不能脚本访问 iframe 文档。宿主 = i3 + google-chrome-stable（同为 Chromium）。
- 先例：`/tmp/ui-demos/job-atlas-demo/`（index + 4 自包含页 + parts + 39 行 build.mjs，4 轮验收）证明方案可行，但其 radio/parts 形态**不是**合格 good fixture（见 code-design D5/D20）。
- 工作区现状：dotfiles 有 **6 个与本变更无关的既存脏改动**（`dsh/profiles/*`、`dsh/spec-workflow.yaml`、`opencode/opencode.jsonc`、`zsh/.zshenv`）——所有 git 断言限定 `-- agent openspec` 且以基线相对（`base-git.diff`）判零回归，不 stash / 不 commit / 不 revert。

## Goals / Non-Goals

**Goals**

1. ≥2 个独立页面的变更产出**页套** `demos/<slug>/`（index.html 入口 + 每页一个自包含 HTML，套内相对链接）；单页（1 页）行为逐字零回归。
2. 入口页 = 页面清单（零 JS 基座）+ A/B 对比台（两下拉 → 左右 iframe、定高内滚、半宽标注、`<noscript>` 退化）。
3. 集级自检静态断言（死链/孤儿/锚点/token/体积/约束条/非 HTML）外置为可复用脚本，fail-closed。
4. 共享样式施工法（可选拼装）独立成 refs + scripts 外置工具，脚手架落 `demos/` 之外不入库。
5. 全部改动落在既有码点预算内（SKILL Δ0、两新 refs 各 ≤7 000、两 scripts 各 ≤7 000、planning.md +57）。

**Non-Goals**

1. 不改触发判定（C1∧C2∧C3）、排除表、L1/L2/L3 分级语义；L2/L3 判档行逐字不动。
2. 不重开 Q-B：单页 L3 多方向仍单文件 tab；`.tabs a:target` 高亮缺陷另案（page-set 模板内用 `:has` 写对，不改 html-recipe）。
3. 不做 nginx / 本地 server / 截图入库；不动 `description`（触发词已覆盖多页需求）；不改 spec-workflow。
4. 不设页数/体积硬上限（用户裁定软提示）；R3「界面演示自检与用户确认」不 MODIFIED（集级自检归 ADDED 块）。
5. 不写实现代码（本阶段只落档）；不动主规格（只由归档经 delta 同步）。

## 触达面（10 条；编号即 `tasks.md` 的「触达#N」）

| # | 路径（相对 dotfiles 根；均属根仓） | 性质 | 改动意图 | 码点终态 |
| --- | --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/scripts/page-set-check.sh` | **新建** | 集级静态断言可复用工具：9 类断言 + 输出 token（NOINDEX/NONHTML/SIZE/BAR/DEAD/LINKOUT/ANCHOR/ORPHAN/TOKEN + OK n pages）；仅 bash/coreutils；无行数上限 | ≤7 000（目标 4 000） |
| 2 | `agent/skills/ui-demo/scripts/page-set-build.mjs` | **新建** | 可选拼装脚本：读 `pages.mjs` + parts/ 生成页套（入口清单/对比选项/NAV_ITEMS 全由 PAGES 构造，死链由构造消灭）；仅 node:fs/node:path | ≤7 000（目标 3 500） |
| 3 | `agent/skills/ui-demo/refs/page-set.md` | **新建** | 页套形态：判据/目录与同 slug 互斥/S1–S5（含 token 提升）/入口与对比台/页壳与 NAV_ITEMS/拼装入口/自检调用/反模式（8 H2） | ≤7 000（目标 4 800） |
| 4 | `agent/skills/ui-demo/refs/assembly.md` | **新建** | 拼装施工法：何时拼装/目录脚手架/PAGES+NAV_ITEMS/build 接口/逐页 css 与 token 提升/运行验证降级/反模式（7 H2） | ≤7 000（目标 3 700） |
| 5 | `agent/skills/ui-demo/SKILL.md` | 修改 | 十处编辑净 **Δ0**：分级补「页面数单列」、路径矩阵双形态、契约 1/2「逐文件/每文件」+套内链接例外、预览节压缩、自检补集级断言、删两条重复错误行、按需读取补 page-set | 5 967/6 000 |
| 6 | `agent/skills/ui-demo/refs/design-wiring.md` | 修改 | §3 补「多页页套」bullet（token 同源、布局逐页各一句、入口整页与页间导航不入 tell 复查）；`:57/:88`「单文件」→「每文件」（Δ0） | 3 738/7 000 |
| 7 | `agent/skills/spec-plan/refs/planning.md` | 修改 | `:77` 落档断言后追加页套条件断言（`demos/` 下存在子目录则 `test -f <子目录>/index.html` 退出码 0） | 7 806/8 192 |
| 8 | `openspec/changes/add-ui-demo-multi-page-output/specs/ui-demo/spec.md` | 新建（本阶段） | delta：ADD 1 + MOD 2，正文 **493/491/494**，scenario 12 | — |
| 9 | `openspec/changes/add-ui-demo-multi-page-output/{proposal,design,tasks}.md` + `.openspec.yaml` + 两材料副本 | 新建（本阶段） | 落档工件；副本 `code-design.md` / `diff-matrix.md` 自此权威 | — |
| 10 | `/tmp/spec-flow/add-ui-demo-multi-page-output/**`（red-baseline、fixtures、green-baseline、render-log、base-git.diff、shots） | 新建（仓外，不入库） | RED/GREEN 三态证据、1 好 3 坏 fixtures、渲染截图、git 基线 | — |

不触达：`openspec/specs/ui-demo/spec.md`（基线）、`refs/html-recipe.md`（余 24；`.tabs` 另案）、`refs/chart-design.md`、`agent/skills/spec-workflow/**`、`dsh/spec-workflow.yaml`、`agent/skills/README.md`、外部只读 skills、`company/job/**`。

## 接口与数据形状（关键契约断言）

- **check.sh 调用**（触达#1）：`bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>`；`set -u` 不 `set -e`（收集全部违规）；`grep -oE '(href|src)="[^"]+"'` + 入口 `option value`；`realpath -m` 后 `case "$resolved" in "$root"/*)` 判出套；token 断言 = 每文件恰一个 `:root{…}` 非全等 + **L3 另取 `#dir-[a-z0-9-]+{…}` 作用域块全等**（A3）；成功输出 `OK <n> pages`（n = 非 index 的产品页数 = 入口「共 N 页」的 N）。
- **build.mjs 接口**（触达#2）：`node scripts/page-set-build.mjs <src> <out>`；读 `<src>/pages.mjs`（`export const SET / PAGES`）+ `parts/{head.html,common.css,nav.html,index.html}` + `pages/<file>.body.html` + 可选 `pages/<file>.css`；占位 `{{TITLE}}/{{SET}}/{{PAGE_NO}}/{{PAGE_TOTAL}}/{{GRADE}}/{{NAV_ITEMS}}/{{STYLE}}/{{PAGE_CSS}}/{{INDEX_ROWS}}/{{OPTIONS}}`；只写 HTML。
- **pages.mjs 数据形状**：`SET = {slug, change, grade, generated}`；`PAGES = [{file, title, route, grade, confirm, states:[{id,label}]}]`；入口行/对比选项/页内导航/`aria-current` 全由它生成。
- **入口 DOM**（触达#3）：`header.bar` = `变更名 · 页套 <slug> · 共 N 页 · 集档 Lx · 生成时间 · 「界面演示，非最终实现」`；页面表六列（页序/页面/路由/档/状态深链/确认点）；`.compare` = 半宽标注 + 两 select + 两 iframe（`height:70vh`、`.panes{grid-template-columns:1fr 1fr}`）+ `<noscript>` 隐藏；内联 JS ≤15 行（3 条语句：取两对 select/iframe、sync、监听 change）；入口专属变量放 `.compare` 不进 `:root`。
- **页壳 DOM**（触达#3）：bar = `页 <page>（i/N）`；`nav.pgn`（`← 总览` + 兄弟页 + `aria-current="page"`）在 `<main>` 之外；`section[id]{scroll-margin-top:64px}`；产品内跨页动作用真链接；状态 tab 高亮 `body:has(#s-x:target) .tabs a[href="#s-x"]`（不支持 `:has` 时高亮缺失不判失败）。
- **S1–S5 集级规则**（触达#3）：S1 每页逐条守 7 条契约；S2 入口↔各页双向全；S3 链接不出套、相对路径；S4 状态 `:target` + `scroll-margin-top`、禁 radio；**S5（A3）L3 铺页后选定方向 token 提升 `:root`、保留 `#dir-x` 作用域块**。
- **SKILL.md 十处编辑**（触达#5，从大到小 E7→E6b→E6a→E5→E4→E3b→E3a→E3c→E2→E1；E3 同两行先 `:66` 后 `:65`）：E1 `:46` 后插「页面数单列」；E2 `:61` 行末追页套双形态；E3a/E3b「单文件/单文件」→「逐文件/每文件」；E3c `:65` 行末补「套内相对链接与同目录 iframe 不计外链」；E4 `:73-79` 预览四路径压两条通式（含「落档后三端同路径」A10）；E5 `:90` 补集级静态断言；E6a/E6b 删 `:112/:113` 两条重复错误行；E7 `:120` 补 page-set 指针。终态 5 967、description 值 236、`C1` 位置 <2 000、frontmatter 恰两键。
- **delta 形状**（触达#8）：`# Spec Delta`；ADDED「多页面演示（页套）」493 + 5 scenario；MODIFIED「界面演示产物规范」491 + 4 scenario（逐字携带）；MODIFIED「ui-demo 入口与资源预算」494 + 3 scenario（仅「重参考按需读取」THEN 加 page-set/assembly）；不写 `## Purpose`；主规格归档后 **8 requirement / 33 scenario**；MODIFIED scenario 均程序化自主规格抽取（R1）。
- **planning.md 条件断言**（触达#7）：`:77` 既有断言后追加「`demos/` 下存在子目录（页套）时，每个子目录 `test -f <子>/index.html` 退出码 0」；仅此一处，作业规则不变。
- **tasks 形状**（触达#9）：8 个 `## N.` 组 15 任务，组间串行、组内不写同一文件；组 1（RED+fixtures）先于组 2/3（Iron Law）；每条任务引用「触达#N」并带第三方可核对验证句（断言字面串程序化提取，R1）。

## Decisions

**栈识别（writer skill）**：触达面全部为 markdown 技能文档与 OpenSpec 工件、零应用代码 → 纯文档/技能类默认命中 **`writing-skills`**（聚合层 `/home/docker/.agents/skills/writing-skills/SKILL.md` 实存；其 Iron Law「无失败测试不写 skill」、重参考外置、Reusable tools 另立文件为本次硬约束）。执行侧沿用同一结论（spec-apply 无从取得时重识别一次）。

| # | 决策 | 被否方案与理由 | 反例 |
| --- | --- | --- | --- |
| D1 | 页套 = `demos/<slug>/` 子目录（用户裁定，panel 2:1） | demos/ 即集目录（层级最少但混居、抽用要挑文件） | 一变更内「单页演示 + 页套」并存时平铺形态归属不清 |
| D2 | 入口 = 清单 + A/B 对比台（用户裁定） | 纯清单（并排外包给窗口管理）；缩略画廊墙（三线否决：不可读、N×CDN） | i3 双窗口并排原生可用——清单保留为零 JS 兜底 |
| D3 | 上限软提示不设数字（用户裁定） | 硬上限 ≤6 页/400KB（B 线）；更紧 ≤4/250KB | 硬数字与「不设数值化 checklist」哲学冲突 |
| D4 | **外置 scripts + 双 refs**（1.72 翻案用户裁决：A1 组合方案） | 单 refs 内联（实测 ≈10 000–11 000 > 7 000，加载即截断）；纯拆 assembly.md（仍 ≈8 000 > 7 000）；内联砍断言（违背 fail-closed） | writing-skills「Reusable tools 另立文件」+ 仓内 smoke-testing-local-env/scripts/ 先例 |
| D5 | 契约只认「每页自包含」交付形态，拼装为可选手段 | 外置 shared.css（破核心不变式、单页抽走即裸奔） | 先例 D-24 证明自包含页可单独抽用 |
| D6 | fixtures 自建 1 好 3 坏（deadlink/missing-page/token-drift） | 复制 job-atlas 先例当 good（radio 不可深链、含 parts、会 fail 新卡） | 先例是旧形态证据不是合格样本 |
| D7 | R3 不 MODIFIED，集级自检归 ADDED 块（B5 裁定） | MODIFIED R3（整块携带 4 scenario 成本高、双源） | ADDED scenario 文本已覆盖「控制台零 error 不能替代」 |
| D8 | Q1=b：planning.md:77 加页套入口条件断言（用户裁定） | 仅 ui-demo 侧承载（未跑 page-set 的页套变更漏检「有页无入口」） | E1 原文即指向 planning.md:77；「零改动」系 rev1 误归因（A6 已证） |
| D9 | planning.md:58 示例不改（D12 留痕） | 补双形态 ≈30 cp（+1 触达 +1 白名单） | `:66` 整目录复制已覆盖、ui-demo 为唯一权威源 |
| D10 | RED/GREEN 形态**三态**判据（单文件/平铺多文件/页套）+ demos 根平铺 HTML 数断言（A8） | 二态判据（平铺多文件被误记成功） | job-atlas-direction-a/demos 实测 17 html 嵌套多文件即「平铺多文件」 |
| D11 | L3 铺页后选定方向 token 提升 `:root` 并保留作用域块（A3/S5） | 只比 `:root`（方向 token 挂 #dir-a 时空转） | 入口与各页 token 才真正可比 |
| D12 | 「spec-plan 零改动」改述为「仅 planning.md:77 一处条件断言」 | rev1 全零（E1 落档闸门落空） | 全局闸门与 1.7 职权对齐（A6 证据链） |

其余决策 D13–D20（bash+coreutils 选型、同 slug 互斥、坏样本语义、模拟落档副本、fail-closed token、D9 删除方向单文件、D10 清单常显、D11 `:has` 高亮）逐条见 `code-design.md` ④（含被否方案与反例）。

执行环境（衔接点决策）：

- 执行环境：直用主工作区。布局：dotfiles 根仓主检出（唯一触达仓，无 worktree）；装配：无（纯文档/脚本变更，无构建栈，无端口/数据库/入库配置错开）；装载指纹：ui-demo skill 经 `/home/docker/.agents/skills/ui-demo` 符号链接装载自主检出，改动即时生效、无需重启 profile（非导出符号类，无符号指纹项）；git 面：批次提交只 add 触达面白名单文件，零回归以 `base-git.diff` 基线断言；创建于 2026-12-08。

## 1.72 方案质疑结论（摘要；全文见 code-design.md 附录）

- 攻击 16 条（翻案 1 / 修正 9 / 记录 6），覆盖 31 项；结论**部分修正**。
- 翻案级 A1（单 refs 内联超预算）经用户裁决采**外置 scripts + 双 refs 组合**（D4）；Q1 经用户裁定 b（D8）。
- 修正级 A2–A10 全部并入 rev2：description 断言 236、token 双块断言（A3）、tell 边界改「入口整页 + 页间导航属演示机制」（A4）、逐页 css 槽 + NAV_ITEMS + 行数上限取消（A5）、pane 宽断言 PANE-NOSCROLL（A7）、三态判据（A8）、design-wiring 两处 Δ0（A9）、宿主路径字段 + 三端同路径（A10）。
- 记录级 B1/B3/B5/B6 进遗留风险；B2（同 slug 互斥）/B4（页套目录范围措辞）顺手修入 rev2。
- 翻案后 1.7 修订版**未复跑 1.72**（防循环）；用户可在落档分歧点显式要求复跑——本次落档未要求。

## Risks / Trade-offs

| # | 风险 | 缓解 / 残余 |
| --- | --- | --- |
| R1 | 软规则遵从度：模型仍可能把多页塞单文件或拆成平铺多文件 | 触发谓词（≥2 独立页面）+ 结构槽位 + 三态 GREEN 采样 + 反模式表；残余：行为采样只能证伪「完全不按形态产出」 |
| R2 | 宿主 iframe 行为未实测（仅容器 Chromium 同引擎推定） | `<noscript>`/清单零 JS 兜底；对比台是增强项，不可用时退化不阻断 |
| R3 | `:root` 计数对 `@media (prefers-color-scheme){:root{…}}` / `:root:has()` 误报（B5） | 模板不写此类选择器；误报时按内容人工复核 |
| R4 | ADDED 正文 493/500 余量 7 cp，执行期润色易触 WARNING（B6） | delta 逐字稿程序化生成；润色须重跑 6.2 校验 |
| R5 | D9 删除方向选择单文件后改选方向需重做被否方向（B1） | 设计计划文本留 1.75 附录可重做；代价已接受 |
| R6 | 4.2 的 C4 反证留痕不实（B3：iframe 停在存在的页） | C4 事实已由 B 线探针立证；本处仅留痕口径问题，执行时补「指向缺失目标」用法 |
| R7 | 集级断言脚本自身语法错被误判通过 | fail-closed：先跑 good（须 `OK 3 pages`）再跑 bad；无 OK 即失败 |

## 假设与未决项

- 12 条设计假设见 `code-design.md` ⑥（writer 可加载、openspec 容忍 demos 子目录、整目录递归复制、环境可用性、`:root` 一致可达、单页零回归、git 基线、1.75 未触发、双 refs 预算、`:has` 支持、R1 纪律、软上限）。
- **待决：无**（Q1 已结案 b；A1 已裁决组合方案；1.5 用户三问已闭环；1.72 修正级全并入）。
- 本变更 1.75 未触发（C1 不成立），无 `demos/`；验收用 /tmp 模拟落档副本 + 三层深度验证（D15）。
