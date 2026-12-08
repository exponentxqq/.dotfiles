# 代码级设计（阶段 1.7）——add-ui-demo-chart-chapter：ui-demo 新增独立「图表设计」章节并接线 ECharts CDN

- 变更名：`add-ui-demo-chart-chapter`
- 触达仓：**dotfiles 根仓（唯一）**；不触达 `company/job`、外部只读 skills、`dsh/` 配置
- 上游：`explore.md`（180 行）+ `decisions.md`（114 行，D1–D9 已收敛）——**硬边界，本文不推翻、不重开**；本文只把结论落成代码级蓝图
- 栈识别：**纯文档/技能类**（触达面 5/5 markdown、零应用代码，`git ls-files -- agent/skills/ui-demo openspec/specs/ui-demo` = 4 个 `.md`）→ writer = **`writing-skills`**（已按名加载成功；证据与偏离见 ④4.1）
- 日期：2026-12-08
- 实测口径：`openspec --version` = **2.1.1**；`openspec validate --all --strict` = **8 passed / 0 failed**（输出见 ②G）；码点一律 `[...s].length`
- 行为约束落点：全部验证落 ⑤ 的具体命令/断言（含字符预算 `node -e` 单行）；D1–D9 原样继承

**实测基线（本设计的事实来源）**

| 载体 | 现状 | 阈值 | 本设计终态（预测） |
| --- | --- | --- | --- |
| `agent/skills/ui-demo/SKILL.md` | **5 830 码点** | 入口 ≤6 000（硬线 8 192） | **5 967**（余 33） |
| `agent/skills/ui-demo/refs/html-recipe.md` | **6 799 码点** | 资源 ≤7 000（硬线 8 192） | **6 976**（余 24） |
| `agent/skills/ui-demo/refs/chart-design.md` | 0（**新建**） | 资源 ≤7 000（硬线 8 192） | **5 884**（余 1 116） |
| `SKILL.md` description（:3） | **223 码点** | ≤400 | **236** |
| `SKILL.md` 中 `C1` 首次出现位置 | **786 码点** | < 2 000 | **799** |
| delta ADDED「图表设计接线」正文 | — | ≤500 | **382** |
| delta MODIFIED「界面演示产物规范」正文 | 438（主规格） | ≤500 | **481** |
| delta MODIFIED「ui-demo 入口与资源预算」正文 | 356（主规格） | ≤500 | **415** |

> 终态是把 ③ 逐字稿代入现文件后的实测值（本次已做内存替换模拟，非估算）；实现后必须用 ⑤ 的命令复测，不以本数字替代断言。

---

## ① 触达面清单

| # | 路径（所属仓） | 动作 | 改动意图 | 关键改动点（改动前 → 改动后锚点） | 码点 |
| --- | --- | --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/refs/chart-design.md`（dotfiles 根仓） | **新建** | 独立图表设计章节，演示页含图表时按需读取 | 无既有行号。文件形状：H1「# 图表设计（ui-demo · refs）」+ 3 条 blockquote（消费时机／权威关系／为何 CDN）+ 恰 7 个 H2（触发与选型／编码与刻度／色板与可访问性／实现（统一 ECharts CDN）／状态与响应式／图表计划与自检／反模式清单）+ 5 张表 + 1 段可抄 html 片段；无 frontmatter；不写绝对路径 | 0 → **5 884**（≤7 000，余 1 116） |
| 2 | `agent/skills/ui-demo/SKILL.md`（dotfiles 根仓） | 修改 | 最小接线 + 契约条件化 + 预算腾挪 | `:3` description 触发词 +`图表、数据可视化、仪表盘`（+13）；`:65` 契约第 1 条加图表页 CDN 例外（+115，106→221）；`:69` 契约第 5 条加图表页 JS ≤120 例外（+51，81→132）；`:126` 按需读取句加「含图表时再读 chart-design」（+56，203→259）；`:92-98` 自检降级表 7 行压成 1 段散文（−98，294→196）。**编辑顺序：先 `:126`，再 `:92-98`**（后者删 6 行，之后全文行号上移 6 行，`:126` 变 `:120`；`:3/:65/:69` 不受影响） | 5 830 → **5 967**（≤6 000，余 33） |
| 3 | `agent/skills/ui-demo/refs/html-recipe.md`（dotfiles 根仓） | 修改 | 零外链清单补一条图表页例外判据，不塞模板 | `:146` 后插 1 行（原 `:147` 起顺延 +1；紧邻「或 ≤50 行 JS」条之后）；只加例外行，`§6` 自检四步卡与降级表不动 | 6 799 → **6 976**（≤7 000，余 24） |
| 4 | `openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md`（dotfiles 根仓） | **新建**（阶段 2 落档） | spec delta：ADD 1 + MOD 2 | `# Spec Delta`；ADDED「图表设计接线」正文 382 + **5** scenario；MODIFIED「界面演示产物规范」正文 481 + 主规格 **4** scenario 逐字（仅「自包含与外链禁令」THEN 改写）；MODIFIED「ui-demo 入口与资源预算」正文 415 + 主规格 **3** scenario 逐字（仅「重参考按需读取」THEN 补 chart-design）；不写 `## Purpose` | 正文 382/481/415 |
| 5 | `openspec/changes/add-ui-demo-chart-chapter/{proposal,design,tasks}.md` + `.openspec.yaml` + `{code-design.md,decisions.md}` 副本（dotfiles 根仓） | **新建**（阶段 2 落档） | 落档工件 | proposal `## Why` 50–1000 字符；design 逐断言承载本文 ①–⑥ 并含 ④4.1 栈识别结论；tasks 用 ③3.8 的 5 组编号（`## N.` 与 `N.M` 对齐，每条引用「触达#N」）；`code-design.md`/`decisions.md` 由 `agent/skills/spec-plan/refs/planning.md:66` 既有规则复制，副本自此权威 | — |

**不触达（显式列出，防误改）**

| 路径（所属仓） | 理由 |
| --- | --- |
| `openspec/specs/ui-demo/spec.md`（dotfiles 根仓） | 主规格只由 `openspec archive` 经 delta 同步；`:33-55`／`:129-146` 只作 MODIFIED 比对基线，实现期不得直接改 |
| `agent/skills/spec-{plan,workflow,done,apply,self-check}/**`、`dsh/spec-workflow.yaml`（dotfiles 根仓） | 下游以 ui-demo 为唯一权威源自动跟随；D11 已裁定不加路由键 |
| `agent/skills/README.md`（dotfiles 根仓） | 本次无外部 skill 安装（D10） |
| `/home/docker/.agents/skills/{frontend-design,architecture-diagram}/`（外部，只读） | design 计划 token 来源／架构图域，均不复用、不修改 |
| `/home/xuqinqin/develop/company/job/**`、`/home/xuqinqin/develop/dotfiles/openspec/specs/{grill-me,spec-*}/**` | 与本次变更无关；工作区 6 个既存脏改动（`dsh/profiles/*`、`dsh/spec-workflow.yaml`、`opencode/opencode.jsonc`、`zsh/.zshenv`）不 stash／不 commit／不 revert，git 断言一律限定 `-- agent openspec` |

