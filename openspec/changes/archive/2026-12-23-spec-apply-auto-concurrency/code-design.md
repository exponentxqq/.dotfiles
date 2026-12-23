# spec-apply-auto-concurrency 代码设计（阶段 1.7）

> **设计线自证**：路由键=design，路由值=deepseek-official/deepseek-flash；系统提示实际模型=deepseek-flash；**ROUTE-ACK model=deepseek-flash**（与路由值一致）。
> **栈识别**：核心触达面 11 文件 = 8 个 skill 文档（`SKILL.md`/`refs`） + 3 个零依赖 node ESM 脚本 → 纯文档/技能类分支，writer skill = `writing-skills`（已加载；其分层/单文件硬界/单一权威源/配方化措辞为本设计硬约束）。脚本部分沿用 `tools/spec-check` 既有风格：零依赖 ESM、行式有界报告、默认只读、`node --test` 单测。
> **输入**：需求原文；`/tmp/spec-flow/spec-apply-auto-concurrency/explore.md`（7 字段草案，逐字读全）；`/tmp/spec-flow/spec-apply-auto-concurrency/decisions.md`（五项已定决策，逐字读全）。**不推翻** decisions.md 任何结论；本设计只细化落点。
> **所属仓**：全部触达文件均属 **dotfiles 根仓**（`/home/xuqinqin/develop/dotfiles`）；无子仓、无应用代码。

---

## ① 触达面清单

> 条目编号 T1–T21 供 ⑤ 任务引用。**核心 11 文件** = T1–T11（8 skill 文档 + 3 脚本）；T12–T17 为测试与仓库文档同步；T18–T21 为落档 delta（新建，落档阶段生成、执行期核对维护）。

| ID | 文件（所属仓） | 改动意图 | 关键改动点 | 长度/规模约束 |
| --- | --- | --- | --- | --- |
| T1 | `agent/skills/spec-apply/SKILL.md`（dotfiles 根仓） | 入口骨架改就绪窗口 + 波次制，红线与按需加载路由不变 | `:24` 恢复速查「从最小编号未完成组继续」→「从就绪窗口继续（step 模式按组序）」；`:28-36` §三骨架重写：auto=就绪窗口/波次/回执即轻核对/波次收口干净窗口验证通过才勾选/组收尾挂点，step=保持组序原语义，补依赖失败延后一句；`:38` 共同纪律补轻核对与波次收口；`:40` 协调纪律「组内并发派发前先登记全批」→「auto 就绪窗口（跨组）派发前先登记全窗口」；`:42` 指针不变 | 现 len 4389 / 渲染 4507；目标渲染 ≤8192（余量充足）；不新增 `##` 节、不改 frontmatter |
| T2 | `agent/skills/spec-apply/refs/execution.md`（dotfiles 根仓） | 执行引擎/三模式/留痕/干净窗口的窗口化展开（唯一权威源） | `:8` 「组内并发派发、组间串行」整条替换为就绪窗口+波次制（scope 来源、重叠判据转指 `coordination.md §2`、`parallelism`/在线 8 总闸、先登记全窗口、回执轻核对、波次收口、legacy 回退、step 模式保持组序）；`:20-21` team 引擎改跨组发布，`blocked_by`/`write_scopes` 与登记簿 scope 同源（跨组 scope 重叠链）；`:31` 切引擎单位「批次」→「波次/批次」；`:37-50` auto 行注明波次内部不停、step 两行保持组序；`:52-60` 组收尾挂点改为「该组任务在波次收口全部验证通过并勾选后」、路由核对单位改波次、压缩友好输出改「下一波」；`:62-71` 干净窗口触发点=波次收口、逐任务跑验证句+diff、通过才勾选 | 现 len **8262 > 8192**（历史内控线已越）；本次重写须净压缩至 **≤8192 cp**（替换旧条第 8 行 + 压缩相邻冗句，不加新节） |
| T3 | `agent/skills/spec-apply/refs/coordination.md`（dotfiles 根仓） | 协调协议与登记簿口径窗口化（唯一权威源） | §2（`:18-39`）：`scope` 来源=tasks.md 任务行 `范围：`（登记簿从之抄）、`src=receipt` 且 `state=active` 表示「回执已轻核对、待波次收口验证」、`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`、状态机补该中间态与依赖延后出口（不增字段、不改 schema）；§3（`:41-46`）：派发序加「先脚本取就绪窗口 → 登记全窗口（跨组）→ 派发」与波次收口步；§4（`:48-64`）：注入段**保持 7–15 行**，只把让路口径改为「窗口内已预判无冲突，让路保留兜底」；§8（`:112-120`）：补「窗口预判冲突→延后不入窗（不上行）」「回执已收待收口」「依赖未就绪」「波次在途恢复」行、既有行联动；§9（`:122-124`）升级判据措辞改「本波任务」；§10（`:128-133`）硬界保持 3800–6400 cp | 现 **6332**，净增空间仅 **68 cp**：必须等量压缩 §1/§5/§8 冗句换入新行；验收 `3800 <= len <= 6400`（Python `len`） |
| T4 | `agent/skills/spec-apply/refs/failure-modes.md`（dotfiles 根仓） | 并发窗口失败处置条目 | 更新 `:11` 任务失败行（真实失败重试一次仍失败→暂停当前波并报告）；新增行：依赖未就绪失败（`DEPENDENCY-NOT-READY` 延后、不耗重试名额、转真实失败判据 = 上一波报缺的产出所属任务已勾选、本波仍报缺【DQ3=d】）、波次收口中验证失败（不勾选、按真实失败纪律）、`active+src=receipt` 恢复语义（回执已收待收口，不重派不轮询）、legacy tasks（无 `范围：`→按组序 GROUP 行，不阻断在途）、`!SCOPE`（缺 scope 不入窗、人工补 scope 不猜）；更新 `:18` 自检脚本行「当前组」→「就绪窗口 `WINDOW`/`TASK`」 | 现 len 3423；目标 ≤8192 |
| T5 | `agent/skills/spec-workflow/SKILL.md`（dotfiles 根仓） | 恢复协议与判段口径同步窗口化 | `:43` 速查行「从最小编号未完成组继续」→「从就绪窗口继续」；`:63` 恢复第 1 步读段 `GROUP`+`TASK` → `WINDOW`+`TASK`（legacy 为 `GROUP`+`TASK`）；`:65` 登记簿核对补 `active+src=receipt`=回执已收待波次收口；`:68` 判段路由「从最小编号未完成组继续」→「从就绪窗口继续」；`:70` 进度摘要字段「当前组」→「就绪窗口/在途波」 | 现 len 7225 / 渲染 7350；目标渲染 ≤8192 |
| T6 | `agent/skills/spec-workflow/refs/failure-modes.md`（dotfiles 根仓） | 编排侧失败表同步窗口术语 | `:13` 「必须回读 `tasks.md` 再判组」→「再判就绪窗口/在途波」；补 legacy tasks 回退组序说明；`parse=partial`/`registry=legacy` 语义不变 | 现 len 2315；目标 ≤8192 |
| T7 | `agent/skills/spec-plan/SKILL.md`（dotfiles 根仓） | §七② tasks.md 契约去串行化 + 写范围字段 | `:111` `## N. 组名 = 执行审核批次、**组间串行**、**组内可并行**` → `## N. 组名 = 审核/提交批次（不限定执行顺序；执行侧 auto 按写范围就绪窗口跨组并发、冲突延后）、组内任务写范围不相交、验证句第三方可核对、单组 ≤ parallelism`；每任务行契约补 `；范围：<仓内相对路径,逗号分隔>；验证：<句>`（依赖 DQ1=a 裁决） | 现 len 8127 / 渲染 **8240 > 8192**（已越线）：本次须净压缩至渲染 ≤8192（即 len ≤8079），新增字段说明用等量压缩换入 |
| T8 | `agent/skills/spec-plan/refs/planning.md`（dotfiles 根仓） | 落档批次契约展开同步 | `:68` 删「组间严格串行」改「组=审核/提交批次，不限定执行顺序」；`:69` 组语义保留单任务合法/审核节奏；`:70` 「组内互不依赖可并行」保留但理由改「组内写范围不相交」；`:72` 任务行契约加 `范围：` 字段并说明与触达面 T 编号并存、scope 是就绪窗口唯一机械输入；`:74` 「同组并行 ≤ parallelism」改「单组任务数 ≤ parallelism（step 模式并发上限）；auto 并发上限由映射 `parallelism` 与在线上限共同约束」 | 现 len 7806；目标 ≤8192 |
| T9 | `tools/spec-check/lib/artifacts.mjs`（dotfiles 根仓） | 脚本侧就绪窗口核心（纯函数、零依赖） | `parseTasks` 增 scope 字段解析（`:33-55` 任务行分支）；新增 `normalizeScopePath`/`scopesOverlap`/`computeWindow`/`windowLines`；`currentGroupLines`（`:87-100`）保留作 legacy 回退与 step 模式用；文件头注释（`:1`）同步 | 零新依赖；导出签名见 ③；`node --test` 覆盖 |
| T10 | `tools/spec-check/bin/preflight-apply.mjs`（dotfiles 根仓） | 入口自检输出窗口化 | `:115-118` 当前组行 → `windowLines`（按 `WINDOW`/`TASK`/`DEFER`，预算预留 3 行；legacy 仍 `GROUP`/`TASK`）；把 `readRegistry`（`:136`）与快照读取/`parallelism` 解析提前供窗口计算；窗口混有缺 scope 任务时 `report.problem('SCOPE', …)`；header 注释（`:1-3`）与窗口术语同步；VERDICT/退出码/只读边界不变 | 报告 ≤25 行不变；不增 CLI 参数 |
| T11 | `tools/spec-check/bin/recover.mjs`（dotfiles 根仓） | 恢复摘要输出窗口化 | `:163-168` 用 `windowLines` 替换 `currentGroupLines`；`NEXT=` 三态：在途 `本波在途 <k>（等回执收口，不派下一波）` / 窗口 `从就绪窗口继续` / legacy `从组 <n> 继续`；`:134-145` 登记簿与 `:99-132` 快照读取在窗口渲染前就绪；`SEGMENT` 判定不变；header 注释同步 | 报告 ≤35 行且 ≤6KB 不变；`parse=partial` → `unchecked` exit 2 不变 |
| T12 | `tools/spec-check/test/artifacts.test.mjs`（dotfiles 根仓） | 核心单测 | 增 `parseTasks` scope 解析（字段/空/无/缺）、`scopesOverlap`（相等/前缀/斜杠归一/不交）、`computeWindow`（跨组窗口、冲突延后、parallelism 截断、active 模式、legacy、scopeUnknown）、`windowLines`（有界与格式）用例；既有当前组用例保留 | 全绿 |
| T13 | `tools/spec-check/test/cli.preflight-apply.test.mjs`（dotfiles 根仓） | CLI 回归 | fixture 加 `范围：`，断言 `WINDOW`/`TASK`/`DEFER`/波次行；补 legacy（无 scope）仍输出 `GROUP`+`TASK` 用例；行数 ≤25 断言保留 | 全绿 |
| T14 | `tools/spec-check/test/cli.recover.test.mjs`（dotfiles 根仓） | CLI 回归 | 窗口 fixture 断言 `WINDOW` 与 `NEXT=…从就绪窗口继续`；active 登记簿断言 `WINDOW active=…`/`NEXT=…在途…`；legacy 断言保留旧 `GROUP`/旧 `NEXT`；大文件 ≤35 行/≤6KB 断言保留并补 `WINDOW`；`active+src=receipt` 用例 | 全绿 |
| T15 | `tools/spec-check/test/integration.test.mjs`（dotfiles 根仓） | 集成演练更新 | 36 任务 fixture 任务行带 `范围：` 且跨组 scope 不相交，断言 `WINDOW` 跨组选出、行数/字节有界；保持临时目录清理与零写仓 | 全绿 |
| T16 | `tools/spec-check/README.md`（dotfiles 根仓） | 脚本契约文档同步 | `:47`/`:51` 表覆盖列「当前组与任务」→「就绪窗口与任务」；`:100-106` 节标题与正文改「恢复摘要与就绪窗口」：解释 `WINDOW`/`TASK`/`DEFER`、`WINDOW active/received`、`parallelism` 来源（快照 meta/mapping，缺省 3）、legacy `GROUP` 回退、`!SCOPE` | 无长度红线 |
| T17 | `dsh/README.md`（dotfiles 根仓） | 用户/开发文档同步 | `:158`/`:160` 入口覆盖表「当前组」→「就绪窗口」；`:168` 恢复摘要段改窗口输出与 legacy 回退；`:190` 执行半程段「组内并发、组间串行」→「auto 写范围就绪窗口跨组并发、波次收口（step 保持组序）」；再查同文件「组内/组间/当前组」相关句一并同步 | 无长度红线 |
| T18 | `openspec/changes/spec-apply-auto-concurrency/specs/spec-apply/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-apply delta | MODIFIED：执行入口与编排委托、subagent 执行引擎、team 执行引擎、执行模式与提交节奏、干净窗口验收、执行期留痕与工件维护、登记簿 v4 路由审计与漂移处置、执行入口自检与批量任务提取、subagent 运行协调（登记簿 v3·检查点·上行）；**ADDED**：就绪窗口与波次调度。正文 ≤500 字符/Requirement；MODIFIED 标题与主规格逐字一致 | `openspec validate <change> --strict` exit 0 无 WARNING |
| T19 | `openspec/changes/spec-apply-auto-concurrency/specs/spec-workflow/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-workflow delta | MODIFIED「编排自检与恢复摘要脚本」：`recover` 输出就绪窗口/在途波（`WINDOW`/`TASK`、legacy `GROUP`）与恢复摘要；场景补「恢复摘要含就绪窗口」；标题逐字一致 | 同上 |
| T20 | `openspec/changes/spec-apply-auto-concurrency/specs/spec-self-check/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-self-check delta | MODIFIED「恢复摘要与当前组提取」：正文/场景改窗口提取（`WINDOW`/`TASK`/`DEFER`、active 模式、legacy 回退、`!SCOPE`、`parse=partial` 回读）；标题逐字一致 | 同上 |
| T21 | `openspec/changes/spec-apply-auto-concurrency/specs/spec-plan/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-plan delta | MODIFIED「落档工件与执行批次契约」：组=审核/提交批次不限定执行顺序、每任务 `范围：` 字段与 T 编号并存；场景「分组间串行」改「跨组就绪窗口并发」并替换旧断言；保留其余场景 | 同上 |

