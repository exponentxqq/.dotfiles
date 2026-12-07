# Design

> 逐断言承载 `code-design.md`（落档副本在本变更目录）的深度契约。逐字改动草案（第 5 条核心原则、按需读取行、七步顺序、五节契约、delta 正文）以该副本 ③ 为准，本文件记指针、断言与修正级落点，不复制全文（防双源漂移）。

## Context（已核实事实）

- 触达仓 = **dotfiles 根仓（唯一）**；openspec 根在位（`spec-driven` schema，zh-CN，结构标题与 SHALL/MUST 英文；`openspec --version` 2.1.1）。
- 码点基线（实测，pruner 硬线 8 192）：ui-demo SKILL.md **5 565**/6 000、refs/html-recipe.md **6 993**/7 000；description 223/400。
- openspec 2.1.1 校验硬约束：ADDED/MODIFIED requirement 正文 ≤500 字符；MODIFIED 按scenario 名（含重数）比对（质疑 A6 修正后口径——原「逐字携带」不实，见 code-design 附录）；proposal `## Why` 50–1 000 字符；任务 ID 前缀 = `## N.` 组号；`openspec validate --all --strict` 当前 8 passed / 0 failed。
- DSH skill 事实：frontmatter 只读 `name/description` 等键，无 `requires`（`dsh-skill-filesystem/lib/index.js:693-715`）；被 session-tool-toggle 隐身的 skill 按名加载抛错（`dsh-tool-skill/lib/index.js:876-879`）→ 按名加载确会触发 D3 降级；发现深度一层，`refs/` 不会被当 skill。
- frontend-design 安装事实（registry 实读）：`anthropics/skills` / `skills/frontend-design` / commit `c82f95bc9d46711013adb11f692bcd915f559ce0` / Apache 2.0 / 安装于 2026-12-07。
- 工作区现状：dotfiles 有 6 个与本变更无关的既存脏改动（`dsh/`、`opencode/`、`zsh/`）——**所有 git 断言限定路径**（`-- agent openspec`），不 stash/commit/revert。

## 触达面（10 条，逐文件；编号即 tasks 引用的「触达#N」）

| # | 路径（相对 dotfiles 根） | 性质 | 改动意图 |
| --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/SKILL.md` | 修改 | `:15` 后插第 5 条核心原则（逐字稿见 code-design ③3.1，179 码点含换行）；`:125` 整行替换按需读取（+86）；frontmatter 与 description 不动；终态 5 830/6 000 |
| 2 | `agent/skills/ui-demo/refs/html-recipe.md` | 修改 | 施工顺序六步→七步（第 2 步设计计划，逐字稿见 code-design ③3.3 **含修正级 A1 改稿**：第 3 步取骨架改为「按设计计划覆盖 `:root` token 与 `body` 字体栈」）；`:root` 加占位注记（**A13 修正**：写「按设计计划覆盖」不写内部文档名）；L3 标题补「每方向独立设计计划」；L3 模板两个 `<article>` 加 `id="dir-a"`/`id="dir-b"`（**A2 修正**，+22 码点）；L1 模板色值行改「取自设计计划，写实际值」（**A1 修正**）；`:159` 指针改指 SKILL；删重复 §7；终态预估 6 880/7 000 |
| 3 | `agent/skills/ui-demo/refs/design-wiring.md` | 新建 | 五节契约（code-design ③3.2 **含修正级 A3/A5 修正**：优先级链并入「既有设计系统/品牌 token（视同用户偏好）」；§4 豁免从句改范围界定「tell 复查范围 = `<main>` 内设计内容；`header.bar` 与 `.bar-note` 按产物规范逐字保留」；§2 自查写明追溯路径：色→`:root`/方向作用域、字→`body` 字体栈、布局→`.wrap` 与区域容器；§3 作用域挂载点=每方向容器 id）；无 frontmatter；≤7 000 码点，目标 3 200–4 500 |
| 4 | `agent/skills/README.md` | 修改 | `:36` 后加 frontend-design 登记行（registry 实读来源）；`:53` 后加 `[anthropics/skills]` 链接定义 |
| 5 | `openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md` | 新建（本变更） | delta：ADDED「设计规范接线」255 码点 + 4 scenario；MODIFIED「ui-demo 入口与资源预算」356 码点 + 3 scenario（**A6 修正**：「重参考按需读取」THEN 已更新为双 refs 读取）；不写 `## Purpose` |
| 6 | `openspec/changes/add-frontend-design-wiring/{proposal,design,tasks}.md` | 新建（本变更） | 落档工件 |
| 7 | `openspec/changes/add-frontend-design-wiring/{code-design.md,decisions.md}` | 复制入 | 两份规划材料落档副本（副本自此权威） |
| 8 | `openspec/specs/ui-demo/spec.md` | 不改（基线） | 主规格只由归档经 delta 同步 |
| 9 | spec-plan / spec-workflow / `dsh/spec-workflow.yaml` | 不改 | 下游以 ui-demo 为唯一权威源自动跟随；RED/GREEN 派发路由默认走 `apply` 键（质疑 A12） |
| 10 | `/home/docker/.agents/skills/frontend-design/` | 外部只读 | 只引概念名，不复述原文；`skctl update` 覆盖风险由 D3 承接 |

