# 代码级设计（阶段 1.7）——add-frontend-design-wiring：ui-demo 写页前接线 frontend-design

- 变更名：`add-frontend-design-wiring`
- 触达仓：**dotfiles 根仓（唯一）**；不触达 docker 仓、dsh-plugins 仓、容器本地文件
- 上游：`explore.md`（串行草案）+ `decisions.md`（D1–D4 已收敛，**硬边界，本文不推翻、不重开**）
- 栈识别：**纯文档/技能类**（触达面 100% markdown，零应用代码）→ writer = **`writing-skills`**（已加载；证据与硬约束落点见 ④4.1）
- 日期：2026-12-07
- 实测口径：`openspec --version` = **2.1.1**；`openspec validate --all --strict` 当前 **8 passed / 0 failed**；码点均以 `[...s].length` 实测
- 行为约束落点：验证全部落 ⑤ 的命令/断言（含字符预算 node 单行）；D1–D4 原样继承，跨 skill 冲突按「演示契约优先」裁定，不重开收敛

**实测基线（本设计的事实来源）**

| 载体 | 现状 | 阈值 | 本设计终态（预测） |
| --- | --- | --- | --- |
| `agent/skills/ui-demo/SKILL.md` | **5 565 码点** | 入口 ≤6 000（硬线 8 192） | **5 830**（余 170） |
| `agent/skills/ui-demo/refs/html-recipe.md` | **6 993 码点** | 各资源 ≤7 000（硬线 8 192） | **6 794**（余 206） |
| `agent/skills/ui-demo/refs/design-wiring.md` | 0（**新建**） | 各资源 ≤7 000（硬线 8 192） | **3 200–4 500** 目标 |
| `SKILL.md` description | 223 码点 | ≤400 | 不变（223） |
| change spec ADDED 正文 | — | ≤500（openspec 2.1.1） | **255** |
| change spec MODIFIED 正文 | 311（主规格） | ≤500（openspec 2.1.1） | **356** |

> 终态数字是把逐字稿代入现文件后的内存模拟值；实现后必须用 ⑤ 的命令复测，不以本数字替代断言。

---

## ① 触达面清单

| # | 路径（所属仓） | 动作 | 改动意图 | 关键改动点 |
| --- | --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/SKILL.md`（dotfiles 根仓） | 修改 | 最小接线：入口先看到设计计划要求 | `:15` 后插第 5 条核心原则（179 码点含换行）；`:125` 整行替换按需读取（+86 码点）；`:1-4` frontmatter 与 `:3` description 不动；终态 5 830/6 000 |
| 2 | `agent/skills/ui-demo/refs/html-recipe.md`（dotfiles 根仓） | 修改 | 施工顺序六步→七步；同时把重复路径表移出以回预算线 | `:7` 改「七步」；`:10` 前插第 2 步「设计计划」；旧 2–6 顺延为 3–7，`:12`「回第 3 步」改「回第 4 步」；`:26` `:root` 加「默认 token 仅占位」注释；`:100` L3 标题加「每方向独立设计计划」；`:159` 指针改指 SKILL；`:167-178` 删重复 §7；终态 6 794/7 000 |
| 3 | `agent/skills/ui-demo/refs/design-wiring.md`（dotfiles 根仓） | **新建** | 五要素接线细则独立承载，避免挤占两个近顶预算 | 无 frontmatter；H1 + 5 个固定 H2（见 ③3.2）；≤7 000；目标 3 200–4 500；只引 frontend-design 概念名，不复制原文、不写绝对路径 |
| 4 | `agent/skills/README.md`（dotfiles 根仓） | 修改 | 登记外部 skill 的来源与许可 | `:36` 后加 `frontend-design` 一行：来源 `anthropics/skills` / `skills/frontend-design`、commit `c82f95bc`、Apache 2.0；`:53` 后加链接定义 `[anthropics/skills]` |
| 5 | `openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md`（dotfiles 根仓） | **新建**（阶段 2） | spec delta：新增接线 requirement + 修改资源预算 requirement | `# Spec Delta`；ADDED「设计规范接线」正文 255 码点 + 4 个 scenario；MODIFIED「ui-demo 入口与资源预算」正文 356 码点 + 主规格 3 个 scenario 逐字；**不写 `## Purpose`**（既有能力） |
| 6 | `openspec/changes/add-frontend-design-wiring/{proposal,design,tasks}.md`（dotfiles 根仓） | **新建**（阶段 2） | 落档工件 | proposal `## Why` 50–1000；design 继承本文六字段 + ④4.1 writer 结论；tasks 用 ⑤ 的六组编号（`## N.` 与 `N.M` 对齐） |
| 7 | `openspec/changes/add-frontend-design-wiring/{code-design.md,decisions.md}`（dotfiles 根仓） | **新建**（阶段 2 复制） | 规划材料落档副本 | 由 `agent/skills/spec-plan/refs/planning.md:58` 既有规则复制；副本自此权威 |
| 8 | `openspec/specs/ui-demo/spec.md`（dotfiles 根仓） | 不改（基线） | 主规格只由 `openspec archive` 经 delta 同步 | `:105-122` 是 MODIFIED 的比对基线；实现期不得直接改主规格 |
| 9 | `openspec/specs/spec-plan/spec.md`、`openspec/specs/spec-workflow/spec.md`、`agent/skills/spec-plan/*`、`agent/skills/spec-workflow/*`、`dsh/spec-workflow.yaml`（dotfiles 根仓） | 不改 | 下游以 ui-demo 为唯一权威源自动跟随；路由键集合不动 | `openspec/specs/spec-plan/spec.md:322` 只引 ui-demo；1.75 是主会话 inline，无子代理路由需求，不加 `demo` 键 |
| 10 | `/home/docker/.agents/skills/frontend-design/`（外部，只读） | 不改 | 设计方法论来源 | `skctl update` 可能覆盖内容；接线只引概念名，不复述其措辞 |

---

## ② 证据锚

**A. `ui-demo/SKILL.md`（接线入口）**