**不做（非触达）**：`dsh/spec-workflow.yaml`（`parallelism: 8`/`engine` 现值够用，不改键）；路由快照 schema、`lib/snapshot.mjs`、`lib/registry.mjs`（schema 与解析不变：`src`/`reason` 只是新取值约定）；`agent/skills/spec-apply/refs/routing.md`（「每批」措辞涵盖波次，不改）；`agent/skills/spec-plan/refs/challenge.md`、`spec-done` 与其它 skill；任何 `openspec/specs/` 主规格（由归档同步）。

---

## ② 证据锚

| 模块 | 证据（file:line） | 代码/文本事实 |
| --- | --- | --- |
| T1 | `agent/skills/spec-apply/SKILL.md:24` | 压缩后速查「从最小编号未完成组继续」 |
| T1 | `agent/skills/spec-apply/SKILL.md:28-36` | 批次循环 `组 = 编号最小的未完成组`、组内并发、逐任务核对勾选、组收尾 |
| T1 | `agent/skills/spec-apply/SKILL.md:38`、`:40` | 共同纪律（干净窗口）与协调纪律（组内先登记全批） |
| T2 | `agent/skills/spec-apply/refs/execution.md:8` | 「组内并发派发、**组间串行**」——串行落点 #1 |
| T2 | `agent/skills/spec-apply/refs/execution.md:20-21` | team 组内发布、`blocked_by` 仅组内依赖、`write_scopes` 与 scope 同源 |
| T2 | `agent/skills/spec-apply/refs/execution.md:37-50` | 三模式表与硬停/失败一次重试纪律 |
| T2 | `agent/skills/spec-apply/refs/execution.md:52-60` | 组收尾必做与压缩友好「下一批 <组>」 |
| T2 | `agent/skills/spec-apply/refs/execution.md:62-71` | 干净窗口两步法（无并发、无 SKIPPED、exit 断言） |
| T3 | `agent/skills/spec-apply/refs/coordination.md:18-39` | 登记簿 v4 字段表、状态机、v3 兼容、命名规约、重叠判据（前缀） |
| T3 | `agent/skills/spec-apply/refs/coordination.md:41-46` | 派发前登记序「先登记全批再并发」 |
| T3 | `agent/skills/spec-apply/refs/coordination.md:48-64` | 注入段全文（7–15 行）与三处检查点 |
| T3 | `agent/skills/spec-apply/refs/coordination.md:112-124` | 冲突矩阵 §8 与升级判据 §9 |
| T3 | `agent/skills/spec-apply/refs/coordination.md:128-133` | §10 硬界 3800–6400 cp 与 grep 常量 |
| T4 | `agent/skills/spec-apply/refs/failure-modes.md:11-12` | 任务失败重试一次→暂停；勾选与证据矛盾处置 |
| T4 | `agent/skills/spec-apply/refs/failure-modes.md:18` | 自检脚本 row 写「当前组」 |
| T4 | `agent/skills/spec-apply/refs/failure-modes.md:28` | 压缩丢失派发记录按登记簿恢复（stalled/active） |
| T5 | `agent/skills/spec-workflow/SKILL.md:43`、`:63`、`:68`、`:70` | 速查/恢复第 1 步读 `GROUP`+`TASK`/判段「最小编号未完成组」/摘要「当前组」 |
| T5 | `agent/skills/spec-workflow/SKILL.md:65` | 登记簿核对「在途/已丢」判据 |
| T6 | `agent/skills/spec-workflow/refs/failure-modes.md:13` | 「回读 tasks.md 再判组」 |
| T7 | `agent/skills/spec-plan/SKILL.md:111` | §七② 「组间串行、组内可并行」、任务行仅 `描述；验证` |
| T8 | `agent/skills/spec-plan/refs/planning.md:68-74` | 组间严格串行、组=执行审核批次、任务行契约、单组 ≤ parallelism |
| T9 | `tools/spec-check/lib/artifacts.mjs:6-76` | `parseTasks` 解析 `- [ ] N.M` 行与续行、当前最小编号未完成组 |
| T9 | `tools/spec-check/lib/artifacts.mjs:87-100` | `currentGroupLines` 输出 `GROUP`/`TASK` 行（上限 maxTasks/maxChars） |
| T9 | `tools/spec-check/lib/artifacts.mjs:161-200` | `readChange` 读工件与两材料（脚本输入面） |
| T10 | `tools/spec-check/bin/preflight-apply.mjs:115-118` | 当前组行渲染 + 动态预算 |
| T10 | `tools/spec-check/bin/preflight-apply.mjs:136-147` | `readRegistry` 与 `!REGISTRY` |
| T10 | `tools/spec-check/bin/preflight-apply.mjs:149-185` | 快照读/写与 `parallelism` 写入 |
| T11 | `tools/spec-check/bin/recover.mjs:163-168` | 当前组行 + `NEXT=…从组 N 继续` |
| T11 | `tools/spec-check/bin/recover.mjs:99-145` | 快照与登记簿读取顺序 |
| T12 | `tools/spec-check/test/artifacts.test.mjs:7-33` | parseTasks/currentGroupLines 既有断言 |
| T13 | `tools/spec-check/test/cli.preflight-apply.test.mjs:32-55` | 断言 `GROUP 1`/`TASK 1.2`/行数 ≤25 |
| T14 | `tools/spec-check/test/cli.recover.test.mjs:38-52`、`:78-108` | 断言 `GROUP 2`/`NEXT=…从组 2 继续`/≤35 行/≤6KB |
| T15 | `tools/spec-check/test/integration.test.mjs:44-66` | 36 任务 fixture + `GROUP`/`TASK`/bounds 断言 |
| T16 | `tools/spec-check/README.md:47`、`:51`、`:100-106` | 覆盖表与「恢复摘要与当前组」节 |
| T17 | `dsh/README.md:158`、`:160`、`:168`、`:190` | 入口覆盖、恢复摘要段、执行半程「组内并发/组间串行」 |
| T18 | 新建；对照主规格 `openspec/specs/spec-apply/spec.md:8-10`、`:27-29`、`:71`、`:100`、`:129`、`:180`、`:299`、`:405`、`:424-451` | 待 MODIFIED 的 Requirement 标题与现状正文/场景（subagent 引擎正文含「同组可并行、组间串行」`:29`） |
| T19 | 新建；对照主规格 `openspec/specs/spec-workflow/spec.md:306-324` | 「编排自检与恢复摘要脚本」正文与场景（`:318` 当前组） |
| T20 | 新建；对照主规格 `openspec/specs/spec-self-check/spec.md:86-108` | 「恢复摘要与当前组提取」正文与场景（`:88` 当前最小编号未完成组） |
| T21 | 新建；对照主规格 `openspec/specs/spec-plan/spec.md:102-114` | 「落档工件与执行批次契约」含场景「分组间串行」`：111-114` |
| 长度硬约束 | `agent/skills/spec-apply/refs/coordination.md:130`；`openspec/specs/spec-apply/spec.md:285-297` | coordination 硬界 3800–6400 cp；入口/资源按单次加载完整交付（渲染硬限 8192，先例公式 `len(s)-len(frontmatter)+343`） |