## 接口与数据形状（关键契约断言）

- **frontmatter**（触达#1）：恰 `{name, description}`，两键不变；description 223 码点不动（`Use when` 开头、≤400）。
- **第 5 条核心原则**（触达#1）：逐字稿 = code-design ③3.1（178 码点/179 含换行），「视觉先有计划再落页」——先加载 skill `frontend-design`、两遍法、反 tell 自查、冲突以演示契约为准、细则见 refs/design-wiring.md。
- **按需读取行**（触达#1）：逐字稿 = code-design ③3.1 替换稿（+86 码点），消费顺序**先计划后骨架**。
- **design-wiring.md 五节**（触达#3）：固定 H2 ×5——触发时机与优先级 / 两遍法：先计划，后对照，再落页 / 分级互动：L1/L2 一份，L3 每方向一份 / 裁决规则：美学 vs 演示契约 / 降级与留痕；引用契约：从 SKILL `[refs/design-wiring.md](refs/design-wiring.md)`、从 recipe 同目录相对链接、不链绝对路径。
- **七步施工顺序**（触达#2）：逐字稿 = code-design ③3.3（A1 修正后）；「回第 3 步」→「回第 4 步」；全文不得再出现 `§7`。
- **L3 作用域挂载**（触达#2/#3）：每方向 `<article id="dir-*">` + design-wiring §3 给 `#dir-a { --bg:…; --brand:…; }` 片段；约束条保持全局不受方向 token 污染。
- **优先级链**（触达#3）：演示契约 > 既有设计系统/品牌 token（视同用户偏好）> frontend-design 计划 > recipe 默认 token（A3 修正）。
- **delta 形状**（触达#5）：2 requirement 块（ADDED 1 + MODIFIED 1）；MODIFIED 携带主规格 3 个 scenario（名一致；「重参考按需读取」THEN 已更新为双 refs）。
- **字符预算断言**（触达#1/#2/#3）：SKILL ≤6 000、html-recipe ≤7 000、design-wiring ≤7 000（硬线 8 192）；node 单行命令见 code-design ⑤。

## 决策记录（D1–D4 收敛 + DD1–DD10 设计；全文含被否方案与反例见 code-design.md ④）

| # | 决策（一句） | 关键被否 |
| --- | --- | --- |
| D1 | 细则落新 refs/design-wiring.md，SKILL 最小接线 | 压缩 SKILL 写正文（超线删权威内容）/并入 recipe（职责混杂） |
| D2 | delta = ADDED 独立 requirement + MODIFIED 资源预算 | 并入既有 requirement（语义混杂） |
| D3 | frontend-design 不可用 → 默认骨架出页 + 留痕，不阻断 | 阻断待修复（确认流被外部可用性绑死） |
| D4 | spec 只写原则，细则进 refs | spec 写全字段（外部 skill 升级即脱节） |
| DD1 | 只加第 5 条原则 + 改按需读取；description 不动 | description 加 frontend-design 词（触发条件≠工作流） |
| DD2 | recipe 删 §7 重复路径表回预算线 | 压缩 §5 零外链清单（放行 webfont 撞硬契约） |
| DD3 | 新 ref 无 frontmatter、H1+5 H2 固定契约 | 写进 SKILL/recipe（两文件余量 435/7） |
| DD4 | L3 每方向独立计划 + CSS token 作用域（挂 article id，A2 修正） | 共用 token 只换主色（方向价值归零） |
| DD5 | 冲突裁决：演示契约赢；约束条/示意数据按**范围界定**豁免（A5 修正：tell 复查范围 = main 内设计内容） | 反 tell 直接作用于约束条（违反产物规范） |
| DD6 | 按 skill 名加载，不用绝对路径 | 绝对路径（opencode 侧不存在、绕过 toggle 隐身） |
| DD7 | spec 不写字段清单；refs 示例不设默认色板 | 写死 4–6 色（升级脱节） |
| DD8 | RED/GREEN 行为微测（A4 修正：每条 ≥3 次、L3 补 RED、GREEN 产 L1 页样本断言 token 一致） | 只跑机械断言（机械绿行为红） |
| DD9 | README 登记写 registry 实读来源/commit | 只写「外部 skill」（不可追溯） |
| DD10 | 不改 spec-plan/spec-workflow/路由映射 | 加 demo 键（无消费者） |