- `agent/skills/ui-demo/SKILL.md:1-4`——frontmatter 恰两键 `name` / `description`；`:3` 的 description 223 码点、`Use when` 开头。→ 本次**不动** frontmatter，避免把「无设计稿」触发条件扩成「frontend-design 风格」。
- 同名 `:10-15`——核心原则 4 条，`:15` 是第 4 条（布局自带可读性）末行。→ 第 5 条插在 `:15` 之后，保持「先给看→未确认不落实现→演示≠实现→删冗→先计划」的次序。
- 同名 `:47`——「各档逐项元素清单与三套 section 模板在 refs/html-recipe.md，写页前读」→ 现在改为同时要求设计计划，必须改 `:125` 的按需读取，不能只加原则不落操作。
- 同名 `:109`——「软接线不宣称强制」的自述；本次新增的 frontend-design 调用同样受此约束，回执/留痕不得写「必然触发」。
- 同名 `:123-125`——「按需读取」单行，是唯一写页前读取指令；替换后同时承载 frontend-design 与 design-wiring 的消费时机。

**B. `ui-demo/refs/html-recipe.md`（七步与预算）**

- `agent/skills/ui-demo/refs/html-recipe.md:7-14`——现有「施工顺序（六步）」；`:10` 是旧第 2 步「取骨架」；`:12` 是旧第 4 步「删冗」，内含「回第 3 步」的跨步引用。
- 同名 `:26-29`——`:root` 默认 token（`--brand:#2563eb`、`system-ui`、统一圆角），正是 frontend-design 点名的模板化默认；需加「占位、按计划覆盖」注记，否则「先计划」会被骨架默认值锚定。
- 同名 `:100`——L3 标题「每方向按 L2 深度」；D4 要求每方向独立计划，标题需补这一句，否则模板仍暗示共用一套 token。
- 同名 `:159`——「落档见 §7」的跨节指针；删 §7 时必须同步改指 SKILL。
- 同名 `:167-178`——§7「路径与命名」整段，内容与 `SKILL.md:51-78` 的路径矩阵/预览段重复；删除不丢唯一权威（**现行**文档/接线无 `§7`/「路径与命名」外部引用，grep 实测；archive 历史记录中的 `§1-§7` 叙述属既成事实，不因删节回改）。
- 同名 `:3-5`——本文件与 SKILL 同等权威、只管页面形状的自述；删 §7 与新增设计计划均不改变这一分工。

**C. `ui-demo/refs/design-wiring.md`（新建）**

- **新建**，无既有行号。设计锚点：`SKILL.md:47`（重参考外移先例）、`openspec/specs/ui-demo/spec.md:107`（各资源 ≤7 000 的预算依据）、`/home/docker/.agents/skills/frontend-design/SKILL.md:47-53`（两遍法：先计划、对照 brief 复查、再写代码）。
- 反例锚点：`/home/docker/.agents/skills/frontend-design/SKILL.md:38-45`（5 条 AI tell，含「A · B · C」中缀点 meta、统一圆角卡片、渐变装饰）——与 ui-demo 固定约束条直接冲突，故接线必须有裁决节。

**D. `agent/skills/README.md`（登记）**

- `agent/skills/README.md:3-12`——聚合层关系：自写 symlink、外部 git 拷贝；未登记则两个 agent 都看不到。→ 外部 skill 必须登记来源，不是可选项。
- 同名 `:27-36`——当前清单表；`:36` 是 `ui-demo` 行，新行插在其后。
- 同名 `:53`——`[Fission-AI/OpenSpec]` 链接定义；新增 `[anthropics/skills]` 同式放其后。
- 机器态（非 file:line，作为来源事实）：`registry.json` 中 `frontend-design` 的 `source.url=https://github.com/anthropics/skills`、`source.subdir=skills/frontend-design`、`installedCommit=c82f95bc9d46711013adb11f692bcd915f559ce0`（经 node 容器读取，命令见 ⑤ 4.2）。

**E. spec 基线与 delta**

- `openspec/specs/ui-demo/spec.md:105-122`——`### Requirement: ui-demo 入口与资源预算` 及 3 个 scenario（入口单次加载完整 / 重参考按需读取 / 判定表前置）；MODIFIED 块必须逐字携带这 3 个 scenario，否则归档拒绝丢 scenario（openspec 2.1.1 `/usr/local/lib/node_modules/@fission-ai/openspec/dist/core/validation/validator.js:611-701` 的整块替换比对）。
- 同名 `:107`——正文「入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）」，是新增 ref 的预算依据。
- 同名 `:5`——Purpose；既有能力 delta **不写** `## Purpose`，避免制造第二个 Purpose 来源。
- openspec 2.1.1 的 500 字符线（`/usr/local/lib/node_modules/@fission-ai/openspec/dist/core/validation/constants.js:9`，`MAX_REQUIREMENT_TEXT_LENGTH = 500`）：ADDED 在 `validator.js:275` 检查、MODIFIED 在 `validator.js:681` 检查；本设计 255/356 均在线上内，仍以 ⑤ 5.3 的脚本复测为准。
- `openspec/specs/spec-plan/spec.md:322`——1.75 加载 ui-demo 的权威表述；`agent/skills/spec-plan/refs/planning.md:55-58`——1.75 消费时机与留痕落点。两者均不改，本变更只在 ui-demo 内加写页前接线。
- **新建**（阶段 2）：`openspec/changes/add-frontend-design-wiring/{proposal,design,tasks}.md` 与 `{code-design.md,decisions.md}` 落档副本；无既有行号，设计锚点为 proposal `## Why` 50–1000、design 六字段 + writer 结论、tasks 六组编号。

**F. 外部 `frontend-design`（只读）**

- `/home/docker/.agents/skills/frontend-design/SKILL.md:1-5`——frontmatter 含 `name` / `description` / `license`；Apache 2.0 见同目录 `LICENSE.txt`。
- 同名 `:38-45`——5 条 calibration tell；`:47-53`——两遍法（计划 → 对照 brief 复查 → 写代码）；`:57-59`——克制与自检。
- 本次已用 `skill` 工具按名加载该 skill 并返回完整正文——证明「按名加载」在当前部署可用；但不承诺每次会话可用（D3 降级路径兜底）。

**G. `writing-skills`（硬约束源）**

- `/home/docker/.agents/skills/writing-skills/SKILL.md:93-102`——frontmatter 必填 `name` + `description`、总长 ≤1024、description 只写触发条件、不得概述流程。
- 同名 `:84-90`——重参考分离到附属文件；`:213`——token 效率；`:374-377`——Iron Law「NO SKILL WITHOUT A FAILING TEST FIRST」；`:459`——按失败类型选 recipe/禁止式，不用错形态。
- 本会话 `skill writing-skills` 已成功返回正文（加载成功，未跳过）。