**文件头实测基线（Python `len`，2026-12-21）**：spec-apply SKILL len 4389/渲染 4507；execution.md 8262（>8192）；coordination.md 6332（余 68）；failure-modes.md 3423；spec-workflow SKILL 7225/渲染 7350；spec-workflow refs/failure-modes 2315；spec-plan SKILL 8127/渲染 **8240（>8192）**；spec-plan planning.md 7806。

---

## ③ 接口与数据形状

### 3.1 `tasks.md` 新增机器可读写范围（DQ1 推荐 a）

**任务行语法**（在既有契约上增量，不改 `## N. 组名` 分组格式）：

```
- [ ] N.M <一句可执行描述（引用触达面 T 编号）>；范围：<仓内相对路径>[,<仓内相对路径>…]；验证：<验证句>
```

- `范围：` 段位于任务行（含续行）内，`；` 分隔；`范围：` 到下一个 `；验证：`（或行尾）为取值；**零写仓任务**写 `范围：无`（解析为 `scope=[]`，不与任何 scope 冲突）。
- 路径为仓内相对路径，目录以 `/` 结尾（与 `coordination.md` §2 及登记簿 `scope` 同一口径）；多仓场景用 `scope` 同一串（现 schema 不做仓前缀，保守按路径前缀判冲突）。
- 归一化：去空白、去反引号、去行尾 `/`；重叠判据保持 §2：`a===b || a.startsWith(b+'/') || b.startsWith(a+'/')`。
- 脚本不猜：缺 `范围：` 且登记簿无该任务 scope → 该任务 `scope=null`，**不进入自动窗口**并报告 `!SCOPE`；全 tasks.md 无任何 `范围：`（旧变更）走 legacy 组序回退（不阻断在途）。

**登记簿约定（schema 不变，取值扩展）**：

- 行格式仍为 `- T<n.m>[@r<k>] | scope=… | agent=… | state=… | at=… | src=… | route=… | reason=…`。
- `scope` 从任务行 `范围：` 抄入（逗号分隔，目录尾 `/`）；`agent=pending` 先登记，派发后回填 name。
- 中间态：回执到达且轻核对通过 → 行仍 `state=active`，更新 `at`/`src=receipt`（含义=「回执已收，待波次收口验证」，不是终态）；波次收口干净窗口验证通过并勾选 tasks.md 后才 `state=done`。
- 依赖未就绪：该次派发行置 `state=void`、`src=receipt`（或 dispatch 不变）+ `reason=DEPENDENCY-NOT-READY missing=<缺的产出> count=<该任务第几次依赖阻塞>`；任务保持未勾选，**不耗重试名额**；下一波重算窗口自动重新入窗（新行 `@r<n+1>`，name 追 `-r<n+1>`）；`count` 仅作延后次数留痕（不作转失败判据）；**转真实失败判据 = 上一波报缺的产出所属任务已勾选、本波仍报缺**（DQ3=d 拍板；`count>=2` 口径被 A3 反例否决——依赖链 ≥3 跳必误伤暂停）。
- 真实失败：既有 `-r2` 重试一次 → 仍失败暂停当前波并报告；依赖延后与真实失败的重试计数分开记（依赖延后行 reason 前缀可区分）。

### 3.2 `lib/artifacts.mjs` 新增导出（签名与返回形状）

```js
// 保留：parseTasks(text) —— 每任务对象新增 scope 字段
// Task = { id, group, checked, text, extra, line, scope: string[] | null }
//   scope === null : 无「范围：」标记
//   scope === []   : 「范围：无」（零写仓）
//   scope === [...] : 归一化后的路径数组

export function normalizeScopePath(value) // string -> string（去空白/反引号/尾斜杠）
export function parseScopeField(text)     // string -> string[] | null（识别「范围：」段；无标记返回 null）
export function scopesOverlap(a, b)       // string[] × string[] -> boolean（§2 前缀判据唯一实现）

export function computeWindow(parsed, registry, { parallelism = 3 } = {}) {
  // registry = readRegistry(...) 的返回形状；缺失时按空处理
  // 返回：
  // {
  //   legacy: boolean,              // 全 tasks.md 无显式 范围： → 旧组序回退
  //   mode: 'active' | 'window' | 'legacy',
  //   active: [{ task, src, received }],   // registry.active（src==='receipt' → received:true）
  //   window: Task[],                     // 就绪窗口任务（组序扫描，≤parallelism）
  //   deferred: [{ id, why }],            // why = 'conflict:<id>' | 'cap'
  //   scopeUnknown: string[],             // 需要人工补 scope 的未勾选任务 id
  //   parallelism: number,
  // }
}

export function windowLines(parsed, registry, { parallelism = 3, maxTasks = 12, maxChars = 200 } = {}) {
  // 返回日志行数组（有界）：
  // legacy   : 复用 currentGroupLines(parsed, { maxTasks, maxChars }) → 原 GROUP/TASK 行
  // active   : `WINDOW active=<n> received=<m> tasks=<k> ids=<id,id|->`
  //            + 每活动任务一行 `TASK <id> <text>`
  // window   : `WINDOW active=0 tasks=<k> ids=<id,id|-> parallel=<p>`
  //            + 每窗口任务一行 `TASK <id> <text>`
  //            + 有延后时一行 `DEFER n=<k> ids=<id(conflict=other)|id(cap),…>`（≤maxChars）
  // 全部受 maxTasks/maxChars 限制；超出折叠计数行
}

// 保留未改：currentGroupLines(parsed, { maxTasks, maxChars })、parseIsolation、readChange
```

**窗口算法（确定性，按 tasks.md 文件序 = 组序、任务序）**：