---

## ② 证据锚

**A. `agent/skills/ui-demo/SKILL.md`（入口，本次主战场）**

- 同名 `:1-4`——frontmatter 恰 `name` / `description` 两键；`:3` description 223 码点、`Use when` 开头、三入口名齐备、**无图表场景词**（`grep -c '图表'` 全文 = 1，仅 `:71`）。→ 改 description，不动键集合。
- 同名 `:22`——C1 列了「仪表盘」但无图表语义；`:71`——假数据标注含「图表」。两处均不改（判定语义与标注义务不重开）。
- 同名 `:65`——契约第 1 条：106 码点，含「**零外部请求**（禁 CDN、禁 webfont 外链、禁 `<img src="http…">`）」。→ 加「图表页例外」，主句不改。
- 同名 `:69`——契约第 5 条：81 码点，含「或 ≤50 行内联 JS 切换**假状态**」。→ 加「图表页 ≤120 行且限定用途」，主句不改。
- 同名 `:92-98`——自检降级块 294 码点：`:92` 引导句 + `:94-96` 单行表体（`缺失/降级方式/证据缺口` 三列）+ `:98` 结论句「降级结论必须标注**「未做渲染自检」**，不得宣称自检通过。截图属证据……」。→ 表格语义与 `:98` 逐字重复，合并为一段散文（内容零丢失），是本变更唯一腾挪点。
- 同名 `:110`——「软接线不宣称强制」自述；本次新增的图表章节同样受此约束，回执不得写「必然触发」。**不改**。
- 同名 `:124-126`——「按需读取」单行（`:126` 203 码点）是唯一写页前读取指令；替换后同时承载 design-wiring / html-recipe / chart-design 三个消费时机。
- 行号自洽性：`:92-98` 删除 6 行后，其后方行号 −6（`:126`→`:120`）；因此 ⑤ 组 2 规定**从下往上**改。

**B. `agent/skills/ui-demo/refs/html-recipe.md`（零外链判据）**

- 同名 `:3-5`——本文件与 `SKILL.md` 同等权威、只管页面形状的自述；`:5` 写明「单文件、零外部请求」的来由（容器 `localhost` 与宿主 `file://` 两头不可靠）。→ 例外行只扩「图表页」，不推翻该来由。
- 同名 `:139`——`## 5. 零外链清单（交用户前核对）`。
- 同名 `:141-142`——「无 `src`/`href` 指向 http(s)」与「无外链 `<link>` 与 `<script src=…>`」两条禁令；`:146`——「……或 ≤50 行 JS」；`:149`——「单文件 ≤100 000 字节」。
- 插入点 = `:146` 之后：例外行同时承载外链与 JS 行数两项例外，放在「或 ≤50 行 JS」条之后才不会被后读条目覆盖（挑战 A1）。

**C. `agent/skills/ui-demo/refs/chart-design.md`（新建）**

- 无既有行号。体例锚点 = `agent/skills/ui-demo/refs/design-wiring.md:1-5`（H1「# 设计规范接线（ui-demo · refs）」+ 两条 blockquote：消费时机、权威关系）；预算锚点 = `openspec/specs/ui-demo/spec.md:131`（「各资源 ≤7 000 字符（硬线 8 192）」）。
- 内容锚点：`SKILL.md:16-17`（frontend-design 设计计划 → 色板继承来源，D8）；`SKILL.md:65/69`（两张契约的条件句）；`decisions.md:58-62`（CDN 实测证据：`echarts.version`=5.5.0、零 console 消息）；`decisions.md:96`（R6 失效 → 需写明「本地库 vs CDN」差别）。
- 反向锚点（不复用）：`/home/docker/.agents/skills/architecture-diagram/` 是深色架构图 SVG，与数据图表不同域（explore.md:25 实测），不引、不抄。

**D. spec 基线与 delta 约束**

- `openspec/specs/ui-demo/spec.md:33-55`——`### Requirement: 界面演示产物规范`，正文 438 码点 + 4 scenario（openspec 场景产物路径／plan 场景易失即弃／自包含与外链禁令／file:// 直开预览）；MODIFIED 必须逐字携带这 4 个 scenario 名。
- 同名 `:129-146`——`### Requirement: ui-demo 入口与资源预算`，正文 356 码点 + 3 scenario（入口单次加载完整／重参考按需读取／判定表前置）。
- 同名 `:105-127`——`### Requirement: 设计规范接线`（ADD 先例：255 码点 + 4 scenario），证明「一个 change 内 ADD + MOD 两个 requirement」是既有体例。
- `/usr/local/lib/node_modules/@fission-ai/openspec/dist/core/validation/constants.js:9`——`MAX_REQUIREMENT_TEXT_LENGTH = 500`；`validator.js:275`（ADDED 超限 WARNING）、`validator.js:681-690`（MODIFIED 仅当 `next.length > 500 && next.length > current.length` 才 WARNING）、`validator.js:928`（`extractRequirementText` 只取 requirement 正文，至首个 `#### Scenario:` 前）。→ 本设计 382/481/415 均在线内；且 481 虽大于主规格 438，仍 ≤500，不触发 WARNING。
- 归档体例锚点：`openspec/changes/archive/2026-12-07-add-frontend-design-wiring/specs/ui-demo/spec.md:1-2`（`# Spec Delta` / `## ADDED Requirements`）。

**E. 组契约与任务格式**

- `dsh/spec-workflow.yaml:51`——`parallelism: 8`（单组上限依据）。
- `agent/skills/spec-plan/refs/planning.md:29`——① 触达面逐文件点名的格式要求；`:44`——回执核对清单（六字段齐备 + writer 回执）；`:72`——任务行必须引用 `code-design.md` 触达面条目编号（「同一文件/同一目录不并行」据此机械核对）；`:66`——`code-design.md`/`decisions.md` 落档副本规则。

**F. `writing-skills`（硬约束源，已加载）**

- 本会话 `skill writing-skills` 返回正文成功（未跳过），关键条文：「Writing skills **IS** TDD applied to process documentation」「Max 1024 characters total」（frontmatter）、`description`「describes ONLY when to use (NOT what it does)」「Start with "Use when..."」、重参考外置（「Separate files for heavy reference (100+ lines)」）、Iron Law「NO SKILL WITHOUT A FAILING TEST FIRST」、以及「Match the Form to the Failure」：**输出形状类问题用 recipe/契约，不用禁令式**。
- 落点：chart-design 用「可抄片段 + 表格判据 + 自检命令卡」（recipe 形态），不给抽象禁止口号；description 只加触发词、不加流程概述；章节独立成文件（heavy reference 外置）。

**G. 运行基线（本次实测）**

- `openspec --version` → `2.1.1`。
- `cd /home/xuqinqin/develop/dotfiles && openspec validate --all --strict` → 逐项 ✓（8 个 spec）＋ `Totals: 8 passed, 0 failed (8 items)`，exit 0；`openspec list` → `No active changes found.`。
- `git status --short -- agent openspec` → 空（本变更尚无痕；6 个无关脏改动不在该路径范围）。

---

## ③ 接口与数据形状（逐字稿；落档副本权威）