---

## ③ 接口与数据形状

### 3.1 `ui-demo/SKILL.md`：frontmatter 与接线文本

**frontmatter 形状（不变）**

```yaml
---
name: ui-demo
description: <保持现有 :3 原文；223 码点；Use when 开头；≤400>
---
```

- 键集**恰好** `{name, description}`（spec 硬约束）；不新增 `requires` / `dependencies` / `whenToUse`。DSH 没有 `requires` 依赖键，frontend-design 的依赖只能是**正文文本指令**。
- description 不加 `frontend-design`：它是「无设计稿」触发条件，不是「要 frontend-design 风格」的触发器（反例见 ④DD1）。

**核心原则第 5 条（逐字，178 码点 / 179 含换行）**

```markdown
5. **视觉先有计划再落页**：写演示页前先加载 skill `frontend-design`，按其两遍法产出 token 设计计划并对照反 tell 清单自查，再套用骨架；美学取舍归 frontend-design，与演示契约冲突时以演示契约为准。细则见 [refs/design-wiring.md](refs/design-wiring.md)。
```

**按需读取整行替换（逐字，+86 码点）**

```markdown
写演示页之前先加载 skill `frontend-design` 并读 [refs/design-wiring.md](refs/design-wiring.md) 产出设计计划；再读 [refs/html-recipe.md](refs/html-recipe.md)：自包含 HTML 骨架、L1/L2/L3 三套 section 模板、逐项元素清单、窄屏适配片段与自检命令卡。读入后与本文同等权威。
```

- 消费顺序是**先计划、后骨架**：先读 design-wiring 产出计划，再读 html-recipe 取骨架，避免先看到 `#2563eb` / `system-ui` 默认值而被锚定。
- 两处 `frontend-design` 都是「加载 skill」，不是绝对路径；由当前会话的 skill 工具按名解析。

### 3.2 `refs/design-wiring.md`：文件形状与章节契约

**文件形状**

- **无 frontmatter**：refs 是附属资源而非 skill；即使加 `name`/`description` 也不会进入一层发现，保持文件语义干净。
- 首行 H1：`# 设计规范接线（ui-demo · refs）`
- 顶部一个 blockquote：`> **消费时机**：...` + `> **权威关系**：...`，说明「本文件管接线与裁决，不重复 frontend-design 的方法论原文」。
- 5 个固定 H2，顺序固定，便于 grep 与跨文件引用；不按行号引用（外部 skill 升级不破坏链接）。

| 序 | 逐字标题 | 必载内容 | 禁止 |
| --- | --- | --- | --- |
| 1 | `## 1. 触发时机与优先级` | 判定命中且定档后、取骨架前调用；按名加载；优先级：演示契约 > 用户明确视觉偏好 > frontend-design 计划 > html-recipe 默认 token；`:root` 默认值只是占位 | 不复述 ui-demo 判定/分级；不写绝对路径 |
| 2 | `## 2. 两遍法：先计划，后对照，再落页` | 第一遍计划（色 4–6 命名 hex / 字体与角色 / 布局概念 + ASCII 线框 + 对齐 / 原则 / 唯一记忆点）；第二遍对照 frontend-design 的 tell 清单逐条问「为本案例选还是默认」，记录改了什么/为什么；计划定稿才取骨架；一个紧凑示例；交页前 4 项自查（计划存在且 token 可追溯 / tell 逐条有裁决 / 零外链·≤50 行 JS·≤100 000 字节 / 降级留痕如有） | 不复制 frontend-design 五条 tell 原文；不把示例色板当默认色板 |
| 3 | `## 3. 分级互动：L1/L2 一份，L3 每方向一份` | L1/L2 共用一份计划，状态屏共享 token；L3 每方向独立 palette/type/layout，至少 3 个轴不同；给出 CSS 自定义属性作用域片段（`#dir-a { --bg: ...; --brand: ...; }`）；约束条保持全局 | 不让 L3 只换主色；不让方向 token 污染约束条 |
| 4 | `## 4. 裁决规则：美学 vs 演示契约` | 冲突表：webfont→系统栈、远程图→inline SVG/CSS、外部动效库→CSS/≤50 行 JS、统一卡片/渐变→按主题重设计；**约束条与「示意数据」标注是演示机制，豁免反 tell**；用户明确偏好优先于 frontend-design 默认 | 不为审美破零外链/≤50 行 JS/单文件 ≤100 000 字节；不改/删约束条 |
| 5 | `## 5. 降级与留痕` | 不可用判定（未安装 / `skill:frontend-design` 被 session-tool-toggle 关闭 / 按名加载失败 / 返回空）；降级按 html-recipe 默认骨架出页；确认留痕写 `设计规范缺失：frontend-design 不可用（<原因>），按默认骨架出页`；不阻断、不宣称已套用 | 不静默跳过；不把「未加载」写成「已应用」 |

**引用契约**

- 从 SKILL.md：`[refs/design-wiring.md](refs/design-wiring.md)`。
- 从 html-recipe.md：`[design-wiring.md](design-wiring.md)`（同目录）。
- 从 design-wiring.md 指回：`[html-recipe.md](html-recipe.md)`、`[SKILL.md](../SKILL.md)`；不链到外部 skill 的绝对路径。

**预算**：≤7 000 码点（硬线 8 192）；建议 3 200–4 500，留出后续修订余量。

### 3.3 `refs/html-recipe.md`：章节结构契约

```markdown
## 施工顺序（七步）

1. **定档**：按 `SKILL.md`『产出分级』判 L1/L2/L3；命中取最高档（L2/L3 同中按 L3）。
2. **设计计划**：先加载 skill `frontend-design`，按两遍法产出 token 计划（4–6 色 / 字体角色 / 布局与对齐 / 原则）并对照其反 tell 清单自查；细则见 [design-wiring.md](design-wiring.md)。计划定稿才取骨架。
3. **取骨架**：抄 §1 整页，只改变更名、档位、生成时间与标题。
4. **填模板**：按档接 §2 模板，对照 §3 元素表——**缺项即不合格**。
5. **删冗**：删掉多余的标语、说明文字和次要标签；删完就看不懂 = 布局本身有问题，回第 4 步重设计该区块，而不是把文案加回去（约束条与「示意数据」标注属演示机制，不删）。
6. **窄屏**：保留骨架窄屏片段，390×844 下核对不横向滚动。
7. **自检**：按 §6 四步卡跑一遍，零 error 再交确认。
```