1. `unchecked = parsed.tasks.filter(t => !t.checked)`。
2. scope 解析：`task.scope !== null ? task.scope : registry 同任务 id（去掉 @rN）最近一条非空 scope ? 拆分 : null`。
3. `legacy`：`unchecked` 中**全部** `task.scope === null` → `mode='legacy'`（返回旧 `GROUP/TASK` 语义，兼容旧变更；不报错）。
4. `registry.active.length > 0` → `mode='active'`（本波未收口；输出活动任务，不计算下一窗口；`received` 标记已收口回执）。
5. 否则扫描 `unchecked`：`scope===null` → 入 `scopeUnknown` 跳过；已达 `parallelism` → `deferred(cap)`；与该任务前已选任务 `scopesOverlap` 命中 → `deferred(conflict:<id>)`；否则入 `window`。空 scope `[]` 永不冲突。
6. 冲突命中后继续扫描后续任务（后续组中与已选任务不冲突的任务仍可入窗）；窗口不因跳过而缩容。

**CLI 输出协议（preflight-apply/recover）**：

- 新增行仅上述 `WINDOW`/`TASK`/`DEFER`；legacy 保持原 `GROUP`/`TASK`。
- `!SCOPE missing <ids>（回读 tasks.md 补范围或人工调度，不猜）`：`scopeUnknown` 非空时由入口 `report.problem('SCOPE', …)` 输出（不改变既有 VERDICT，但该任务不入窗；若窗口为空且仍有未勾选任务，lead 走人工兜底）。
- `parallelism` 来源：读快照 `meta.parallelism`（整数字符串，1..64），缺/非法按 3；`preflight-apply --write-snapshot` 时直接用 `loadMapping().parallelism`；脚本不做在线 8 上限硬编码（由 skill 按 `maxActiveSubagents` 与映射值取小执行）。
- `recover` 的 `NEXT` 行三态：`NEXT=执行：本波在途 <k>（等回执收口，不派下一波）` / `NEXT=执行：再加载 spec-apply，从就绪窗口继续（不重跑已完成任务）` / legacy `NEXT=执行：再加载 spec-apply，从组 <n> 继续（不重跑已完成任务）`。
- 行预算：preflight-apply ≤25 行、recover ≤35 行且 ≤6KB；`maxTasks` 预算从 `budget-2` 调为 `budget-3`（WINDOW 行 + DEFER 行占位），超限折叠。

### 3.3 规格 delta 数据形状（T18–T21）

- `## MODIFIED Requirements` 的 `### Requirement: <标题>` 必须与主规格标题**逐字一致**；正文（首个 `#### Scenario:` 前）`len ≤ 500`（与主规格现状一致，`openspec validate --strict` 零告警）；场景保留既有名字及其 WHEN/THEN（语义变更的场景改写 THEN/WHEN，不改名的场景不改行为）；每个场景含 `- **WHEN**` 与 `- **THEN**`。
- T18 追加 `## ADDED Requirements`：`### Requirement: 就绪窗口与波次调度`（正文 ≤500，涵盖 scope 来源/重叠判据/窗口上限/先登记全窗口/回执轻核对/波次收口干净窗口验证通过才勾选/冲突延后/依赖未就绪延后不耗重试/step 模式保持组序/脚本输出 `WINDOW`）。
- 标题清单：
  - T18：执行入口与编排委托；subagent 执行引擎；team 执行引擎；执行模式与提交节奏；干净窗口验收；执行期留痕与工件维护；subagent 运行协调（登记簿 v3·检查点·上行）；登记簿 v4 路由审计与漂移处置；执行入口自检与批量任务提取；**+ 就绪窗口与波次调度（ADDED）**。
  - T19：编排自检与恢复摘要脚本。
  - T20：恢复摘要与当前组提取（标题不改，正文/场景窗口化）。
  - T21：落档工件与执行批次契约。

### 3.4 配置键

**无新增配置键**：`dsh/spec-workflow.yaml` 的 `engine`、`parallelism` 语义不变（`parallelism` 继续是并发上限，缺省 3）；`routing.md` 快照字段不变；不增 CLI 开关（脚本仅用现有 `--change/--repo/--snapshot/--write-snapshot/--model`）。

---

## ④ 决策记录

> 以下 D1–D10 是**实现层落点决策**；decisions.md 五项已定结论（就绪窗口+波次制、两段核对、依赖延后、脚本分波+窗口输出+规格联动、三文档+team 同步）原样承接，不重开。

**D1 scope 数据源 = tasks.md 任务行 `范围：`，登记簿 scope 作已登记任务的复核/回退**
- 被否：a) 脚本读 code-design.md 由 T 编号映射路径（需读第三文件、依赖 markdown 表格式、历史 code-design 表/列表混用）；b) 预登记全任务到 progress.md（发明新状态/污染 active 语义）；c) 从描述里的反引号路径猜（不可靠）。
- **反例**：`openspec/changes/archive/2026-12-02-add-spec-challenge-step/tasks.md:11` 的 1.1 任务只写 `/tmp/spec-flow/...`、无触达条目（「无触达条目，只写 /tmp」），任何基于 T 编号/路径提取的方案都会把它误算成有仓内 scope 或判缺；而同文件 2.1 写多个文件。显式 `范围：无` 才可机械表达零写仓。

**D2 波次制（每波全回执→收口→下一波），不做滚动补派、不做全量并发**
- 被否：explore 方案 A 的滚动补派（回执到即补新任务）与方案 B 全量并发+让路兜底。
- **反例**：滚动补派会让波次收口时仍有在途任务，违反 `execution.md:64-70` 干净窗口「不得有并发构建/测试进程」——被测项目构建会静默跳过验证任务（SKIPPED）而整体仍成功；全量并发会把未派发任务全部写成 `active` 并让冲突子代理空转/上行往返。

**D3 两段核对：回执即轻核对（ROUTE-ACK+diff stat+验证输出摘要），波次收口干净窗口逐任务验证句+diff 通过才勾选**
- 被否：逐任务即时验证（并发期跑验证句）与「收口才第一次看回执」。
- **反例**：scope 不重叠 ≠ 构建缓存/目标目录不共享；并发期跑验证句与干净窗口两步法冲突（`execution.md:64-71`）。只看收口则 `ROUTE-MISMATCH`/`ACK-MISSING` 晚发现，整波返工。

**D4 回执中间态 = 登记簿行仍 `state=active`、`src=receipt`（不改 schema、不增状态）**
- 被否：回执即 `active→done`（收口失败需回退 done，恢复协议会把未勾选但 done 的任务当已完成/矛盾）；新增 `state=received`（改 `registry.mjs` STATES、脚本解析、主规格状态机，影响面大）。
- **反例**：压缩发生在「回执已收、波次尚未收口验证」窗口——若行仍 `src=dispatch`，恢复协议按「active 且写范围已落盘=在途等回执」等待永远不会到的回执（死等）；若已置 `done`，`recover` 会把未勾选任务当已完成建议下一波。`active+src=receipt` 让 `recover` 输出 `WINDOW active=n received=m` 直接进收口验证。

**D5 依赖未就绪 = `state=void` + `reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`，下一波重算窗口自动再入窗**
- 被否：新增 `deferred` 状态（同上 schema/解析面扩张）；把依赖失败计入「重试一次」配额（违背 decisions Q5「不消耗重试名额」）；保留 `active` 等下一波（波次永远收不口、窗口模式 active 永久阻塞）。
- **反例**：某任务因依赖未就绪失败后若留 `active`，下一波 `computeWindow` 进入 active 分支，只输出在途、永不算下一窗口；置 `void` 后 tasks.md 仍 `- [ ]`，下一波自然重新进入窗口候选（脚本只认 tasks.md 勾选态）。转真实失败判据 = 上一波报缺的产出所属任务已勾选、本波仍报缺（DQ3=d）。

**D6 脚本输出增量 `WINDOW`/`DEFER`，保留 `GROUP`/`TASK` 作 legacy 回退；`currentGroupLines` 不删**
- 被否：直接用 `WINDOW` 替换 `GROUP` 行（破坏旧 tasks.md 在途恢复与 step-group 按组呈现）；不报 `!SCOPE` 静默跳过（会把契约缺失变成静默不派发）；在 skill 里手算窗口不落脚本（违背 decisions Q3「调度进脚本」）。
- **反例**：`tools/spec-check/test/cli.recover.test.mjs:83-106` 的 36 任务大 fixture 断言 recover ≤35 行且 ≤6KB；窗口输出必须共享行预算（`maxTasks` 预留 3 行）并折叠超限，否则超限被 Report `!BOUND dropped` 截断丢窗口信息。

**D7 `范围：` 放任务行 `；` 段内、位于 `验证：` 前，不新增分组/依赖语法**
- 被否：任务行外另起表格（tasks.md 现有解析只认任务行与续行）；加 `depends-on` 字段（explore 非目标明确不引入，且依赖由 scope 窗口+延后机制处理）；把 scope 塞进 `验证：` 或描述反引号（污染提示与验证句解析）。
- **反例**：`tools/spec-check/lib/artifacts.mjs:46-49` 现有解析把无法识别勾选标记记为 `parse=partial`；改任务行前缀会破坏既有 `^(\s*)-\s*\[([ xX])\]\s+(\d+)\.(\d+)` 匹配（`:33`），增 `范围：` 只在 rest 文本解析，零解析破坏。