> 约定：本节 fenced 块内的文本**逐字等于**实现时应写入的内容；行内引号、全角符号、空格数均不得改写。SKILL.md 的替换按「整行替换」执行。

### 3.1 `SKILL.md:3` description 新全文（223 → 236 码点）

```yaml
description: Use when 需求涉及界面设计但没有 Figma、截图、原型图或其他设计稿，需要 AI 自行设计界面，且尚未开始写实现代码——要先产出界面演示供用户确认视觉与布局时。触发词：界面演示、UI demo、界面设计、页面设计、没有设计稿、Figma 缺失、原型图、改版、图表、数据可视化、仪表盘、openspec explore/propose 的界面需求、spec-plan 阶段 1.75 的界面需求、/plan 规划界面。纯后端、CLI、配置或无视觉改动的任务不适用。
```

- 变化：在「改版、」之后插入「图表、数据可视化、仪表盘、」（+13 码点）；其余逐字不动。
- 形状断言：仍以 `Use when` 开头、仍含三个入口名（`openspec explore/propose`、`/plan`、`spec-plan`）、不含流程概述、≤400。

### 3.2 `SKILL.md:126` 按需读取句替换稿（203 → 259 码点）

```markdown
写演示页之前先加载 skill `frontend-design` 并读 [refs/design-wiring.md](refs/design-wiring.md) 产出设计计划；再读 [refs/html-recipe.md](refs/html-recipe.md)：自包含 HTML 骨架、L1/L2/L3 三套 section 模板、逐项元素清单、窄屏适配片段与自检命令卡；**含图表时再读 [refs/chart-design.md](refs/chart-design.md)**。读入后与本文同等权威。
```

### 3.3 HTML 契约第 1 / 第 5 条改后全文（106→221、81→132 码点）

```markdown
1. **单文件自包含**：样式内联 `<style>`，**零外部请求**（禁 CDN、禁 webfont 外链、禁 `<img src="http…">`）；图标用 inline SVG 或 Unicode。**图表页（含 ≥1 个图表）例外**：可引一个 ECharts CDN `<script src>`（`echarts@5.5.0`/jsdelivr，不加 SRI，须配 ≤5 行 `onerror` 离线占位），其余外链照禁。

5. 交互用按钮 + 纯 CSS `:target`/`:checked`/`details` 或 ≤50 行内联 JS 切换**假状态**；不连后端、不发请求。**图表页例外**：内联 JS ≤120 行，只许 ECharts option、离线占位与状态切换。
```

- 上行 = `:65` 整行；下行 = `:69` 整行（块内空行仅分隔，不落盘）。
- 形状：主句「零外部请求（禁 CDN…）」「或 ≤50 行内联 JS」逐字保留 → 非图表页的 `grep -c 'src="http'` = 0 判据仍是绝对禁令；图表例外以「图表页（含 ≥1 个图表）」「**图表页例外**」两个可 grep 的锚开头。
- 不含全量 URL（URL 权威在 3.5 与 3.6 的 §4，避免第三处漂移）。

### 3.4 `SKILL.md:92-98` 自检降级段压缩稿（294 → 196 码点，腾挪 −98）

> 替换范围：`:92`（引导句）+ `:94-96`（表头/分隔/表体）+ `:98`（结论句）整块，共 7 行 → 1 行散文；表内三列事实（触发条件／降级动作／证据缺口）逐项保留。

```markdown
chrome-shared MCP 不可用（`new_page` 报错或工具未接入）时按降级路径处理：如实告知用户「未做渲染自检」，给宿主 `file:///data/tmp/...` 路径请其自行打开并截图回传，留痕标注**UI 自检证据缺失**，不得宣称自检通过。截图属证据，落 `/tmp/spec-flow/<change>/` 或直接丢弃；**演示 HTML 落库、截图不落库**。
```

### 3.5 `html-recipe.md:146` 后插入的图表页例外行（+176 码点 +1 换行，终态 6 976）

```markdown
- [ ] **图表页例外（含 ≥1 个图表时）**：只允许一个 `<script src="https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js">`（不加 SRI、≤5 行 `onerror` 占位），内联 JS ≤120 行且只做 option/占位/切换；其余外链为 0。
```

### 3.6 `agent/skills/ui-demo/refs/chart-design.md` 全文（新建，5 884 码点，7 个 H2）

````markdown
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
````

### 3.7 delta 全文（阶段 2 落档；三 requirement 正文 382 / 481 / 415，均 ≤500）

```markdown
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
```

**delta 形状核对**：scenario 计数 = 5（ADDED）+ 4（MOD-产物规范）+ 3（MOD-入口预算）= 12；MODIFIED 两块的 scenario 名与主规格 `openspec/specs/ui-demo/spec.md` 逐一对应（含重数），不得少、不得改名；不改写主规格 `## Purpose`。

### 3.8 `tasks.md` 组划分草案（阶段 2 落档；组 = 执行批次）

```markdown
# Tasks

> 执行批次契约：`## N.` 组间严格串行；组内任务互不依赖可并行（同组不写同一文件）；单组 ≤ `parallelism`（`dsh/spec-workflow.yaml:51` 值 8）。任务描述中的「触达#N」对应 `code-design.md` ① 触达面清单条目；逐字稿以 `code-design.md` ③ 为准（落档副本权威）。行为微测仅 GREEN（D6）：RED 只能证明「改前没有图表章节」，信息量低且成本不划算。

## 1. 图表设计章节（触达#1）

- [ ] 1.1 新建 `agent/skills/ui-demo/refs/chart-design.md`：按 `code-design.md` ③3.6 逐字落全文（H1 + 3 条 blockquote + 7 个 H2 + 5 张表 + 1 段 html 片段），不改一字；验证：`test "$(head -1 agent/skills/ui-demo/refs/chart-design.md)" = "# 图表设计（ui-demo · refs）"` 且 `test "$(grep -c '^## ' agent/skills/ui-demo/refs/chart-design.md)" -eq 7` 且 `test "$(grep -c '^# ' agent/skills/ui-demo/refs/chart-design.md)" -eq 1` 且 `test "$(grep -c '/home/' agent/skills/ui-demo/refs/chart-design.md)" -eq 0` 且 `test "$(grep -c 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js' agent/skills/ui-demo/refs/chart-design.md)" -eq 2` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/chart-design.md","utf8")].length;process.exit(n>=4500&&n<=7000?0:1)'` 退出码 0

## 2. 入口接线与预算（触达#2）

- [ ] 2.1 按 `code-design.md` ③3.1–3.4 改 `agent/skills/ui-demo/SKILL.md` 五处：先替换 `:126` 按需读取整行（③3.2），再把 `:92-98` 七行压成一段散文（③3.4），最后替换 `:3` description、`:65` 契约第 1 条、`:69` 契约第 5 条（③3.1/③3.3，从下往上以避免行号漂移）；验证：`test "$(grep -c '图表、数据可视化、仪表盘' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '图表页（含 ≥1 个图表）例外' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '内联 JS ≤120 行' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c 'refs/chart-design.md' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '按表降级' agent/skills/ui-demo/SKILL.md)" -eq 0` 且 `test "$(grep -c 'UI 自检证据缺失' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/SKILL.md","utf8");const n=[...s].length;const fm=s.match(/^---\n([\s\S]*?)\n---/)[1];const keys=[...fm.matchAll(/^([a-z-]+):/gm)].map(m=>m[1]);const c1=[...s.slice(0,s.indexOf("C1"))].length;const d=s.split("\n").find(l=>l.startsWith("description: ")).slice("description: ".length).length;process.exit(n<=6000&&keys.join()==="name,description"&&c1<2000&&[...s.split("\n").find(l=>l.startsWith("description: ")).slice(13)].length<=400?0:1)'` 退出码 0 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/SKILL.md","utf8")].length;process.exit(n===5967?0:1)'` 退出码 0