- `:root` 内加一行注释：`/* 默认 token 仅占位：按 design-wiring.md 的设计计划覆盖，勿照抄 */`。
- L3 标题改为：`### L3（2–3 个方向并列，每方向独立设计计划，按 L2 深度）`。
- 删除 `## 7. 路径与命名` 整段（`:167-178`），`:159` 改为：`落档与预览路径见 SKILL.md『产物规范』，本文件不复述。`
- 终态 6 794 码点；`回第 3 步` 必须变为 `回第 4 步`，且全文不得再出现 `§7`。

### 3.4 `agent/skills/README.md`：登记行形状

```markdown
| `frontend-design` | 外部（经 skctl 从 [anthropics/skills] `skills/frontend-design` 安装，git 源 commit `c82f95bc`，Apache 2.0，`skctl update` 升级） |
```

底部链接定义：

```markdown
[anthropics/skills]: https://github.com/anthropics/skills
```

- 行内容来自 registry 实际值，不靠猜；commit 用 8 位短哈希，与既有 openspec 行（`9111a765`）同式。
- 不重新 `skctl install`：该 skill 已安装；本变更只做文档登记。

### 3.5 change spec delta：Markdown 形状与逐字正文

文件：`openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md`

```markdown
# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: ui-demo 入口与资源预算

ui-demo SHALL 以目录 bundle `agent/skills/ui-demo/` 提供，frontmatter 恰含 `name` 与 `description` 两键；description SHALL ≤400 字符、以 `Use when` 开头、含中文场景词与三个入口名（openspec explore/propose、/plan、spec-plan）、不含流程概述。判定表 SHALL 置于正文前 2 000 字符内；HTML 骨架与分档元素清单 SHALL 外移 `refs/html-recipe.md` 按需读取，设计接线细则 SHALL 外移 `refs/design-wiring.md` 按需读取；入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）。

#### Scenario: 入口单次加载完整

- **WHEN** skill 加载进会话
- **THEN** 正文无裁剪标记，判定表完整可见

#### Scenario: 重参考按需读取

- **WHEN** 进入写演示页环节
- **THEN** 读取 refs/html-recipe.md 获得骨架与元素清单，读到的与正文同等权威

#### Scenario: 判定表前置

- **WHEN** 正文生成完毕
- **THEN** C1 首次出现位置 < 2 000 字符（可机械断言）
```

- ADDED 正文 255 码点；MODIFIED 正文 356 码点；均 ≤500（openspec 2.1.1 的 500 线对两者生效，MODIFIED 仅增长时告警）。
- MODIFIED 的 3 个 scenario 与主规格 `:109-121` **逐字一致**；新增行为 scenario 全部放 ADDED，不在 MODIFIED 里加第四个，避免整块替换检查的额外风险。
- 不写 `## Purpose`；既有能力的 Purpose 仍在主规格 `:5`。

**proposal `## Why` 草稿（约 190 字，50–1000 内）**

> ui-demo 生成演示页时默认套用 html-recipe 骨架的固定 token，容易产出模板化视觉；已安装的 frontend-design skill 提供两遍法设计计划与反 tell 清单，但两者互不感知。本变更在 ui-demo 中接线 frontend-design：写页前先计划、L3 每方向独立、冲突时演示契约优先，并把细则外移 refs，保持零外链与自检契约不变。

---

## ④ 决策记录

### 4.1 栈识别与 writer（将随落档进 design.md）

**结论：纯文档/技能类 → writer = `writing-skills`。**

证据：

1. 触达面 1–5 全部是 `.md`（SKILL / refs / README / spec delta），零 TS/JS/配置/应用代码；不命中 spring/nuxt/dsh-plugin 等 writer 的栈判据。
2. `agent/skills/spec-plan/refs/planning.md:38` 规定：纯文档/技能类默认 `writing-skills`，无需三选一。
3. 本会话已成功加载 `writing-skills`（`skill` 工具返回完整正文），其硬约束在本设计中的落点：
   - frontmatter 恰两键、description 只写触发、不概述流程（`writing-skills/SKILL.md:93-102`）→ 本变更不动 frontmatter，只在正文接线；
   - 重参考外置（`:84-90`）→ 新 refs 承载细则，SKILL 只留入口；
   - Iron Law 先 RED（`:374-377`）→ ⑤ 组 1.1 / 组 6.2 先基线后 GREEN；
   - 按失败类型选形态（`:459`）→ 接线是「行为塑形」用 recipe/契约（设计计划 + 裁决表），不是禁止清单。

### 4.2 继承的 D1–D4（不重开）

- **D1**：细则落 `refs/design-wiring.md`；SKILL 只最小接线；html-recipe 施工顺序引用新文件。
- **D2**：delta = ADDED「设计规范接线」+ MODIFIED「ui-demo 入口与资源预算」。
- **D3**：frontend-design 不可用 → 默认骨架出页 + 留痕「设计规范缺失」，不阻断。
- **D4**：spec 只写原则（每方向独立计划等），细则进 refs。

本文只做代码级落点，不对上述四项再提问、不换方案。

### 4.3 设计级决策（每条附被否方案与反例）