**D8 team 引擎跨组发布：`blocked_by` 与 `write_scopes` 都从同一 scope 派生，不另造依赖语法**
- 被否：team 维持组内发布（口径与 spec-plan/恢复协议漂移，违背 decisions Q4）；tasks.md 新增 depends-on 语法（D7 同因）。
- **反例**：`openspec/changes/archive/2026-12-16-hyprland-multi-machine/tasks.md` 的 1.2（`hypr/install.sh` + `.gitignore`）与 3.3（可能改 `hypr/install.sh`）跨组写同一文件——若 team 仍按组发布且 `blocked_by` 只看组内，跨组重叠无阻塞链；按 scope 前缀链填 `blocked_by`、`write_scopes` 同源才能让任务板挡双写。

**D9 波次调度仅 `auto` 模式启用；`step-task`/`step-group` 保持组序与原停留语义**
- 被否：三模式统一窗口化（用户需求与 explore 非目标均限定 auto；step 模式审核呈现按组/任务顺序，窗口跨组会打乱停留点）。
- **反例**：step-group 的停留点定义在 `execution.md:41`（每个批次（组）核对后停留审核），若一次窗口跨组派发，组 2 先于组 1 完成会让「批次 N」提交粒度与证据集错位；保留组序即不破坏「审核-提交分离」。

**D10 长度治理：借本次重写压缩回硬界，不扩阈值、不新建 ref 文件**
- 被否：新增 `refs/wave.md` 外移（需改入口指针与单次加载路由，触达面膨胀且 refs 已有 8 文件）；直接追加不改旧句（必然越界触发宿主中段裁剪）；放宽 coordination §10 上限（违反 spec「入口与资源按单次加载完整交付」）。
- **反例（实测）**：`agent/skills/spec-apply/refs/execution.md` 现 8262 cp、`agent/skills/spec-plan/SKILL.md` 现渲染 8240（>8192），均已越历史硬限；`coordination.md` 现 6332/6400 仅余 68 cp。直接追加 coordination 新行会 >6400 触发宿主裁剪，把整个集中契约/注入段截掉比不写更危险。

---

## ⑤ 逐任务组实现要点（tasks.md 分组建议）

> 组 = 审核/提交批次（不限定执行顺序）；下述每组内文件互不重叠，auto 模式下按 `范围：` 就绪窗口可跨组并发。每组给出任务行骨架（含 `范围：` 与验证句），可直接对齐落档 tasks.md。

### G1 脚本核心契约（T9 + T12）
- **1.1** `tools/spec-check/lib/artifacts.mjs`：实现 `parseTasks` 的 `范围：` 解析（含 `范围：无`/缺省 null）、`normalizeScopePath`/`parseScopeField`/`scopesOverlap`（严格 §2 前缀判据）、`computeWindow`（legacy/active/window 三态、组序扫描、冲突延后、parallelism 截断、scopeUnknown）、`windowLines`（WINDOW/TASK/DEFER 行、legacy 委托 `currentGroupLines`），保留 `currentGroupLines` 原行为；同步文件头注释。**范围：`tools/spec-check/lib/artifacts.mjs`**。验证：`node --test tools/spec-check/test/artifacts.test.mjs` 全绿；`grep -c 'export function computeWindow' tools/spec-check/lib/artifacts.mjs` = 1；`grep -c 'export function windowLines' tools/spec-check/lib/artifacts.mjs` = 1；`grep -c 'export function scopesOverlap' tools/spec-check/lib/artifacts.mjs` = 1。
- **1.2** `tools/spec-check/test/artifacts.test.mjs`：补 scope 解析、重叠归一（`a/b` vs `a/b/c`、`a/b.ts` vs `a/b`、尾斜杠）、跨组窗口、冲突延后、parallelism 上限、active+received 模式、legacy 全无 scope、scopeUnknown 入 `!SCOPE` 源数据、`windowLines` 有界折叠用例。**范围：`tools/spec-check/test/artifacts.test.mjs`**。验证：同上 `node --test` 全绿且 `grep -c "test('" tools/spec-check/test/artifacts.test.mjs` ≥ 11（新增 ≥5 例）。

> **终形态（2026-12-23 执行期核对）**：T1.1 落地 `lib/artifacts.mjs`（+215/-2，现 414 行）。实测事实：`SCOPE_FIELD` 定界 = 行首或 `；` 分隔后、取值到 `；验证：`/行尾止（防描述里反引号字面提及误认，实测本变更 tasks.md 21 任务全部正确解析）；`parseScopeField` 对非法取值（brace/glob/绝对路径/`..`）返回 `null` 入 `scopeUnknown`（主会话契约裁定，T1.2 断言按此）。**口径留痕**：legacy 判据实现为「全任务（含已勾选）无显式范围标记」，契约字面为「unchecked 全 null」——仅「已勾选带范围 + 未勾选全无」罕见场景分歧，实现判非 legacy → `!SCOPE` 人工兜底（保守安全、不阻断在途），测试两场景（全无/全有）无分歧。active 模式 `ids=`/`TASK` 用登记簿条目原文（如 `T1.1@r2`），window 模式用解析 id（如 `1.1`）。T1.2 新增 12 例、既有 6 例保留（`test('` 计 19）。验收：`node --test test/artifacts.test.mjs` 19/19 全绿；全量 `node --test tools/spec-check/test` 122/122（skipped 0、exit 0）；grep 三导出 = 1/1/1。

### G2 CLI 窗口化与集成（T10, T11, T13, T14, T15, T16）
- **2.1** `tools/spec-check/bin/preflight-apply.mjs`：把 `readRegistry` 与快照/`parallelism` 读取提前；`currentGroupLines` 调用替换 `windowLines`（预算 `remaining` 预留 3 行）；`scopeUnknown` 非空时 `report.problem('SCOPE', …)`；legacy 不改旧输出；header 与 USAGE 注窗口术语。**范围：`tools/spec-check/bin/preflight-apply.mjs`**。验证：`node --test tools/spec-check/test/cli.preflight-apply.test.mjs` 全绿；`grep -c 'windowLines' tools/spec-check/bin/preflight-apply.mjs` ≥1；`node --test` 中含行数 ≤25 断言通过。
- **2.2** `tools/spec-check/bin/recover.mjs`：窗口渲染 + `NEXT=` 三态（在途/窗口/legacy）；registry/snapshot 变量提前可读；`SEGMENT` 与 `parse=partial` 不变。**范围：`tools/spec-check/bin/recover.mjs`**。验证：`node --test tools/spec-check/test/cli.recover.test.mjs` 全绿；`grep -c '从就绪窗口继续' tools/spec-check/bin/recover.mjs` = 1；`grep -c '本波在途' tools/spec-check/bin/recover.mjs` = 1。
- **2.3** `tools/spec-check/test/cli.preflight-apply.test.mjs`、`cli.recover.test.mjs`、`integration.test.mjs`：fixture 带 `范围：`，补 active/src=receipt、冲突延后、legacy 回退与 ≤25/≤35 行、≤6KB 断言；36 任务 fixture 跨组 scope 不相交并断言 `WINDOW` 跨组。**范围：`tools/spec-check/test/cli.preflight-apply.test.mjs`,`tools/spec-check/test/cli.recover.test.mjs`,`tools/spec-check/test/integration.test.mjs`**。验证：`node --test tools/spec-check/test/cli.preflight-apply.test.mjs tools/spec-check/test/cli.recover.test.mjs tools/spec-check/test/integration.test.mjs` 全绿。
- **2.4** `tools/spec-check/README.md`：覆盖表与「恢复摘要与就绪窗口」节改 `WINDOW`/`TASK`/`DEFER`、legacy `GROUP`、`!SCOPE`、`parallelism` 来源。**范围：`tools/spec-check/README.md`**。验证：`grep -c '就绪窗口' tools/spec-check/README.md` ≥2；`grep -c 'WINDOW' tools/spec-check/README.md` ≥1；`grep -c '当前最小编号未完成组' tools/spec-check/README.md` = 0。

> **终形态（2026-12-23 执行期核对）**：T2.1 `+34/-11`（A1=`readRegistry(path.dirname(target))`、`--snapshot` 取所在目录；`maxTasks` 预算 budget-3；`!SCOPE` 走 `report.problem('SCOPE',…)` 不改 VERDICT；自证冒烟 7 场景含 `--snapshot` 自定义目录/999 回退 3）。T2.2 `+43/-17`（A1 落地 `recover.mjs:106`；NEXT 三态 `:189-194`，在途行含 A5「先 grep state=active 核对回填再判」；池快照摘要与单路由显示保持 model-pool 版原样 `describeApplyRoutes` 未动）。T2.3 `+277/-13`（preflight 11 例=既有 7+新增 4；recover 10 例=新增 3+改写 7；integration 36 任务 fixture 跨组精确文件路径，断言 `WINDOW … ids=1.1,1.2,1.3,1.4,1.5,1.6,2.1,2.2 parallel=8` 跨组选出）。T2.4 `+13/-5`（grep 6/3/0；行号锚漂移 `:47/:51→:74/:78`、`:100-106→:143-149`）。验收：三测试文件 22/22（skipped 0、exit 0）、全量 `node --test tools/spec-check/test` **129/129**。留痕：①并行竞态模式成立——T2.3 先收时 recover 侧 5 例因 T2.2 未落地而失败，T2.2 落地后复跑全绿，主会话统一收口验证（与 G1 同型）；②T2.2 主动按 spec-self-check delta 补 `!SCOPE`（T11 要点未列但规格要求，实现与规格一致性优先）；③T2.4 首读登记簿见 `agent=pending` 占位（派发-回填时序窗口），检查点重读自愈——运行观察，无需处置。