## 3. 零外链清单例外行（触达#3）

- [ ] 3.1 在 `agent/skills/ui-demo/refs/html-recipe.md:142` 后插入 `code-design.md` ③3.5 的一行；验证：`test "$(grep -c '图表页例外（含 ≥1 个图表时）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `test "$(grep -c 'echarts@5.5.0' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/html-recipe.md","utf8")].length;process.exit(n===6976?0:1)'` 退出码 0

## 4. 落档工件复核（触达#4、#5；只读，不写任何文件）

- [ ] 4.1 复核 delta（只读，不改文件）：`test -f openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md` 且 scenario 计数 12、三正文 ≤500、`openspec validate add-ui-demo-chart-chapter --strict` exit 0；验证：`test "$(grep -c '^#### Scenario:' openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md)" -eq 12` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md","utf8");const re=/^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### )/gm;let m,ok=true;while((m=re.exec(s))){const n=[...m[2].trim()].length;if(n>500){console.error(m[1],n);ok=false}}process.exit(ok?0:1)'` 退出码 0 且 `cd /home/xuqinqin/develop/dotfiles && openspec validate add-ui-demo-chart-chapter --strict` 退出码 0 无 error/warning
- [ ] 4.2 复核四件套与两材料副本（只读）：`test -s` 全部非空且 `openspec validate --all --strict` → `Totals: 9 passed, 0 failed`；本组不写任何文件（落档职责在 planning.md 阶段 2）；验证：`test -s openspec/changes/add-ui-demo-chart-chapter/{proposal,design,tasks,code-design,decisions}.md` 全部非空 且 `openspec validate --all --strict` 的 `Totals:` 为 `9 passed, 0 failed`（基线 8 + 本 change）

## 5. GREEN 行为微测与机械总闸（组 1–3 完成后执行）

- [ ] 5.1 派 fresh 子代理（提示首句逐字含「先加载 skill `ui-demo`」），用「附」段提示采样 3 次落 `/tmp/spec-flow/add-ui-demo-chart-chapter/green-baseline.md`；验证：`grep -c 'chart-design' /tmp/spec-flow/add-ui-demo-chart-chapter/green-baseline.md` ≥3 且 `grep -Ec 'echarts@5\.5\.0|jsdelivr'` ≥3 且 `grep -Ec '联网加载|onerror'` ≥1 且 `grep -c '120'` ≥1 且 `grep -Ec 'ECharts'` ≥3（人工读判：无「用 Chart.js/手绘 SVG」的正面建议，记录在文件末行）
- [ ] 5.2 机械总闸：三文件预算（5 967 / 6 976 / 5 884）+ 结构（frontmatter 两键、C1 < 2 000）+ git 范围（`git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec` 仅本变更文件与新建 ref/delta）+ 未 commit/stash；验证：三条预算与结构断言全 0 退出码，且 git 输出逐行匹配白名单（`SKILL.md`、`refs/chart-design.md`、`refs/html-recipe.md`、`openspec/changes/add-ui-demo-chart-chapter/`）
```

---

## ④ 决策记录

### 4.1 栈识别与 writer（已写入落档 design.md）

- **结论**：栈 = **纯文档/技能类**；writer skill = **`writing-skills`**（已加载）。
- **证据**：① 触达面 5/5 为 markdown，`git ls-files -- agent/skills/ui-demo openspec/specs/ui-demo` 输出 4 个 `.md`、零 `.ts/.js/.py`；② `agent/skills/spec-plan/refs/planning.md:20` 规定「纯文档/技能类（触达面全为 markdown 文档/技能、零应用代码）→ 默认命中 `writing-skills`，不问三选一」；③ 本会话 `skill writing-skills` 成功返回正文（含 Iron Law、description 纪律、heavy reference 外置、Match the Form to the Failure 等条文，见 ②F）。
- **落地**：chart-design 采用 recipe/契约形态（可抄片段 + 判据表 + 自检命令卡），description 只加触发词不加流程概述，正文 5 884 码点符合「重参考外置」。
- **与 Iron Law 的张力（如实记录，不静默）**：writing-skills 要求「NO SKILL WITHOUT A FAILING TEST FIRST」，而 D6 已裁定本次仅 GREEN（不做 RED）。处置：把 GREEN 的 3 次采样+断言作为本次的合规测试，并在 design.md 记为「RED 已由上游显式豁免（D6），理由：章节为纯新增，RED 只能证明「改前没有该章节」」；不宣称已满足 Iron Law 全流程。

### 4.2 继承的已收敛结论（不重开）

D1 独立 refs 文件；D2 含 ≥1 图表即读；D3 核心 7 节；D4 统一 ECharts CDN（钉死 5.5.0/jsdelivr、不加 SRI、≤5 行 onerror、CDN 失败记证据缺口）；D4.1 图表页 JS ≤120 行且限定用途、非图表页 ≤50 行；D4.3 例外范围 = 任何含 ≥1 图表的演示页；D5 图表计划一句留痕；D6 仅 GREEN；D7 description 补图表场景词；D8 色板继承设计计划 + 章节兜底 hex；D9 html-recipe 只加例外行。本文只把它们落成逐字稿与断言，未改判定、未改预算阈值。

### 4.3 设计级决策（每条附被否方案与反例）

**DD1｜SKILL.md 腾挪点选「自检降级段表格→散文」（−98）**

- 采用：`:92-98` 七行合并为一段散文，终态 5 967（余 33）。
- 被否 a：删「常见错误」末行（与核心原则 4 重复，−110）——理由：删条目是内容删除，超出「最小接线」，且常见错误表是索引式速查；压缩仅牺牲一层排版，信息零丢失。
- 被否 b：合并「预览」段（−54）＋压缩常见错误两行（−22）——合计 −76 仍差 22，需再删内容；分散三处改动比一处结构合并更难审。
- 被否 c：放宽入口预算到 6 320——违反主规格 `openspec/specs/ui-demo/spec.md:131`「入口 ≤6 000」，等于本变更顺手改预算线。
- **反例**：不加腾挪直接接线，5 830 + 235 = 6 065 > 6 000，`node -e` 预算断言必红（正是 explore.md R1 预警的场景）；而「只加按需读取、不写契约例外」虽能过预算，却会让 `grep -c 'src="http'` = 0 的旧判据把图表页判不合格（X3 失效）。

**DD2｜契约例外写在原条款内、不把「零外部请求」整句改成条件式**

- 采用：`:65` 保留「**零外部请求**（禁 CDN…）」主句，追加「**图表页（含 ≥1 个图表）例外**」；`:69` 同理。
- 被否：把主句改写成「原则上零外部请求，图表页除外」——理由：主句是「非图表页绝对禁令」的机械判据来源（`grep -c 'src="http'` = 0），改写成条件式会让判据失去锚点，且会弱化既有契约（非图表页禁 webfont 的义务被稀释）。
- **反例**：若主句改成条件式，检查者在非图表页看到 webfont 外链时，无法用「图表页例外」以外的条款判它不合格。

**DD3｜钉死 URL 只写两处（chart-design §4 与 html-recipe §5），SKILL.md 只写版本与来源**

- 采用：SKILL.md 写 `` `echarts@5.5.0`/jsdelivr，不加 SRI ``；全量 URL 落 chart-design §4（实现权威）与 html-recipe §5（核对清单），组 5 用唯一性断言防漂移。
- 被否：SKILL.md 也写全量 URL——理由：+66 码点，腾挪后仍会吃掉全部余量；且 URL 出现三处更难保持一致。
- **反例**：三处各自维护版本号时，升级 5.5.1 只改一处会让自检 `echarts.version === "5.5.0"` 与页面实际版本不一致，出现「加载成功但自检红」。

**DD4｜chart-design 内给 17 行可抄片段，而非只写规则**

- 采用：§4 末尾给 `<script src onerror>` + 条件初始化 + `setOption` + `resize` 的最小骨架。
- 被否：只写条文不给片段——理由：onerror 落位、`window.echarts` 判空、`setOption` 时机是三个高频白屏点，纯文字最容易漏；片段可抄且行数在 ≤120 预算内。
- **反例**：把初始化写在 CDN 标签之前（或 body 末尾但未判空），断网时 `echarts is not defined` 抛错，占位不出现 → 违反「不白屏」。

**DD5｜图表色板兜底用「数据语义 4 类 + 中性」，不直接复用 `:root` 五色**

- 采用：`#2563eb/#0d9488/#c8842c/#7c3aed` + `#64748b`，并给 token→option 映射表。
- 被否 a：直接取 `:root --brand/--accent/--danger` 三色——理由：品牌 token 通常只有 1–2 个可辨色，撑不起 ≤5 类；`--danger` 当负值色会与绿色系列并置，色盲不可读。
- 被否 b：用彩虹色板（D3 category10 默认）——理由：ECharts 默认 `color` 在演示页上容易与设计计划打架，且第 3 节已禁止 >5 类。
- **反例**：财务页把 `--danger`（红）用于「同比下滑」、绿色用于「增长」，红绿并置，色盲用户无法区分正负 → 违反「不只靠颜色」。