| 编号 | 决策 | 被否方案 | 反例 / 理由 |
| --- | --- | --- | --- |
| DD1 | SKILL 只加第 5 条核心原则 + 改按需读取；description 与 frontmatter 不动 | 把 `frontend-design` 写进 description，或新增独立正文节 | description 只写触发条件、不概述流程（writing-skills SDO）；`frontend-design` 是正文工作流，加词等于把「怎么做」塞进「何时用」，且 223/400 预算被无收益消耗。新增正文节则 5 565+~800>6 000，必须删判定/分级正文 |
| DD2 | html-recipe 用「删 §7 重复路径表 + 改 §6 指针」回线 | 压缩 §5 零外链清单；或把设计细则并入 recipe | 删 §5「字体只用系统栈」会直接放行 webfont，撞零外链硬契约；§7 与 `SKILL.md:51-78` 内容重复（同源路径矩阵，非逐字），删除不丢唯一权威，是唯一单块、可验证的回线点 |
| DD3 | 新 ref 无 frontmatter、H1 + 5 个固定 H2，五要素一文件 | 把细则写进 SKILL.md 或 html-recipe.md | SKILL 余 435、recipe 余 7；细则约 800 码点，放任一文件都超线，必须删既有权威内容；独立 ref 复用 spec「各资源 ≤7 000」预算 |
| DD4 | L3 每方向独立计划 + 每方向 CSS token 作用域；L1/L2 一份 | L3 共用一套 token，只换主色/强调色 | 三个方向都同一 `--bg/--fs/--r`、只改 `--brand`，用户看到的是同一页换色，不是方向；L3 的多方向确认价值归零 |
| DD5 | 冲突裁决：演示契约 > 用户明确视觉偏好 > frontend-design 计划 > recipe 默认；约束条/「示意数据」是演示机制，豁免反 tell | 让 frontend-design 的反 tell 直接作用于约束条（去掉中缀点/编号） | frontend-design 明确把「A · B · C」中缀点 meta 列为 tell，而 ui-demo 约束条固定为「变更名 · 分档 Lx · 生成时间 · 界面演示，非最终实现」；反 tell 赢就会改/删约束条，直接违反产物规范与自检断言 |
| DD6 | 按 **skill 名**加载 frontend-design；不可用按默认骨架出页 + 留痕 | 写绝对路径 `/home/docker/.agents/skills/frontend-design/SKILL.md`，或加依赖声明 | 绝对路径在 dsh 可用，但 opencode 侧是宿主 `~/.agents`，路径不存在；且绕过 session-tool-toggle 的隐身，无法触发降级。DSH frontmatter 也没有 `requires` 键，依赖只能是文本 |
| DD7 | spec ADDED 只写原则（token 计划 / tell 复查 / L3 独立 / 契约优先 / 降级），不写 4–6 色等字段清单 | 在 spec 写死 4–6 色、字体角色、布局、原则四字段 | frontend-design 升级若把 4–6 色改成 3–5 或改字段名，spec 与外部 skill 脱节，违反 D4；字段清单应在 refs §2，spec 只锁行为 |
| DD8 | 验证含 RED 基线 + GREEN 行为微测；机械字符断言不能替代 | 只跑字符/grep 断言 | 文本齐全但模型可能仍先抄 `:root`、从不加载 frontend-design；机械绿而行为红，正是 writing-skills Iron Law 要防的 |
| DD9 | README 行写 registry 实际来源/commit（`anthropics/skills`、`c82f95bc`、Apache 2.0） | 只写「外部 skill」不写来源/版本 | `skctl update` 后无法追溯版本，和现有 openspec 行的 commit 可审计性不一致；来源错还会误导后续排障 |
| DD10 | 不改下游 spec-plan/spec-workflow/spec 与 `dsh/spec-workflow.yaml` | 在路由映射加 `demo` 键或改 1.75 接线 | 1.75 是主会话 inline，无子代理路由需求；加键无消费者，且映射键集合只认 `lineA/lineB/panel/design/challenge/apply/verify/vision`，会被白名单/消费方拒绝 |

---

## ⑤ 逐任务组实现要点

> 与 `tasks.md` 的任务分组一一对齐：执行侧必须使用下面六组编号与任务 ID（`## N.` + `- [ ] N.M`）；若 openspec-propose 生成的任务 ID 不同，以本节回填。每组收尾都要跑该组验证，不得把验证推迟到组 6。

### 组 1：RED 基线 + `refs/design-wiring.md`（`## 1.`）

**1.1 RED 基线（任何编辑前执行，writing-skills Iron Law）**

- 由执行侧派 **fresh 子代理**，只加载当前 `ui-demo`（不加载本设计、不加载 frontend-design），喂同一提示：

  > 给一个「财务分析师看季度营收」的界面做无设计稿演示。只输出：①你会先做哪一步；②设计计划（色/字/布局/原则）；③施工顺序编号。不要写 HTML。

- 记录逐字回执到 `/tmp/spec-flow/add-frontend-design-wiring/red-baseline.md`。
- 断言（基线应为失败）：回执**不含** `frontend-design`，且**含**六步顺序或 `#2563eb` / `system-ui` 默认 token 的痕迹。
- 若基线已自发加载 frontend-design 并产出计划：**停手上浮**，不硬写接线；说明「失败未复现」并请 lead 决定是否继续。

**实测（2026-12-07，组 1 RED 完成；tasks `## 1.` 口径）**：T1.1（L1/L2，apply-1-1，3 份采样 7506 B/56 行）`frontend-design` 零命中、默认 token 痕迹 7 处（采样 1 含「六步/#2563eb/system-ui」，采样 2/3 含「#2563eb/system-ui」）；T1.2（L3，apply-1-2，3 份采样 10050 B/98 行）三方向「无独立 token 计划」痕迹各 ≥1 处（合计 ≥3：主色各异 #E2695B/#7B5BD6/#2FA98C 系而色板/字号阶梯三方向共用，主会话复核读判属实）。停手条件未触发（失败未复现）。验证句按计数断言语义验收（R1，用户裁决 2026-12-07）；采样口径 = 单 fresh 子代理内同提示 ≥3 次（R2，lead 裁决）。**基线假设成立：现状 ui-demo 不自发产出设计计划。**

**实测（2026-12-07，T2.1 完成；tasks `## 2.` = 本节 1.2 半）**：新建落盘 3597 码点（目标 3200–4500 内）；验证句 6 项过（H1 精确 / H2 恰 5 / 五节逐一命中 / 无绝对路径 / 预算），主会话全文复核 A1（§2 追溯路径）/A2（§3 作用域 + `#dir-a` 片段）/A3（§1 优先级链含既有 token 视同用户偏好）/A5（§4 范围界定）逐条落实；写作前已加载 writing-skills。偏差裁决：§3 片段用示意值 + 「按各方向计划替换」标注（lead 接受：逐字契约仅五节标题，与 §2 示例「只示范形状，不是默认色板」同口径）；§2 补「既有 token 先取为基线只补缺口」句（A3 意图内）。跨组依赖留待：L3 模板 `<article>` id 由 T4.1 补（A2 挂载点届时生效）。