### G3 spec-apply 四文档（T1–T4）
- **3.1** `agent/skills/spec-apply/SKILL.md`：按 ①T1 改 5 处（速查、§三骨架、共同纪律、协调纪律、指针句保持）。**范围：`agent/skills/spec-apply/SKILL.md`**。验证：`python3 -c "import re;s=open('agent/skills/spec-apply/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert '从就绪窗口继续' in s and '波次' in s and '组间串行' not in s;assert len(re.findall(r'^## ',s,re.M))==7"` 退出 0。
- **3.2** `agent/skills/spec-apply/refs/execution.md`：按 ①T2 重写窗口/波次/两段核对/组收尾挂点/team 跨组/失败延后，压缩至 ≤8192 cp。**范围：`agent/skills/spec-apply/refs/execution.md`**。验证：`python3 -c "s=open('agent/skills/spec-apply/refs/execution.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '就绪窗口' in s and '波次' in s and 'DEPENDENCY-NOT-READY' in s;assert '组间串行' not in s;assert '组内并发派发' not in s"` 退出 0；`grep -c '干净窗口' ...` ≥1。
- **3.3** `agent/skills/spec-apply/refs/coordination.md`：按 ①T3 改 §2/§3/§4/§8/§9，等量压缩守 6400 cp。**范围：`agent/skills/spec-apply/refs/coordination.md`**。验证：`python3 -c "s=open('agent/skills/spec-apply/refs/coordination.md',encoding='utf-8').read();assert 3800<=len(s)<=6400,len(s);assert 'DEPENDENCY-NOT-READY' in s and 'src=receipt' in s and '就绪窗口' in s;assert 'coord-inject:start' in s and 'coord-inject:end' in s"` 退出 0；注入段行数 `awk '/coord-inject:start/,/coord-inject:end/' ... | wc -l` 在 7–15 行。
- **3.4** `agent/skills/spec-apply/refs/failure-modes.md`：按 ①T4 增/改行。**范围：`agent/skills/spec-apply/refs/failure-modes.md`**。验证：`python3 -c "s=open('agent/skills/spec-apply/refs/failure-modes.md',encoding='utf-8').read();assert len(s)<=8192;assert 'DEPENDENCY-NOT-READY' in s and 'src=receipt' in s and '!SCOPE' in s and '就绪窗口' in s"` 退出 0；`grep -c '当前组' ...` = 0。

> **终形态（2026-12-23 执行期核对）**：T3.1 `+12/-9`（渲染 5154≤8192、`##` 7 节不变、五处落点：速查/§三骨架/共同纪律/协调纪律改毕、指针句未动）。T3.2 `+39/-39` **重写压缩 len=8182**（上限 8192、余 10 cp；`:8` 就绪窗口+波次全契约、`:20` team 跨组发布（A2）、三模式表波次语义、`:50` 失败纪律含 DQ3=d、`:52` 组收尾挂点=波次收口、`:62/:71` 干净窗口触发点=波次收口；单一权威源精简重复示例与转指，契约条目全保留）。T3.3 `+45/-52` **等量压缩 len=6396**（守 6400 上限、余 4 cp；§2 状态机扩展 `active --回执+轻核对--> active+src=receipt --收口验证通过+勾选--> done` 与依赖延后出口、§3 派发序+波次收口步、§4 注入段 11 行（第 0 条池自证未动、第 3 条 name 条目）、§8 新增 #6–#9 四行、§9「本波任务」；压缩源=§1 证据行号/§5 重复格式块/§7 收紧；grep 常量 11/11 保留）。T3.4 `+7/-2` len=5278（`:11` 暂停当前波、`:12` 依赖延后 DQ3=d、`:13` 收口验证失败、`:22` 自检行窗口化、`:27` legacy 回退、`:28` !SCOPE missing|invalid、`:37` active+src=receipt 恢复语义；「当前组」0 残留）。验收：4×验证句 exit 0。**运行规则 R1 留痕见 tasks.md 附录**（DQ3=d 漂移上浮-裁决-修正闭环）。收尾核查裁定 R2（用户）：T3.4 追加两处置行——授权扩写 scope 回写（防双写）与同窗批量池外漂移暂停判据，留痕见 tasks.md 附录 R2。

### G4 spec-plan / spec-workflow 口径（T5–T8）
- **4.1** `agent/skills/spec-plan/SKILL.md`：按 ①T7 改 `:111`（组语义 + `范围：` 字段），等量压缩使渲染 ≤8192。**范围：`agent/skills/spec-plan/SKILL.md`**。验证：`python3 -c "import re;s=open('agent/skills/spec-plan/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);r=len(s)-len(fm)+343;assert r<=8192,r;assert '范围：' in s and '组间串行' not in s and '组间严格串行' not in s"` 退出 0；`grep -c '^## ' ...` 维持既有节数。
- **4.2** `agent/skills/spec-plan/refs/planning.md`：按 ①T8 改 `:68-74`。**范围：`agent/skills/spec-plan/refs/planning.md`**。验证：`python3 -c "s=open('agent/skills/spec-plan/refs/planning.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '范围：' in s and '不限定执行顺序' in s and '组间严格串行' not in s"` 退出 0。
- **4.3** `agent/skills/spec-workflow/SKILL.md`：按 ①T5 改 `:43/:63/:65/:68/:70`。**范围：`agent/skills/spec-workflow/SKILL.md`**。验证：`python3 -c "import re;s=open('agent/skills/spec-workflow/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert 'WINDOW' in s and '就绪窗口' in s;assert '最小编号未完成组' not in s"` 退出 0。
- **4.4** `agent/skills/spec-workflow/refs/failure-modes.md`：按 ①T6 改 `:13`。**范围：`agent/skills/spec-workflow/refs/failure-modes.md`**。验证：`grep -c '就绪窗口' agent/skills/spec-workflow/refs/failure-modes.md` ≥1；`grep -c '再判组' agent/skills/spec-workflow/refs/failure-modes.md` = 0；`python3 -c "assert len(open('agent/skills/spec-workflow/refs/failure-modes.md',encoding='utf-8').read())<=8192"` 退出 0。

> **终形态（2026-12-23 执行期核对）**：T4.1 `+7/-7` **渲染 8178**（越线 8240→8178 净压缩 62 cp；组语义句两模式+`范围：` 契约+精确到文件粒度；压缩源=重复转指/恢复速查重复句/1.75 细则转指/§八§九冗注；`##` 10 节不变）。T4.2 `+5/-5` len=8118（`:68-74` 五处：去串行化/组语义/写范围不相交/`范围：` 唯一机械输入+语法/单组 ≤ parallelism 两模式；h2=4）。T4.3 `+6/-6` **渲染 7729**（契约五处+**裁决补改 `:69`**；恢复协议红线与询问流程保留）。T4.4 `+1/-1` len=2427（`:13` 再判就绪窗口/在途波+legacy 回退说明；parse=partial/registry=legacy 语义保留）。**留痕（G6.2 执行提示）**：T4.3 上浮「最编号**的**未完成组」带「的」变体可绕过 6.2 验证句精确 grep（模式不含「的」）——已当批次裁决补改（grep 残留泛查 0 命中）；6.2 执行期主会话**加宽 grep 模式**（如 `grep -rn '最编号' agent/skills/ | grep -v '就绪窗口'`）兜底同类变体。验收：4×验证句 exit 0。

### G5 delta specs 与严格校验（T18–T21）
- **5.1** T18 spec-apply delta：按 ③3.3 写 MODIFIED 9 条 + ADDED「就绪窗口与波次调度」。**范围：`openspec/changes/spec-apply-auto-concurrency/specs/spec-apply/spec.md`**。验证：`openspec validate spec-apply-auto-concurrency --strict` 退出 0；python 断言标题逐字存在于主规格、Requirement 正文 ≤500、每个 Scenario 含 WHEN/THEN、MODIFIED 的旧场景名保留或显式替换。
- **5.2** T19 spec-workflow delta、**5.3** T20 spec-self-check delta、**5.4** T21 spec-plan delta：按 ③3.3 各自 MODIFIED；与 G4 文档措辞逐句一致（不引入 `当前组` 旧语）。**范围：各自 delta 文件**。验证：`openspec validate spec-apply-auto-concurrency --strict` 退出 0 且输出无 `WARNING`；`grep -c '分组间串行' openspec/changes/spec-apply-auto-concurrency/specs/spec-plan/spec.md` = 0（场景名替换为跨组窗口并发）；全部 delta 文件 `grep -c '当前组'` = 0（标题 T20 标题 `恢复摘要与当前组提取` 除外，若保留原标题则只允许该标题行命中 1）。
  - 机械断言脚本（落档前/执行期同跑）：`python3 - <<'PY' ...` 逐 delta 校验 Requirement 正文 ≤500、MODIFIED 标题与 `openspec/specs/<cap>/spec.md` 逐字存在、场景含 WHEN/THEN；`openspec validate --all --strict` 退出 0。