**栈识别结论（阶段 1.7 硬契约）**：writer skill = **`writing-skills`**（纯文档/技能类分支默认命中，不问三选一；证据：触达面 5 文件全 markdown 零应用代码 + 聚合层 `~/.agents/skills/writing-skills/` 实存已加载；其 SDO（description 只写触发条件）、重参考外移、Iron Law（RED 前置）、Match-the-Form 为本次 skill 写作的硬约束，落点见 code-design ④4.1）。

**阶段 1.72 质疑结论**：**部分修正**——13 攻击点（翻案 0 / 修正 6 / 记录 7）；修正级 A1–A6 已逐条并入本设计与 tasks/spec delta（落点见触达面 #2/#3/#5 与 ⑤）；记录级 A7–A13 留 Risks。D1–D4 方向幸存（关键证据与重评估见 code-design.md 附录）。

**阶段 1.75 判定行（本变更自身）**：**未触发**——C1 不成立（触达面全 markdown 文档/技能文件，无界面产出）；无 demos/ 目录，落档不含演示产物。

**执行环境（衔接点决策，2026-12-07 用户确认）**：直用主工作区。布局：dotfiles 根仓（唯一触达仓，工件与 skill 文档同仓）主检出 @ master；装配：无需（纯 markdown 触达面，宿主侧 skill 文件编辑热载，无 link/重启）；创建于 2026-12-07

## 逐任务组实现要点（与 tasks.md 一一对应；命令级细节见 code-design.md ⑤）

- **组 1（RED 基线 + design-wiring.md 新建）**：先跑 RED 基线（fresh 子代理，同提示 ≥3 次，A4 修正），断言回执不含 frontend-design、含默认 token 痕迹；再按五节契约新建 design-wiring.md（A3/A5 修正已并入契约）。
- **组 2（SKILL.md 最小接线）**：插第 5 条原则（逐字稿）+ 替换按需读取行（逐字稿）；frontmatter 不动。
- **组 3（html-recipe.md 七步与回线）**：七步顺序（A1 改稿）+ `:root` 占位注记（A13 措辞）+ L3 标题与 article id 挂载（A2）+ L1 色值行改稿（A1）+ 删 §7 改指针。
- **组 4（README 登记）**：登记行 + 链接定义（registry 实读值）。
- **组 5（spec delta 已落 + 校验）**：delta 文件本阶段已写；跑 `openspec validate add-frontend-design-wiring --strict` 与 500 线断言。
- **组 6（GREEN 验证与总闸）**：机械总闸（预算/指针/残留）+ GREEN 行为微测（A4 修正：L1/L2 与 L3 各 ≥3 次、L3 补 RED 对照、GREEN 增产 L1 页样本断言 `:root` 色值与 `body` 字体栈与计划一致且不等于骨架默认）+ 加载可发现性断言。

## 设计假设与未决项

- 假设：frontend-design 安装稳定（registry commit 固定）；运行时被禁用由 D3 覆盖；软接线不宣称必然触发（与 SKILL:109 一致）；`refs/` 不被一层发现。
- 未决项：无（D1–D4 收敛 + 修正级已并入 + 记录级留痕）。待执行而非待决：RED/GREEN 微测须执行侧实跑，未跑前不得写「行为已验证」。

## Risks / Trade-offs

- **软接线残余风险**（既有）：frontend-design 实际加载取决于执行会话照手册执行；A4 的多次采样把残余风险限制在可观测范围。
- **记录级遗留（A7–A13，本次不修）**：A7 `SKILL.md:47` 另有一条「写页前读」无序指引（行为由 recipe 第 2 步兜底）；A8 refs §2 与 GREEN 断言写死「4–6 色」（frontend-design 升级或脱节，D4 已接受 refs 级漂移）；A9 设计计划无产物载体、用户偏好被压时不告知（后续独立变更候选）；A10 recipe L3 模板并排缩略与 SKILL tab 为主相反（既有漂移，后续变更候选）；A11 预测数字与行号偏差（实测为准）；A12 RED/GREEN 派发路由默认 apply 键（tasks 写明即可）；A13 `:root` 注释措辞已并入组 3 修正。
- **预算余量收紧**：SKILL 5 830/6 000（余 170）、recipe 预估 6 880/7 000（余 120）、design-wiring 目标 ≤4 500（余 2 500）——后续修订空间有限，改文须复跑预算断言。