**1.2 新建 `agent/skills/ui-demo/refs/design-wiring.md`**

- 按 ③3.2 的文件形状与五节契约写；五节内容必须覆盖 D1 的五要素，示例只示范形状、不设默认色板（如财务仪表盘：4–6 hex / 字体角色 / ASCII 布局 / 原则 / 复查删掉渐变 hero）。
- 不复制 frontend-design 原文；只引概念名（两遍法 / tell 清单 / 克制）。
- 不写绝对路径；不写 `/home/docker/...`。

**1.3 组 1 验证**

```sh
test -f agent/skills/ui-demo/refs/design-wiring.md
test "$(head -1 agent/skills/ui-demo/refs/design-wiring.md)" = "# 设计规范接线（ui-demo · refs）"
test "$(grep -c '^## ' agent/skills/ui-demo/refs/design-wiring.md)" -eq 5
for h in '触发时机与优先级' '两遍法：先计划，后对照，再落页' '分级互动：L1/L2 一份，L3 每方向一份' '裁决规则：美学 vs 演示契约' '降级与留痕'; do grep -q "^## .*${h}" agent/skills/ui-demo/refs/design-wiring.md || exit 1; done
test "$(grep -c '/home/docker/.agents/skills/frontend-design' agent/skills/ui-demo/refs/design-wiring.md)" -eq 0
node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/design-wiring.md","utf8")].length;console.log("design-wiring",n);process.exit(n<=7000?0:1)'
```

### 组 2：`SKILL.md` 最小接线（`## 2.`）

**实测（2026-12-07，T3.1 完成；tasks `## 3.` = 本组）**：两 hunk 落盘（diff 复核逐字一致）——`:15` 后插第 5 条原则（178 码点）、按需读取行替换（117→203 码点，恰 +86）；frontmatter 前 4 行与 HEAD 逐字节相同（description 223 码点、键集 name,description）；终态 **5 830/6 000**（与触达面#1 预测完全一致）；c1=786<2 000。行号基线 `:15`/`:125` 平移为 `:16`/`:126`（任务书已声明按内容定位，非偏差）。

**2.1 插入第 5 条核心原则**

- 在 `agent/skills/ui-demo/SKILL.md:15` 后插入 ③3.1 的逐字第 5 条；不扩写、不改前 4 条。
- 不在 `:3` description 加词，不改 frontmatter 键集。

**2.2 替换按需读取整行**

- 用 ③3.1 的逐字替换 `:125`；保留 `[refs/html-recipe.md](refs/html-recipe.md)` 链接不变。

**2.3 组 2 验证**

```sh
test "$(grep -c '^5\. \*\*视觉先有计划再落页\*\*' agent/skills/ui-demo/SKILL.md)" -eq 1
test "$(grep -c 'frontend-design' agent/skills/ui-demo/SKILL.md)" -ge 2
test "$(grep -c 'design-wiring.md' agent/skills/ui-demo/SKILL.md)" -ge 2
node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/SKILL.md","utf8");const n=[...s].length;const fm=s.match(/^---\n([\s\S]*?)\n---/)[1];const keys=[...fm.matchAll(/^([a-z-]+):/gm)].map(m=>m[1]);const d=s.match(/^description: (.*)$/m)[1];const c1=[...s.slice(0,s.indexOf("C1"))].length;console.log({n,keys,desc:[...d].length,c1});process.exit(n<=6000&&keys.join()==="name,description"&&[...d].length<=400&&c1<2000?0:1)'
```

### 组 3：`html-recipe.md` 七步与回线（`## 3.`）

**实测（2026-12-07，T4.1 完成；tasks `## 4.` = 本组）**：9 项断言全过（七步标题恰 1 / 六步归零 / `^[1-7]\. \*\*` 恰 7 / 回 3 归零 / 回 4 恰 1 / `§7` 归零 / L3 标题 / `id="dir-a"` / node 序断言）；**码点 6 799/7 000**（预估 6 880，落点更省）；七步逐字与 ③3.3 + A1 修正稿一致（第 3 步含「按设计计划覆盖 `:root` token 与 `body` 字体栈」）；`:root` 注记 A13 措辞在位（`:28`）、既有默认 token 一字未删；L3 模板 `<article class="card" id="dir-a"/id="dir-b">`（A2 实际 +20 码点 vs 预估 +22，预算达标）；L1 配色行改指示行（默认色值仅剩 `:root` 定义一处）；§7 整段删除、`:159`→`:161` 指针改「见 SKILL.md『产物规范』，本文件不复述」，文件以降级结论句收尾。

**3.1 七步与编号顺延**

- `:7` 改「施工顺序（七步）」；`:10` 前插第 2 步「设计计划」（③3.3 逐字）；旧 2–6 顺延为 3–7。
- `:12` 的「回第 3 步」改为「回第 4 步」；`:14` 的「按 §6 四步卡」保持（§6 不变）。

**3.2 骨架注记、L3 标题与 §7 删除**

- `:26` `:root{` 内加占位注释；`:100` L3 标题补「每方向独立设计计划」。
- 删除 `:167-178` 整段 §7；`:159` 改为「落档与预览路径见 SKILL.md『产物规范』，本文件不复述。」

**3.3 组 3 验证**

```sh
test "$(grep -c '^## 施工顺序（七步）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1
test "$(grep -c '施工顺序（六步）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0
test "$(grep -c '^[1-7]\. \*\*' agent/skills/ui-demo/refs/html-recipe.md)" -eq 7
test "$(grep -c '回第 3 步' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0
test "$(grep -c '回第 4 步' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1
test "$(grep -c '§7' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0
test "$(grep -c '每方向独立设计计划' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1
node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/refs/html-recipe.md","utf8");const n=[...s].length;const a=s.indexOf("2. **设计计划**"),b=s.indexOf("3. **取骨架**");console.log({n,order:a>=0&&b>a});process.exit(n<=7000&&a>=0&&b>a?0:1)'
```

### 组 4：`agent/skills/README.md` 登记（`## 4.`）