> **终形态（2026-12-23 执行期核对）**：T5.1 `+14/-14`（9 MODIFIED + 2 ADDED 逐 Requirement 核对：修正 team 并发约束对齐 execution.md:26、ADDED 两拆条补 `WINDOW`/`TASK`/`DEFER` 与波次在途不计窗、DQ3=d 明示「count 仅留痕不作判据」、`src=receipt`/`missing=<…> count=<n>` 补齐；正文 ≤500 最大 499；「当前组」仅余 T20 类场景标题行；`count>=2`/`组间串行` 0 命中；titles-ok 9/9）。T5.2 三 delta `+3/+4/+5`（spec-workflow：legacy 旧语清+`WINDOW active=` 对齐；spec-self-check：删实现不存在的 `source=tasks.md parse=ok`、`format=legacy`→`registry=legacy`、正文压 494；spec-plan：**A6 场景名保留**「分组间串行」改 step 限定语义+新增「跨组就绪窗口并发」+`范围：` 精确文件粒度）。验收：`openspec validate --strict` 0 警告、grep 跨组就绪窗口并发=1。**留痕**：code-design ⑤5.2 验证行「`grep '分组间串行'` = 0」与任务原文 A6（保留场景名）矛盾——按任务原文执行（openspec validator 亦要求 MODIFIED 不丢场景名）；该 grep 属 code-design 细节漂移，已随本终形态覆盖（G6.2 的 grep 路径不含 specs/，无连锁）。

### G6 文档同步与收口回归（T17 + 全量门禁）
- **6.1** `dsh/README.md`：按 ①T17 改 `:158/:160/:168/:190` 及相关「当前组/组内/组间」表述。**范围：`dsh/README.md`**。验证：`grep -c '就绪窗口' dsh/README.md` ≥2；`grep -c '组间串行' dsh/README.md` = 0；`grep -c '当前组' dsh/README.md` = 0。
- **6.2** 全量文档一致性：`grep -rn '组间串行\|组间严格串行\|最小编号未完成组' agent/skills/ tools/spec-check/README.md dsh/README.md` 零命中（历史归档目录不在命令行路径内）；`grep -rn '最小编号未完成组' agent/skills/` = 0；`grep -rn '当前组' agent/skills/` 仅允许出现在 T18-T21 主规格引用或明确 legacy 说明行（以设计核对为准）。
- **6.3** 长度门：`python3 -c` 逐文件断言：spec-apply SKILL 渲染 ≤8192；execution.md len ≤8192；coordination 3800 ≤ len ≤ 6400；failure-modes ≤8192；spec-workflow SKILL 渲染 ≤8192；spec-workflow refs/failure-modes ≤8192；spec-plan SKILL 渲染 ≤8192；planning.md ≤8192（退出码 0）。
- **6.4** 回归：`node --test tools/spec-check/test` 全绿（`node --test tools/spec-check/test 2>&1 | grep -E '^ℹ fail 0'` 命中）；`openspec validate spec-apply-auto-concurrency --strict` 与 `openspec validate --all --strict` 均 exit 0；`git diff --check` exit 0。
- **6.5** 行为冒烟（执行期用临时 fixture 或本变更自身）：构造 2 组、组间 scope 不相交的临时 tasks.md + progress.md，跑 `node .../preflight-apply.mjs` 断言 `WINDOW` 同时含 `1.x` 与 `2.x` 任务（跨组并发窗口）；构造跨组 scope 重叠断言后组任务不出现在窗口、`DEFER` 含 `conflict=`；登记簿 active 断言 `WINDOW active=…`。验证：临时目录脚本退出码 0，断言命中；临时目录清理后不写仓。

> **终形态（2026-12-23 执行期核对）**：T6.1 `+4/-4`（`:158/:160/:168/:190` 四处；残留泛查仅 `:184`「组内单任务合法」=审核批次语义非调度语义，保留合理；grep 4/0/0）。T6.2/T6.3/T6.4 为**零写仓纯检查任务，由主会话直接执行验证句**（验证输出即产出，等效「子代理执行+主会话核对」双步合一——省时裁量，登记簿记 `agent=lead`）：T6.2 四 grep 全零命中（精确两模式 + G4 留痕加宽模式「最编号」泛查 + A9「组内并发」清除）；T6.3 `lengths-ok` exit 0（八文件全过）；T6.4 干净窗口 `node --test` **129/129（fail 0 skipped 0）**、`openspec validate --strict` 与 `--all --strict`（10 passed 0 failed）均 exit 0、`git diff --check` 0。T6.5 零写仓冒烟（`/tmp/smoke-autoconc-run.mjs` 可复核重跑）：三场景断言全命中——跨组窗口 `WINDOW active=0 tasks=2 ids=1.2,2.1 parallel=3`、冲突延后 `DEFER n=1 ids=2.1(conflict=1.2)`、active 在途 `WINDOW active=2 received=1` + recover `NEXT=…本波在途 2…先 grep state=active 核对回填再判`；夹具清理彻底（`cleanupLeftovers:[]`、untracked 前后均空）；主会话复跑 `SMOKE PASS` exit 0。

**任务组与触达对应**：G1→T9/T12；G2→T10/T11/T13/T14/T15/T16；G3→T1–T4；G4→T5–T8；G5→T18–T21；G6→T17 + 全量门禁。任务描述均须引用触达面编号（如「按 code-design ①T9」）并带 `范围：` 段。

---

## ⑥ 设计假设与未决项

### 假设
1. **DQ1 取选项 a**（tasks.md 任务行新增 `范围：`）；若用户选 b，则 T9 需额外读 `code-design.md` ① 触达面表、T8/T7/T21 不增字段但需定义 T 编号→路径解析契约，且 T9/T12 用例改依赖第三文件（**概率低，待 lead 代问**）。
2. 波次调度仅 **auto**；`step-task`/`step-group` 保持组序与原停留/提交节奏（decisions Q2 未扩到 step 模式，用户需求限定 auto）。
3. 就绪窗口扫描顺序 = tasks.md 文件序（`## N.` 编号升序、组内任务行序）；`parallelism` 缺省 3，映射现值 8，与在线 `maxActiveSubagents`（默认 8）共同封顶（取小）；脚本不硬编码 8。
4. 旧变更兼容：全 tasks.md 无 `范围：` → legacy 模式输出原 `GROUP`/`TASK` 与旧 `NEXT`，不阻断在途；混合（部分有 scope）→ 无 scope 任务入 `scopeUnknown` 并 `!SCOPE`，不进自动窗口，人工补 scope 或回退。
5. 依赖未就绪用 `void`+`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`（不增状态/字段；`count` 仅留痕）；转真实失败判据 = 上一波报缺的产出所属任务已勾选、本波仍报缺（DQ3=d；重试一次→暂停），重试计数与依赖延后计数分开。
6. 回执中间态用 `state=active`+`src=receipt`；波次收口验证通过才 `state=done` 并勾选 tasks.md；恢复时按该标记直接进收口，不重派不轮询。
7. team 引擎与 subagent 共用同一 scope 口径与波次收口：跨组发布、`blocked_by` 按组序在前的 scope 重叠链填、`write_scopes`=scope；任务板 `blocked_by` 就绪性由任务板判定，不另造依赖语法（发布面细则见待决 DQ4）。
8. 脚本 `preflight-apply`/`recover` 保持只读（除 `--write-snapshot` 原边界）；不新增 CLI flag、不改 `snapshot.mjs`/`registry.mjs`/`mapping.mjs`；报告契约（行式、`!` 行、`VERDICT`、退出码 0/1/2、有界行数/字节）不变。
9. delta specs 在落档阶段由 spec-plan 生成；执行期任务核对/维护其为 T18–T21，不改主规格（归档时同步）。
10. 不触碰 `dsh/spec-workflow.yaml`、白名单、路由快照 schema、`refs/routing.md`、`agent/skills/README.md`（后者无组序/当前组表述）。

### 未决项
见下节「待决问题」DQ1–DQ4；均并入落档分歧点提问，不阻塞本设计成稿与落档（按推荐值即按假设推进，若用户改选按对应分支调整 T7/T8/T18/T21/T9/T12 或 T2/T18）。

---

## 待决问题