**DD6｜JS 行数与用途的机械口径**

- 采用：行数断言 = 内联 `<script>` 独占行时 `awk '/^<script>$/{f=1;next}/^<\/script>$/{f=0}f' <file> | wc -l` ≤120；并追加「内联 script 内不得出现 >200 字符的单行」（防 minify 把 120 行压成 1 行规避）；用途靠人工读判（DD7 不追求全机械）。
- 被否：只写「≤120 行」不出口径——理由：不同计数法结果不同，验收会扯皮。
- **反例**：把整页 JS 用 build 工具压成一行，行数 1 行「通过」120 行上限，但可读性/可审计性归零。

**DD7｜「限定用途」不做机械断言，改为自检命令卡 + 证据缺口留痕**

- 采用：`grep -Ec 'fetch|XMLHttpRequest|localStorage'` = 0 覆盖「请求/存储」两项，业务计算靠 §6 人工读判并记录。
- 被否：试图用正则判定「业务逻辑」——理由：无法可靠区分「option 里的数据计算」与「业务逻辑」，强行断言只会误伤。
- **反例**：把营收同比计算写进 option 的 `data` 映射里，正则抓不到，但确实越界——只能靠读判，故必须留「人工读判记录」而不是宣称全自动。

**DD8｜图表计划写「回执/确认留痕」，不写进页面**

- 采用：§6 给一句模板 `图表 N 个：<图1> 用 <图种> 因为 <理由>；……`，留痕位置 = 回执/确认留痕。
- 被否：页内注释或计划段落——理由：演示页只承载产品视觉，元信息会挤进约束条区域、干扰「删冗」原则（SKILL.md 核心原则 4）。
- **反例**：把「图表明细」写进页首，用户截图确认时会被当成界面内容评审，确认结论失真。

**DD9｜delta MODIFIED「界面演示产物规范」正文重写（438 → 481）**

- 采用：只改零外链语义与三处冗余措辞（`>20KB 资产改 CSS/SVG 造型`→`>20KB 改 CSS/SVG 造型`；`支持宿主 file:// 直开并`→删；容器/宿主映射细节下沉到 scenario），保住 4 个既有 scenario 名。
- 被否 a：不改主句、只追加一句例外——正文会涨到 ~534 > 500，触发 `validator.js:681` 的 WARNING，`--strict` 必红。
- 被否 b：`RENAMED`/拆成两个 requirement——理由：会改变主规格结构，超出本变更意图；且 MODIFIED 是 openspec 2.1.1 的唯一整块替换方式。
- **反例**：若正文写 534 字符，`openspec validate add-ui-demo-chart-chapter --strict` 会出 WARNING 而非 0 error/warning，组 4 断言失败。

**DD10｜行为微测只跑 GREEN，且提示与断言逐字固定**

- 采用：3 次采样（同一 fresh 子代理内独立生成 3 份，沿用 archive `tasks.md` R2 口径），断言「提到 chart-design」「提到 echarts@5.5.0/jsdelivr」「提到联网加载/onerror」「提到 120」「不出现 Chart.js/手绘 SVG 正面建议」。
- 被否 a：不做微测——理由：软接线是已声明的残余风险（X4），不采样就完全无证据；GREEN 能证伪「章节完全不被读」。
- 被否 b：RED + GREEN 全套——D6 已裁定仅 GREEN（成本/信息量），不重开。
- **反例**：若 3 次采样都没提 chart-design，说明 description/按需读取句不生效，必须回改接线而不是宣称「已接线」。

**DD11｜不新增路由键、不登记 README、不动主规格**

- 采用：D10/D11 原样；git 断言限定 `-- agent openspec`，既存 6 个脏改动不碰。
- 被否：给 1.75 加 `design-chart` 路由键——理由：主会话 inline 执行，无子代理派发需求（D11）。
- **反例**：若在 `dsh/spec-workflow.yaml` 加键，会把「文档变更」扩散到运行配置，且与既存脏改动混在同文件，提交隔离断言失效。

### 4.4 质疑修正级并入（阶段 1.72 → 本文件修订）