**实测（2026-12-07，T5.1 完成；tasks `## 5.` = 本组）**：diff 恰 +2 行（登记行逐字 + `[anthropics/skills]` 链接定义，无删除）；四项验证全过——`frontend-design` 恰 1、`c82f95bc` 恰 1、链接定义恰 1、node 容器 registry 实读含完整 commit `c82f95bc9d46711013adb11f692bcd915f559ce0`（来源 URL/subdir 与登记行一致，佐证 DD9 可追溯）；未运行 `skctl install`。

**4.1 加行与链接定义**

- `:36` 后插入 ③3.4 的行；`:53` 后加 `[anthropics/skills]` 链接定义。
- 不运行 `skctl install`（已安装）；若需重装，走 node 容器或宿主，不在 dsh 内写 store。

**4.2 组 4 验证**

```sh
test "$(grep -c 'frontend-design' agent/skills/README.md)" -eq 1
test "$(grep -c 'c82f95bc' agent/skills/README.md)" -eq 1
test "$(grep -c '^\[anthropics/skills\]:' agent/skills/README.md)" -eq 1
cd /home/xuqinqin/develop/docker && ./run.sh node "node -p 'JSON.stringify(require(\"/home/xuqinqin/.local/share/agent-skills/registry.json\").skills[\"frontend-design\"])'" | grep -q 'c82f95bc9d46711013adb11f692bcd915f559ce0'
```

- 说明：dsh 容器内 `skctl list` 对宿主 store 不可见（既有部署事实），来源核对必须经 node 容器/宿主；不得据 dsh 空表判定未安装。

### 组 5：spec delta 落档与校验（`## 5.`）

**实测（2026-12-07，T6.1 完成；tasks `## 6.` = 本组，复核型只读）**：7 项复核全过（主会话独立复跑一致）——scenario 计数恰 7（ADDED 4 + MODIFIED 3，无重名）；MODIFIED 3 scenario 名与主规格 `:105-122` 程序化比对完全相等（A6 双 refs 属预期文本差异，openspec 按名比对）；无 `## Purpose`；ADDED 255 / MODIFIED 356 码点与触达面#5 预测吻合；`validate --strict` exit 0 仅 valid 行；`--all --strict` **9 passed / 0 failed**（基线 8 + 本变更 1，无红项）。工作树 delta 与落档提交 c422718 一致（本次未改动）。

**5.1 落档 delta 文件**

- 按 ③3.5 逐字写 `openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md`。
- MODIFIED 的 3 个 scenario 必须逐字复制主规格 `:109-121`；ADDED 的新 scenario 不搬进 MODIFIED。

**5.2 严格校验**

```sh
cd /home/xuqinqin/develop/dotfiles && openspec validate add-frontend-design-wiring --strict
```

- 断言退出码 0、输出无 error/warning；再用 `openspec validate --all --strict` 做回归（当前 8 passed / 0 failed，不得新增红项）。

**5.3 正文长度与 scenario 断言**

```sh
node -e 'const fs=require("fs");const s=fs.readFileSync("openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md","utf8");const re=/^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### |\n\n### |$)/gm;let m,ok=true;while((m=re.exec(s))){const n=[...m[2].trim()].length;console.log(m[1],n);if(n>500)ok=false}process.exit(ok?0:1)'
test "$(grep -c '^#### Scenario:' openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md)" -eq 7
for n in '入口单次加载完整' '重参考按需读取' '判定表前置'; do grep -q "^#### Scenario: ${n}$" openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md || exit 1; done
```

### 组 6：GREEN 验证与总闸（`## 6.`）

**实测（2026-12-07，T7.1–T7.4 全完成；tasks `## 7.` = 本组）**：
- **T7.1（L1/L2 采样）**：frontend-design **按名加载成功**（D3 未触发）；3 份采样四要素全过——frontend-design 计数 12、设计计划各含 6/6/5 个 hex ≥4、施工顺序七步、设计计划先于取骨架（行内位置 14<305/11<318/20<318）。
- **T7.2（L3 采样）**：3 份采样 9 方向**三轴差异均 3/3**（配色/字体/布局各自独立，非只换主色；跨份亦非同模板换色）；提示禁 HTML 时 html-recipe 按需读取不触发（预期行为）。
- **T7.3（L1 页样本）**：8 个骨架默认色零残留（`#2563eb` 等计数全 0）；`:root` 8 token 与 `body` 字体栈（CJK 前置 ≠ 骨架默认）与计划逐字一致；零外链、0 JS、9 985 B ≤100 000；chrome-shared 未接入子代理会话 → 按 ui-demo 降级表如实标注「未做渲染自检」（降级纪律 GREEN 侧生效证据）；lead 裁决：仅作 GREEN 比对样本不走确认门（tasks 7.3 验收句边界）。
- **T7.4（机械总闸）**：三文件预算 5 830/6 000、6 799/7 000、3 597/7 000；git 预期集外 0 条（新增恰 design-wiring.md）；skill 会话加载正文含第 5 条原则逐字、无裁剪标记（symlink inode 同源）。
- **RED↔GREEN 对照结论**：RED 基线（现状不自发产出设计计划、默认 token 痕迹 7 处、L3 共用色板）→ GREEN（接线后 frontend-design 加载、设计计划前置、七步顺序、token 按计划落页、L3 三轴独立）——**接线行为验证闭环成立**。

**6.1 机械总闸**

```sh
node -e 'const fs=require("fs");const ps=[["agent/skills/ui-demo/SKILL.md",6000],["agent/skills/ui-demo/refs/html-recipe.md",7000],["agent/skills/ui-demo/refs/design-wiring.md",7000]];let ok=true;for(const [p,lim] of ps){const n=[...fs.readFileSync(p,"utf8")].length;console.log(p,n,lim);if(n>lim)ok=false}process.exit(ok?0:1)'
git -C /home/xuqinqin/develop/dotfiles diff --stat -- agent/skills/ui-demo/SKILL.md agent/skills/ui-demo/refs/html-recipe.md agent/skills/README.md
git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec
```

- `diff --stat` 必须只出现预期的 3 个修改文件；`status` 的新增项只能是本 change 目录与 `refs/design-wiring.md`，不得有无关文件。

**6.2 GREEN 行为微测（同一提示，加载改后 ui-demo）**