### DQ1 分波脚本的 scope 来源（已上行 lead）
- **问题**：decisions Q3/Q5 定「脚本读 tasks.md + progress.md」输出就绪窗口，但现行 tasks.md 任务行只有触达面 T 编号，scope 仅存在于已登记 progress.md 行；未派发/下一波任务无 scope，脚本无法计算下一窗口。
- **选项**：a) tasks.md 每任务行新增机器可读 `范围：<仓内相对路径,逗号分隔>`（与 T 编号并存；progress.md scope 仅作已登记复核/legacy 回退）；b) 脚本解析任务的触达面 T 编号并读 `code-design.md` ① 触达面表映射路径（不改 tasks.md 语法，但读第三文件且依赖表格式稳定）。
- **推荐**：a（机械确定、旧在途零破坏；同步 T7/T8/T18/T21）。
- **影响面**：T7 `spec-plan/SKILL.md`、T8 `planning.md`、T18 `spec-plan delta`、T9 `artifacts.mjs`、T12 单测、T12–T15 fixtures。

### DQ2 既有超长文件（spec-plan SKILL 渲染 8240、execution.md 8262 > 8192）处置
- **问题**：本变更触达的两个 skill 文件在基线已超过单文件 8192 内控/渲染阈值；若只追加窗口内容必越界。
- **选项**：a) 本变更借重写顺带压缩至 ≤8192（spec-plan SKILL 渲染 ≤8192，即 len ≤8079；execution.md len ≤8192）；b) 只要求本次净增 ≤0、历史越线留待专项瘦身；c) 放宽/忽略 8192 内控（不推荐，宿主裁剪会中段截断指令）。
- **推荐**：a（满足 spec-apply「入口与资源按单次加载完整交付」；压缩不改语义）。
- **影响面**：T2 `execution.md`、T7 `spec-plan/SKILL.md`；验证门见 ⑤6.3。

### DQ3 依赖未就绪「连续两轮」的转则口径
- **问题**：decisions Q5 定「依赖类延后重排不消耗重试名额；连续两轮依赖阻塞或真实失败 → 按现有重试一次→暂停报告纪律」，需把「连续两轮」落到可执行计数。
- **选项**：a) 同一任务连续两次（两个波次）回执判 `DEPENDENCY-NOT-READY` → 转入真实失败纪律：fresh 重试一次，仍失败暂停报告（`reason` 记 `count=1|2`）；b) 第二次依赖阻塞即暂停并报告，不再重试；c) 无上限延后（不推荐，任务可能永久卡死）。
- **推荐**：a。
- **影响面**：T4 `spec-apply/refs/failure-modes.md`、T3 `coordination.md` §2/§8、T18 spec-apply delta、T2 `execution.md`。

### DQ4 team 引擎跨组发布面与 `blocked_by` 链的粒度
- **问题**：decisions Q5 定「team 引擎同步放开跨组（blocked_by 按 scope 重叠链填跨组）」，未定发布面是「本波就绪窗口」还是「一次发布更多未完成任务由任务板挡依赖」。
- **选项**：a) 按波次窗口跨组发布（窗口内已无 scope 重叠，`blocked_by` 通常为空，仅显式依赖/预发布后续冲突链时填跨组 scope 重叠前置）；b) 一次发布全部未完成任务（受任务板 `maxTasks` 上限分批），每卡 `blocked_by` 填组序在前且 scope 重叠的跨组任务 id（全量 scope 链），由任务板判定就绪、主会话按波次收口；c) 维持按组发布（违背 decisions Q5，不推荐）。
- **推荐**：b（最贴合「blocked_by 按 scope 重叠链填跨组」与任务板依赖图能力；实施时以 `maxTasks` 分批，波次收口仍走 T2/T18 两段核对）。
- **影响面**：T2 `execution.md` team 段、T18 spec-apply delta「team 执行引擎」、T3 `coordination.md` §9 措辞。

---

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：/tmp/spec-flow/spec-apply-auto-concurrency/challenge.md（只此一份，只读攻击零写入）
- 路由：challenge=zai-coding-cn/glm-5.4（自证 ROUTE-ACK model=glm-5.4，与派发参数一致，无回退）
- 档位：L2（触达面 >2 文件且含新接口，同 1.7 判据；派发 fresh 具名 challenge 子代理）
- 覆盖：触达面 21 项，攻击覆盖 21 项（15 攻击过 + 6 攻击后未找到可推翻证据）
- 攻击点：17 条（翻案级 0 / 修正级 6 / 记录级 11；A17 被证据驳倒）
- 关键证据：A1 registry 路径断链（lib/registry.mjs:49 注释与实现相悖 + 真实在途变更 recover 输出 registry=missing 可复现）；A2 DQ4-b 与 D2 矛盾（dsh-tool-agent-team README「自行认领就绪任务」=滚动补派换引擎）；A3 链长 ≥3 必暂停反例（W→X→A→B）；A4 真实 progress.md 含 brace/绝对路径 scope（/tmp/spec-flow/seed-testenv-community-data/progress.md:15,18）；A6 spec-plan spec.md:111-114「分组间串行」场景
- 结论：部分修正——方向（就绪窗口+波次制+两段核对+`范围：`）幸存，落点需修；无翻案级，不暂停裁决
- 处置：修正级 A1（脚本读登记簿路径改 /tmp/spec-flow/<change>/，夹具同步，A1+A5 同修防在途死锁）/ A5（active 行先核对回填再判；注入段「读 agent=<你的 name> 条目」）/ A2（DQ4 推荐改 a 按波次窗口跨组发布）/ A3（DQ3 判据换「missing 产出所属任务已勾选仍缺」或 count>=3，随落档分歧点问用户）/ A4（parseScopeField 拒绝 brace/glob/绝对路径/..，!SCOPE invalid）/ A6（T21 双场景替换、T8 补 step 组序与范围不相交）——并入落档 design.md/tasks.md 最小改动面；记录级 A7-A17 作遗留风险条目随落档（A8 ADDED 拆两条、A9 恒真断言改正向、A10 孙代理名额、A11 登记簿易失、A12 parallelism 过期、A13 队头阻塞代价、A14 L1/L0 legacy、A15 多仓假冲突、A16 精确到文件粒度、A17 Team 工具面自检写法）
- 未触发、降档依据：未触发（正常派发）；无降档；质疑线无上浮（无翻案级）

1.75 未触发：C1 不成立——触达面为 skill 文档/规格 delta/零依赖 node 脚本，无页面、组件、布局或视觉改版（命中排除表「纯后端 / CLI / 配置 / 脚本」行）。

---

## 附：修订记录（2026-12-23，外部变更影响审核）

**触发**：期间归档变更 `spec-apply-model-pool-routing` 改变了本设计落档时的基准（skill 文档、主规格、映射文件、spec-check 脚本均有改动）。用户要求重审规划；结论「需要调整，全部为事实性吸收」。

**锚点漂移对照**（执行期以当前文件现读为准）：

| 锚 | 落档时 | 现状 | 结论 |
| --- | --- | --- | --- |
| `execution.md:8` 组间串行 | :8 | :8 原文未变 | 仍有效 |
| `coordination.md` §2/§3/§4/§8/§9 | 节号 18-133 | 节号结构未变；§2 增 `tier` 字段行、§3 派发序含判档、§4 第 0 条为池自证 | 节号仍有效；T3 改动按 v4.1 基底叠加 |
| `lib/registry.mjs:49` 路径错位 | :49 | :49 未修 | A1 修正仍必要 |
| `preflight-apply.mjs:136`/`recover.mjs:138` readRegistry | :136/:137 | :136/:138 | A1 落点行号 +1~2，行为不变 |
| 其余 T5/T10–T15 行号锚 | 落档时行号 | 已漂移（model-pool 改 2–96 行不等） | 执行期按行为描述定位，不按行号 |

**长度基线更新**（② 证据锚「文件头实测基线」过时）：execution.md 8262→**8186**（已回阈值内，仍需为窗口内容腾空间）；coordination.md 6332→**6383**（余量 68→**17 cp**，T3 压缩压力加大，§1/§5/§7 压缩来源不变）；spec-apply SKILL 4389→4657；failure-modes 3423→4261；routing.md 7727（新增本文件改动事实）；spec-workflow SKILL 7225→7478；spec-plan SKILL/planning 未变。

**delta 基准合并**（已应用到 specs/）：spec-apply delta「登记簿 v4 路由审计与漂移处置」以 model-pool 后正文为基底（池 `tier` 字段、`POOL-MEMBER` 留痕、legacy 放行句全保留）+ 波次收口改写，场景补齐至 5；spec-self-check delta 补「池快照摘要」场景与池摘要正文句。

**设计适配**（已应用到 design/tasks）：波次内逐任务判档 `dispatch --key apply --tier <档>` 取参（池形态下同波任务可异档）；登记簿 v4.1 基底叠加 `src=receipt`/`DEPENDENCY-NOT-READY`；routing.md 已池化、维持「不做」；`范围：` 引导精确到文件粒度（spec-plan delta 场景已补，防同目录假冲突损失并发）。

**省时目标核查**（用户要求）：主收益=跨组无冲突并发（真实变更多数任务写范围不相交，直接倍增吞吐）✓；已拍板取舍=波次制队头阻塞（Q2，A13 留痕）；执行期可调保守点=A10 孙代理名额/A16 目录级范围假冲突（本修订已通过「精确到文件」引导缓解）/收口串行验证。七项决策不变。