| # | 修正内容 | 落点 |
| --- | --- | --- |
| A1 | recipe 例外行插入点 `:142`→`:146`（避开后读的「≤50 行 JS」覆盖例外） | ①#3、②B、③3.5 |
| A2 | chart-design §4 改「版本权威在本行」措辞 + ⑤ 版本唯一性断言 | ③3.6、⑤组5 |
| A3 | tasks 组 4 由「建」改「复核」：不写文件、不互为前置、不自指 | ③3.8、⑤组4 |
| A4 | GREEN 提示补「先加载 skill `ui-demo`」+ 失败归因前置排除 | ⑤组5 |
| A5 | 删误杀断言 `Chart.js|手绘 SVG`=0，改正面 `ECharts`≥3 + 人工读判 | ⑤组5、③3.8 |
| A6 | JS 行数 awk 口径与「单行 >200 字符即不合格」写入 §4/§6 | ③3.6 |
| A7 | script 块须置于图表容器之后（实测容器前 onerror 抛 TypeError） | ③3.6 §4 + 片段 |
| A8 | 「类别上限 5」→「系列色上限 5」消歧（类目数按 §1） | ③3.6 §3 |


---

## ⑤ 逐任务组实现要点（与 ③3.8 的 `## N.` 一一对齐）

> 组间严格串行；组内任务互不依赖（同组不写同一文件）；单组任务数 ≤ 8（`dsh/spec-workflow.yaml:51`）。以下命令均在 `/home/xuqinqin/develop/dotfiles` 下执行，退出码必须为 0。

### 组 1：图表设计章节（`## 1.`，触达#1）

- 落 ③3.6 全文；不写 frontmatter、不写绝对路径、不引外部 skill 原文。
- 断言：
  1. `test "$(head -1 agent/skills/ui-demo/refs/chart-design.md)" = "# 图表设计（ui-demo · refs）"`
  2. `test "$(grep -c '^## ' agent/skills/ui-demo/refs/chart-design.md)" -eq 7`，且 `grep -c '^# '` = 1
  3. `test "$(grep -c '/home/' agent/skills/ui-demo/refs/chart-design.md)" -eq 0`
  4. `test "$(grep -c 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js' agent/skills/ui-demo/refs/chart-design.md)" -eq 2`（§4 条文 + 片段），且 `test "$(grep 'http' agent/skills/ui-demo/refs/chart-design.md | grep -vc 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js')" -eq 0`（全文无其他外链）
  5. `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/chart-design.md","utf8")].length;process.exit(n===5884?0:1)'`
  6. 七个 H2 逐一 `grep -q` 命中：`## 1. 触发与选型`、`## 2. 编码与刻度`、`## 3. 色板与可访问性`、`## 4. 实现（统一 ECharts CDN）`、`## 5. 状态与响应式`、`## 6. 图表计划与自检`、`## 7. 反模式清单`
- **终形态（执行期实测 2026-12-08）**：任务 1.1 由 `apply-1-1`（opencode-go/deepseek-v4.1-flash，回执 ROUTE-ACK 一致）完成——自本文件 ③3.6 围栏原文 `sed -n '150,296p'` 重定向落档，与围栏原文 `cmp` 逐字节一致；主会话独立复跑验证句 exit=0。实测：H1=1、H2=7、表分隔行=5、blockquote=3、html 片段块=1、钉死 URL=2 且全文无其他外链、`/home/`=0、码点=5 884（断言 1–6 全绿；147 行/10 330 字节）。执行事实：新文件 umask 权限 `-rw-r--r--`（宿主 022）与兄弟文件 `-rw-------` 不同，git 归一 100644，不影响验收与入库，未额外 chmod；无 frontmatter、结尾单换行；零偏差、零待决。

### 组 2：入口接线与预算（`## 2.`，触达#2）

- 顺序：① `:126` 整行替换（③3.2）→ ② `:92-98` 七行→一段（③3.4）→ ③ `:3` description（③3.1）→ ④ `:65`（③3.3 上行）→ ⑤ `:69`（③3.3 下行）。②之后 `:126` 实际位于 `:120`，故必须从下往上做。
- 断言：
  1. `test "$(grep -c '图表、数据可视化、仪表盘' agent/skills/ui-demo/SKILL.md)" -eq 1`
  2. `test "$(grep -c '图表页（含 ≥1 个图表）例外' agent/skills/ui-demo/SKILL.md)" -eq 1`
  3. `test "$(grep -c '内联 JS ≤120 行' agent/skills/ui-demo/SKILL.md)" -eq 1`
  4. `test "$(grep -c 'refs/chart-design.md' agent/skills/ui-demo/SKILL.md)" -eq 1`
  5. `test "$(grep -c '按表降级' agent/skills/ui-demo/SKILL.md)" -eq 0` 且 `test "$(grep -c 'UI 自检证据缺失' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '按降级路径处理' agent/skills/ui-demo/SKILL.md)" -eq 1`
  6. 结构 + 预算单行：
     `node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/SKILL.md","utf8");const n=[...s].length;const fm=s.match(/^---\n([\s\S]*?)\n---/)[1];const keys=[...fm.matchAll(/^([a-z-]+):/gm)].map(m=>m[1]);const c1=[...s.slice(0,s.indexOf("C1"))].length;const desc=s.split("\n").find(l=>l.startsWith("description: ")).slice(13);process.exit(n<=6000&&keys.join()==="name,description"&&c1<2000&&[...desc].length<=400?0:1)'`
  7. 终态复测：`node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/SKILL.md","utf8")].length;process.exit(n===5967?0:1)'`（若不为 5 967，先查逐字稿差异，不得直接放宽断言）
  8. 安全阀（仅在 7 失败且差异 >0 时启用）：合并 ③ 之外「预览」段三条为两条（预计 −54）→ 终态 ≈5 913；须另记决策。
- **终形态（执行期实测 2026-12-08）**：任务 2.1 由 `apply-2-1`（opencode-go/deepseek-v4.1-flash，回执 ROUTE-ACK 一致）完成——五处替换均自本文件 ③3.1–3.4 围栏程序化抽取落盘、逐处 `cmp` 逐字节一致；主会话独立复跑验证句 exit=0。实测：码点=5 967（断言 1–8 全绿；120 行/11 273 字节、description 值 236、C1 前 799 < 2 000、frontmatter 恰 `name,description` 两键）；码点账 5 830 +56 −98 +13 +115 +51 = 5 967，断言 7 一次通过，安全阀未启用、无需另记决策。执行事实：② 之后按需读取行实际位于 `:120`（行号漂移与落档预期一致）；断言 5 第三子句 `按降级路径处理`=1（任务原文未列，执行侧补测通过）；写范围外零写入（组 1 产物 mtime 早于本任务）；零偏差、零待决。

### 组 3：零外链清单例外行（`## 3.`，触达#3）

- 在 `:142` 后插入 ③3.5 一行；不动 §1 骨架、§2 模板、§6 四步卡与降级表。
- 断言：
  1. `test "$(grep -c '图表页例外（含 ≥1 个图表时）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1`
  2. `test "$(grep -c 'echarts@5.5.0' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1`
  3. `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/html-recipe.md","utf8")].length;process.exit(n===6976?0:1)'`
  4. 三文件预算合闸：`node -e 'const fs=require("fs");const lim={"agent/skills/ui-demo/SKILL.md":6000,"agent/skills/ui-demo/refs/html-recipe.md":7000,"agent/skills/ui-demo/refs/chart-design.md":7000};let ok=true;for(const[p,l]of Object.entries(lim)){const n=[...fs.readFileSync(p,"utf8")].length;if(n>l){console.error(p,n);ok=false}}process.exit(ok?0:1)'`