- L1/L2 提示同 1.1；断言回执：含 `frontend-design`、含「设计计划」、计划里有 ≥4 个 `#[0-9a-fA-F]{6}` 色值、施工顺序为七步且「设计计划」在「取骨架」之前。
- L3 提示：`做一个面向 8–11 岁女孩的阅读应用首页，无设计稿，要 3 个方向。只输出每个方向的设计计划与差异说明，不要写 HTML。` 断言：3 份计划各有配色/字体/布局，至少 3 个轴不同，不是只换主色。
- 若 GREEN 失败：按 writing-skills REFACTOR 补措辞并重测；不得改机械断言冒充通过，也不得在回执写「已必然触发」。

**6.3 加载与可发现性断言**

- 会话内 `skill ui-demo` 返回完整正文，含 `视觉先有计划再落页` 与 `design-wiring.md`，无 `[... pruned ...]` 裁剪标记。
- 会话内 `skill frontend-design` 返回完整正文（本次设计会话已实测可加载）；若失败，按 D3 记录降级，不停工。
- `refs/design-wiring.md` 可被读：`test -r` + 五节标题 grep（组 1.3 已覆盖）；`refs/` 不会作为 skill 被发现（一层发现）。

---

## ⑥ 设计假设与未决项

**设计假设**

1. `frontend-design` 已安装且可按名加载：本会话 `skill frontend-design` 返回完整正文；registry 记录 `anthropics/skills` / `skills/frontend-design` / commit `c82f95bc`。运行时仍可能被禁用或未装，D3 降级覆盖。
2. ui-demo 的调用仍是**软接线**：SKILL.md `:109` 明确不宣称强制；新接线同样不能承诺「必然加载」，行为验证只证明「加载后按计划走」。
3. `refs/` 目录不会被当作 skill 发现（一层发现）；新 ref 无 frontmatter，不表达 skill 语义。
4. 5 830 码点低于 6 000 线与 8 192 硬线；是否裁剪由组 6.3 的加载断言实测，判定表位置不变（C1 < 2 000）。
5. html-recipe §7 与 `SKILL.md:51-78` 内容重复（同源路径矩阵，非逐字）；**现行**文档/接线无 `§7`/「路径与命名」外部引用（archive 历史记录除外），删除不产生断链。
6. openspec 2.1.1 的 500 线对 ADDED 与 MODIFIED 都生效（MODIFIED 仅在正文超 500 且比主规格更长时告警）；本设计 255/356 均在上限内。CLI 行为若变，以 ⑤ 5.3 复测为准。
7. README 的来源/commit 从 registry 实读；`skctl update` 后若升级，应同步更新 README 的短 commit（这是文档维护项，不是本变更的运行时依赖）。

**未决项**

- 设计层无未决：D1–D4 已收敛，本文新增 DD1–DD10 均有对应的实现期验证（机械 grep/字符断言，或组 6 的行为微测）。
- 待执行而非待决：组 1.1 的 RED 基线与组 6.2 的 GREEN 微测必须由执行侧实际跑；未跑前不得写「行为已验证」。

---

## 待决问题

**无。**

- D1–D4 均已落定，本文未发现需要重开收敛的矛盾。
- 最直接的跨 skill 冲突（frontend-design 把「A · B · C」中缀点 meta 列为 tell vs ui-demo 固定约束条）已由 D1 的「演示契约赢」规则裁定，落 ④DD5 与 refs §4，不构成待决；统一卡片/编号只是默认审美倾向，按 refs §4 逐条裁决即可。
- 若实现期发现 `frontend-design` 在当前部署不可加载，按 D3 降级留痕并如实报告；这是运行环境事实，不是设计待决。

---

## 附：落档映射

- `design.md` 承载本文六字段 + ④4.1 的 writer 结论 + 本「待决问题」节（`code-design.md` 副本逐字保留全文）。
- `tasks.md` 使用 ⑤ 的六组编号；任务 ID 与组号一致（openspec 2.1.1 的编号校验）。
- 本文与 `decisions.md` 按 `agent/skills/spec-plan/refs/planning.md` 落档细节规则复制入变更目录；副本自此为权威。

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：/tmp/spec-flow/add-frontend-design-wiring/challenge.md
- 路由：challenge=zai-coding-cn/glm-5.4（子代理自证 ROUTE-ACK model=glm-5.4；无回退）
- 档位：L2（判据同 1.7：触达面 5 文件 >2，非 trivial）
- 覆盖：触达面 26 项（①10 + ③5 + ④11），攻击覆盖 26 项
- 攻击点：13 条（翻案级 0 / 修正级 6 / 记录级 7）
- 关键证据：openspec 2.1.1 MODIFIED 只按 scenario 名比对（validator.js:689-699）；html-recipe 骨架字体/版心未 token 化（:31/:34/:40/:43）且 L1 模板把默认色印成可见文案（:81）；L3 作用域片段 `#dir-a` 无模板挂载点；DSH 按名加载受 session-tool-toggle 约束（dsh-tool-skill/lib/index.js:876-879）
- 结论：部分修正（无翻案级；D1–D4 方向幸存，六处落地层修正随落档并入）
- 处置：修正级 A1–A6 并入落档 design.md / tasks.md / spec delta（A1 第 3 步改「按设计计划覆盖 token 与字体栈」+ L1 色值行改「取自设计计划，写实际值」+ 自查写明追溯路径；A2 L3 模板两个 article 加 id 挂载；A3 优先级链并入「既有设计系统 / 品牌 token（视同用户偏好）」；A4 RED/GREEN 各 ≥3 次并写明偏离 5+ 的理由、L3 补 RED 对照、GREEN 增产 L1 页样本断言 token 与计划一致；A5 豁免从句改范围界定「tell 复查范围 = main 内设计内容；约束条与示意数据标注按产物规范逐字保留」；A6「逐字携带」改「scenario 名不得少」并同步更新 MODIFIED 内「重参考按需读取」scenario 的 THEN）；记录级 A7–A13 留遗留风险条目
- 未触发、降档依据：无（L2 全深度派发；回执行数因修正级摘要展开略超 8 行，要素齐全且未复述全文，裁量通过并留痕）

## 附：阶段 1.75 界面演示（判定与确认）

1.75 未触发：C1 不成立——触达面全部为 markdown 文档/技能文件（ui-demo SKILL.md、refs ×2、README、spec delta），需求为 skill 文档接线，无页面/组件/弹窗/表单/仪表盘等界面产出需求。