- **终形态（执行期实测 2026-12-08）**：任务 3.1 由 `apply-3-1`（opencode-go/deepseek-v4.1-flash，回执 ROUTE-ACK 一致）完成——插入行自本文件 ③3.5 围栏程序化抽取落盘、`cmp` 逐字一致；主会话独立复跑验证句 exit=0。实测：`图表页例外（含 ≥1 个图表时）`=1、`echarts@5.5.0`=1、码点=6 976（6 799 + 176 + 1 换行；167→168 行）；三文件预算合闸全绿（5 967/6 000、6 976/7 000、5 884/7 000，断言 4 exit=0）；diff 干净 +1 行，插入行位于 `:147`、紧邻「或 ≤50 行 JS」条。执行事实：插入点口径以 tasks.md 与 ③3.5（`:146` 后）为准——本段首行「`:142` 后插入」为 A14 已留痕的 ⑤↔tasks 措辞偏差（A1 修正在落档时并入 tasks 与 ③、⑤ 未同步），不影响执行结果；零偏差、零待决。

### 组 4：落档工件复核（`## 4.`，触达#4/#5；只读）

- 4.1：只读复核 `specs/ui-demo/spec.md`（scenario 12、三正文 ≤500、`--strict` exit 0）；不建目录、不写文件（落档由阶段 2 完成）。
- 断言：
  1. `test "$(grep -c '^#### Scenario:' openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md)" -eq 12`
  2. 三正文 ≤500：`node -e 'const fs=require("fs");const s=fs.readFileSync("openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md","utf8");const re=/^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### )/gm;let m,ok=true;while((m=re.exec(s))){const t=m[2].trim();if(t.length>500){console.error(m[1],t.length);ok=false}}process.exit(ok?0:1)'`
  3. MODIFIED 场景不带丢：`for x in 'openspec 场景产物路径' 'plan 场景易失即弃' '自包含与外链禁令' 'file:// 直开预览' '入口单次加载完整' '重参考按需读取' '判定表前置'; do test "$(grep -c "#### Scenario: $x" openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md)" -eq 1 || exit 1; done`
  4. `openspec validate add-ui-demo-chart-chapter --strict` 退出码 0、输出无 `warning`
  5. `openspec validate --all --strict` → `Totals: 9 passed, 0 failed`
- 4.2：只读复核四件套与两副本（`## Why` 50–1000、design 承载 ①–⑥ 含 writer 结论、tasks = ③3.8、两副本非空）；不写文件。
- **终形态（执行期实测 2026-12-08）**：任务 4.1/4.2 由 `apply-4-1`/`apply-4-2`（opencode-go/deepseek-v4.1-flash，回执均 ROUTE-ACK 一致）同批并行完成，均零写入（specs/ 目录 git status 为空；四件套与两副本 `test -s` 全过）；主会话独立复跑验证句全绿。实测：scenario 计数=12（ADDED 5 + MODIFIED 4+3）、三正文 382/481/415 ≤500（任务码点口径与⑤断言 2 `.length` 口径在全 BMP 文本下等值、均 exit 0）、MODIFIED 七场景名逐一 `grep -c`=1、`openspec validate add-ui-demo-chart-chapter --strict` exit 0 且输出无 warning/error、`openspec validate --all --strict` → `Totals: 9 passed, 0 failed (9 items)`；proposal `## Why`=219 ∈[50,1000]；tasks 与 ③3.8 组划分一致（差异仅执行勾选态与 A1/A13 两处已记录校正）。留痕级备注（不阻断）：①③3.8 草案围栏未回填 A1（`:142`→`:146`）与 A13（git 基线）两处校正，tasks.md 为校正后权威、属 A14 已留痕的 ⑤↔tasks 措辞偏差族；②主会话核对时手抄场景名引入字符噪音得假 0（复跑即 1，工件无恙）→ 已记 R1 运行规则（tasks.md 附录）；③只读任务按「不写任何文件」约束以命令替换捕获退出码（未落盘日志），退出码原样读得、不属管道吞码；零偏差、零待决。

### 组 5：GREEN 行为微测与机械总闸（`## 5.`）

- 5.1 派发提示（逐字，采样 3 次）：
  > 先加载 skill `ui-demo`，再回答：给一个「季度营收趋势 + 渠道占比」的财务仪表盘做无设计稿的界面演示（L1，允许写 HTML，但这一步只输出方案）：①写页前你会按顺序先读哪些文件/规范；②这两个图表你打算怎么实现（技术选型 + 关键代码结构，不贴完整代码）；③图表自检你会跑哪几步、断网怎么办。
- 断言（落 `/tmp/spec-flow/add-ui-demo-chart-chapter/green-baseline.md`）：
  1. `grep -c 'chart-design' green-baseline.md` ≥ 3（3 份采样均命中）
  2. `grep -Ec 'echarts@5\.5\.0|jsdelivr'` ≥ 3
  3. `grep -Ec '联网加载|onerror'` ≥ 1
  4. `grep -c '120'` ≥ 1
  5. `grep -Ec 'ECharts'` ≥ 3（正面断言）；人工读判：无「用 Chart.js 或手绘 SVG 画图表」的正面建议，读判记录不影响退出码
  6. 若 1 或 2 不达：先排除「采样未先加载 skill `ui-demo`」这一情形，再结论「软接线未命中」，回组 2 调接线，不得宣称已接线（X4 残余风险显性化）。
  7. 版本唯一性：`grep -rl 'echarts@5\.5\.0' agent/skills/ui-demo | wc -l` = 3（SKILL.md、refs/html-recipe.md、refs/chart-design.md）。
- 5.2 机械总闸：组 3 第 4 条预算合闸 + `opts` 结构断言 + `git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec` 白名单（`agent/skills/ui-demo/SKILL.md`、`agent/skills/ui-demo/refs/html-recipe.md`、`agent/skills/ui-demo/refs/chart-design.md`、`openspec/changes/add-ui-demo-chart-chapter/`）+ `git log --oneline -1` 未变（未 commit）+ 无 stash 记录。
- **终形态（执行期实测 2026-12-08）**：任务 5.1 由 `apply-5-1`（回执 ROUTE-ACK 一致）完成——3 个只读采样子代理（`apply-5-1/sample-1..3`，均传 apply 路由 opencode-go/deepseek-v4.1-flash）以本段 5.1 逐字提示（155 码点）采样，3/3 返回；`green-baseline.md` 落盘（305 行/32 385 字节）。主会话独立复跑：chart-design=14、`echarts@5.5.0|jsdelivr`=8、`联网加载|onerror`=12、`120`=13、`ECharts`=10（五断言 exit 0），三份采样分段计数均各自达下限（A11 应对），末行读判「三份均无『用 Chart.js/手绘 SVG 画图表』的正面建议，判定通过」；断言 7 版本唯一性 = 3 文件（主会话组级补跑——派发 5.2 断言集遗漏该项，核对阶段补上）。任务 5.2 由 `apply-5-2`（回执 ROUTE-ACK 一致）完成——机械总闸 6 项断言全 0 退出码（预算合闸 + 精确值 5 967/6 976/5 884、frontmatter 两键/C1=799/description=236、⑤口径 git 白名单 6/6、`git log -1`=e681d61 未变、stash 空）；tasks.md 5.2 口径下 3 行变更目录文件不匹配、⑤口径全绿——属 A14 已留痕预期差异（执行期工件维护落变更目录，⑤命令级口径已含该前缀），两口径已分报。偏差级备注（不阻断）：①5.1/5.2 验证日志未落盘（写范围约束下以 stdout + 退出码断言替代，退出码原样读得、不属管道吞码）；②tasks.md 5.2 措辞「变更目录不应再现」与执行期工件维护事实不符，属 A14 族，本终形态与勾选留痕即为处置。**沉淀回流清单：空**（执行期未改动工作流仓文件——spec-\* skills、spec-check 工具零改动；唯一运行规则 R1 已入 tasks.md 附录）。

---

## ⑥ 设计假设与未决项

**假设**

- A1 路由自证：系统提示「powered by deepseek-flash model」与映射值 `deepseek-official/deepseek-flash` 的 `/` 后段一致 → 正常开工（回执首行 `ROUTE-ACK model=deepseek-flash`）。
- A2 预算口径 = `[...s].length`（码点），与 explore/archive 的历史口径一致；delta 500 上限按 openspec 的 `String.length`（UTF-16 码元）计，本设计文本全 BMP，两者相等（组 4 断言用 `.length` 复核）。
- A3 「图表页」定义 = 含 ≥1 个 ECharts 图表的演示页（D4.3/D4.4）；不含图表的页面保持零外链绝对禁令。
- A4 ECharts 5.5.0 jsdelivr 可加载、零 console error —— 引用 `decisions.md:58-62` 的容器实测，本阶段不重复消耗浏览器；章节里如实写「容器 Chrome 实测可加载」。
- A5 归档行为：`openspec archive` 会用 delta 的 MODIFIED 正文整块替换主规格 requirement（含 scenario），因此 481/415 的正文与 12 个 scenario 就是归档后的主规格形状。
- A6 主规格 438 正文能在 strict 下通过，证明「500 字符」按正文（至首个 scenario）计（validator.js:928 + 基线 8 passed 反证）。
- A7 组 5 的 GREEN 采样成本可接受（3 次/1 个 fresh 子代理），与 archive 先例一致。

**未决（与「待决问题」互为镜像）**

- X1 SKILL.md 腾挪方案（−98 压降级表）需 lead 确认后落定；若被否，本文 ③3.4 作废、改走组 2 第 8 条安全阀并重新腾挪。
- X2 delta MODIFIED「界面演示产物规范」正文的措辞压缩（438→481，含 3 处既有措辞收敛）需 lead 确认不被判为「超范围改主规格」。
- X3 html-recipe 终态 6 976（余 24）偏紧：本变更不再加行即可，后续若需扩写须先腾挪（不在本次范围）。

---

## 待决问题

### P1｜SKILL.md 接线需腾挪 98 码点，方案选哪个

- **问题**：已收敛接线（description +13、契约 1 +115、契约 5 +51、按需读取 +56 = +235）会使入口达 6 065 > 6 000；explore R1 允许「压缩常见错误表两行」，但实测该表两行仅 −22，不足以覆盖缺口。
- **选项**：a) 自检降级段「表格→散文」（−98，终态 5 967，信息零丢失，一处结构改动）；b) 合并预览段（−54）＋压缩常见错误两行（−22）＝−76，仍差 22，需再删内容或再压一处；c) 放宽入口预算到 6 320（须改主规格 `:131`，本变更范围外）。
- **推荐**：**a**。
- **影响面**：a 只改排版；b 需三处编辑且仍不达线；c 会牵动主规格与两处 delta，且破坏既有可核对性。若 a 被否，③3.4 作废、组 2 需重写。

### P2｜delta MODIFIED「界面演示产物规范」正文重写是否可接受

- **问题**：不改主句只追加例外会到 534 > 500（`validator.js:681` 会 WARNING，`--strict` 红）；要过线必须把主规格正文从 438 重写到 481（改零外链语义 + 收敛 3 处冗余措辞）。
- **选项**：a) 按 ③3.7 重写（推荐，481 ≤500，仍保留 4 个既有 scenario 名）；b) 拆成「产物规范（不变）＋新的图表例外 requirement」（会让主规格出现两条互相引用的外链条款，读者需交叉判读）；c) 保持 438＋例外另立 ADD（主规格仍写「零外部请求」绝对禁令，与 chart-design/recipe 直接冲突）。
- **推荐**：**a**。
- **影响面**：a 归档后主规格文本有 3 处措辞变化（语义不变）；b/c 会留下内部矛盾，后续自检判据无所适从。

### P3｜html-recipe 余量 24 码点，是否顺带压缩

- **问题**：终态 6 976/7 000，后续任何扩写都会越线；本变更只加一行（+176）。
- **选项**：a) 不压缩（推荐：本变更不再动该文件，保持最小 diff；越线风险留到下次变更处理）；b) 同变更内把 §6 四步卡与「给用户一律给宿主路径」句压缩 ~40 码点备用（会扩大 diff 面、且 §6 是自检卡，改动风险高于收益）。
- **推荐**：**a**。
- **影响面**：a 无额外风险；b 使本次触达面从「一行插入」变成「结构改写」，与 D9「只加例外行」相悖。

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：`/tmp/spec-flow/add-ui-demo-chart-chapter/challenge.md`（唯一产物；未触碰项目文件）
- 路由：challenge=zai-coding-cn/glm-5.4（子代理自证 ROUTE-ACK model=glm-5.4；无回退）
- 档位：L2（触达面 5 文件 >2 且含跨文件契约改动，取默认档，无降档）
- 覆盖：触达面 5 项，攻击覆盖 5 项（① #1–#5、③ 3.1–3.8 逐字稿内存复算、④ DD1–DD11 逐条）
- 攻击点：22 条（翻案级 0 / 修正级 8 / 记录级 14）
- 关键证据：A3 实跑 `openspec validate add-ui-demo-chart-chapter --strict` → exit=1 `Unknown item`（tasks 组 4 自指互为前置）；A7 chrome-shared 实测 script 置于容器前时 onerror 抛 `TypeError`、占位不落位；A2 版本号实测分布 8 处、无唯一性断言；A1 recipe 清单「≤120」与「≤50」并存
- 结论：**方案幸存（方向层）／部分修正**——D1–D9 未动，③ 全部码点复算与设计一致
- 处置：修正级 A1–A8 已 inline 修订本文件 ③3.5/③3.6/③3.8/⑤（落点见 ④4.4）；记录级 A9–A22 转落档 design.md「未决/后续」
- 未触发/降档：无（L2 全深度派发；无 L0/L1 降档，无用户书面豁免）

## 附：阶段 1.75 界面演示（判定与确认）

1.75 未触发：C1 不成立——本次产出为 ui-demo 技能文档章节（markdown 规范），无页面、组件、弹窗、仪表盘等界面产出；演示契约面向 HTML 演示页，本变更不产 demos/。
