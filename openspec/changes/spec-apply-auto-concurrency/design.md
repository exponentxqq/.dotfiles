# Design

## Context

spec-apply 的批次循环骨架以「组 = 编号最小的未完成组」推进：组内可并发派发（上限 `parallelism`，现值 8）、组间严格串行（`agent/skills/spec-apply/refs/execution.md:8`）。组序由 spec-plan 落档时按审核批次划分（`agent/skills/spec-plan/SKILL.md` §七②「组间串行」），不承载写冲突信息——写范围（scope）重叠判据已存在于登记簿协议（`coordination.md` §2 前缀判据）。自检脚本按「当前组」输出（`tools/spec-check/lib/artifacts.mjs` 的 `currentGroupLines`），且脚本读登记簿路径与 skill 实际写入路径存在既有错位（`lib/registry.mjs:49` 注释 `/tmp/spec-flow/` vs 实现 `openspec/changes/<change>/`，model-pool 变更后仍未修）。平台事实：subagent 在线上限 8、完成通知自动递送、子代理不能直问用户（DELEGATED_CALLER）。

**2026-12-23 修订**：期间归档变更 `spec-apply-model-pool-routing` 已改变基准——登记簿升 **v4.1**（新增 `tier=<light|standard|heavy>` 档位字段，池形态派发必填、扁平不要求、旧行缺视为 legacy 放行）；`apply` 键池化三档、dispatch 派发取参变为**逐任务判档**（`dispatch --key apply --tier <档>`，池成员自证 `POOL-MEMBER` 放行不重派）；长度基线变为 execution.md 8186 / coordination.md 6383（余量仅 17 cp）/ spec-apply SKILL 4657 / failure-modes 4261 / routing.md 7727 / spec-workflow SKILL 7478。本变更的设计适配：波次内**逐任务判档**取参（每任务 `--tier` 可异档）、登记簿在 v4.1 基底上叠加 `src=receipt` 中间态与 `DEPENDENCY-NOT-READY` 延后（不新增状态机状态、不动 `tier` 字段语义）；routing.md 已池化重写（7727 cp），本变更维持不改（其「每批 dispatch 带 `--tier`」节奏与波次调度正交）。execution.md:8 的组间串行表述与 coordination §2/§3 节号结构未变，其余行号锚以当前文件为准（见 code-design.md 修订记录）。

规划材料（权威细节）：同目录 `code-design.md`（阶段 1.7 代码设计，含触达面 T1–T21、接口签名与逐组要点）与 `decisions.md`（阶段 1.5 收敛留痕 + DQ1–DQ4 拍板 + 2026-12-23 修订审核）。

## Goals / Non-Goals

**Goals:**

- auto 模式 subagent 引擎按就绪窗口跨组并发（scope 无重叠才同窗、冲突延后、波次制收口）。
- 两段核对：回执即轻核对、波次收口干净窗口验证通过才勾选。
- 依赖类失败延后重排（不耗重试名额）；「产出已就绪仍缺」才转真实失败。
- tasks.md 新增机器可读 `范围：` 字段；波次调度进 spec-check 脚本（含登记簿路径修正）。
- team 引擎按波次窗口跨组发布（与 subagent 同构）。
- 全链路口径统一（spec-plan/spec-workflow/spec-apply/spec-self-check 文档与 delta）；超长文件（execution.md 8262 cp、spec-plan SKILL 渲染 8240）借重写压缩回 ≤8192。

**Non-Goals:**

- 不改 step-task/step-group 模式（保持组序与停留语义）。
- 不引入 depends-on 语法（依赖由 scope 窗口 + 延后机制处理）。
- 不改 `dsh/spec-workflow.yaml` 键（engine/parallelism 语义不变）、路由快照 schema、主规格（归档同步）。
- 不动 CI/密钥/生产配置；不改 tasks.md 分组格式（`## N. 组名` 不变）。

## Decisions

> 完整决策论证（含被否方案与反例）见 `code-design.md` ④ D1–D10 与其「附：阶段 1.72 方案质疑」；本节录结论与拍板。

### 栈识别（writer skill 接线）

触达面 = 8 个 skill 文档 + 3 个零依赖 node ESM 脚本 + 4 个 delta（markdown）——主体为 skill 文档，**writer skill = `writing-skills`**（用户于阶段 1.7 前三选一确认；聚合层 `~/.agents/skills/writing-skills` 可加载）。其分层/单文件硬界/单一权威源/配方化措辞为本次实现硬约束；脚本部分沿用 spec-check 既有风格（零依赖 ESM、行式有界报告、只读自检）。

### 已定决策（用户拍板，阶段 1.5 + 落档分歧点）

| # | 决策 | 拍板 |
| --- | --- | --- |
| 1 | 调度 = 就绪窗口（scope 无重叠才同窗、冲突延后）+ **波次制**（每波全回执→收口→下一波，不滚动补派） | 阶段 1.5 Q1/Q2 |
| 2 | 核对 = 回执即轻核对（diff stat+ROUTE-ACK+验证输出摘要）；波次收口 = 干净窗口逐任务验证句+diff，通过才勾选 | 阶段 1.5 Q2 |
| 3 | 依赖失败 = 延后重排不耗重试名额；**转真实失败判据 = 上一波报缺的产出所属任务已勾选、本波仍报缺** | 阶段 1.5 Q5 + DQ3=d |
| 4 | 波次脚本进 spec-check（scope 分波进 `lib/artifacts.mjs`）；登记簿读取路径修正为 `/tmp/spec-flow/<change>/` | 阶段 1.5 Q3 + DQ1=a + 质疑 A1 |
| 5 | 口径 = 三文档统一 + team 按波次窗口跨组发布（与 subagent 同构，`blocked_by`/`write_scopes` 与登记簿 scope 同源） | 阶段 1.5 Q4 + DQ4=a（质疑 A2 否掉「一次发布全部」） |
| 6 | tasks.md 任务行新增 `范围：<仓内相对路径,逗号分隔>`（零写仓 `范围：无`；禁 brace/glob/绝对路径/`..`；旧变更 legacy 组序回退） | DQ1=a + 质疑 A4 |
| 7 | 超长文件借重写压缩回 ≤8192（execution.md、spec-plan SKILL.md），coordination.md 守 3800–6400 等量压缩 | DQ2=a |
| 8 | model-pool 适配：波次内**逐任务判档**取参（`dispatch --key apply --tier <档>`，池形态下每任务可异档）；登记簿 v4.1 基底叠加 `src=receipt`/`DEPENDENCY-NOT-READY`（不动 `tier` 字段语义）；routing.md 已池化维持不改；`范围：` 引导精确到文件粒度（防同目录假冲突损失并发——省时核查产出） | 2026-12-23 修订审核（事实性吸收，无新拍板项） |

### 执行环境

- 执行环境：直用主工作区。创建于 2026-12-23（衔接点判定：主工作区干净、检出分支即 feature/spec-apply-auto-concurrency、无并行 worktree，隔离判据未命中）

### 关键实现决策（摘 code-design ④，含质疑修正）

- **D1 scope 源 = tasks.md `范围：` 字段**（登记簿 scope 仅作已登记任务复核/legacy 回退）；被否：读第三文件映射/预登记全任务/从描述猜。
- **D2 波次制**（不滚动、不全量并发）；质疑 A13 留痕代价：同波最慢任务决定整波时长（队头阻塞），用户已接受。
- **D4 回执中间态 = `state=active`+`src=receipt`**（不改 schema 不增状态）；恢复时按该标记直接进收口。
- **D5 依赖延后 = `void`+`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`**（新行 `@r<n+1>` 再入窗）；DQ3=d 判据防链长误伤。
- **D6 脚本输出 `WINDOW`/`TASK`/`DEFER`，保留 `GROUP`/`TASK` 作 legacy 回退**；`!SCOPE` 报缺范围不猜；`!SCOPE invalid` 拒 brace/glob/绝对路径（A4）。
- **D7 `范围：` 在任务行 `；` 段内、`验证：` 前**，不动勾选正则（`artifacts.mjs:33` 零破坏）。
- **A1 修正：`preflight-apply`/`recover` 的 `readRegistry` 改读 `path.dirname(snapshotPathFor(change))`**（`--snapshot` 时取其所在目录）；T13/T14/T15 测试夹具把 `progress.md` 写到 `/tmp/spec-flow/<change>/` 并清理。
- **A5 修正：在途态 NEXT 追加「先核对回填再判」**；注入段第 3 条「读 `agent=<你的 name>` 的条目」；spec-workflow 恢复协议补 `active+src=receipt` 出口。
- **A6 修正：T21 以「跨组就绪窗口并发（auto）」+「按组序执行（step）」双场景替换「分组间串行」**；T8 组语义句写全两模式。
- **A8 落实：T18 ADDED 拆两条 Requirement**（「就绪窗口调度」+「波次收口与依赖延后」），各守 500 cp 正文限。

### 质疑与演示结论

- **阶段 1.72 方案质疑**（challenge 路由，L2）：17 条攻击点（0 翻案/6 修正/11 记录），结论「部分修正」——方向幸存、修正级 A1–A6 已并入本设计与 tasks；记录级 A7–A17 见 Risks。全文见 `code-design.md` 附录。
- **阶段 1.75 界面演示**：未触发（C1 不成立——纯文档/脚本/规格改动，无界面产出）。

## 触达面清单（承 code-design ①）

| ID | 文件（dotfiles 根仓） | 意图 | 长度约束 |
| --- | --- | --- | --- |
| T1 | `agent/skills/spec-apply/SKILL.md` | 入口骨架窗口化（§三骨架/§二速查/协调纪律） | 渲染 ≤8192 |
| T2 | `agent/skills/spec-apply/refs/execution.md` | 引擎/三模式/留痕/干净窗口展开（唯一权威源） | 压缩至 ≤8192 |
| T3 | `agent/skills/spec-apply/refs/coordination.md` | 登记簿口径窗口化（§2/§3/§4/§8/§9） | 3800–6400 等量压缩 |
| T4 | `agent/skills/spec-apply/refs/failure-modes.md` | 并发窗口失败条目（依赖延后/收口失败/恢复/legacy/!SCOPE） | ≤8192 |
| T5 | `agent/skills/spec-workflow/SKILL.md` | 恢复协议窗口化（3 处+active+src=receipt 出口） | 渲染 ≤8192 |
| T6 | `agent/skills/spec-workflow/refs/failure-modes.md` | 编排侧失败表术语同步 | ≤8192 |
| T7 | `agent/skills/spec-plan/SKILL.md` | §七② 契约去串行化 + `范围：` 字段 | 压缩至渲染 ≤8192 |
| T8 | `agent/skills/spec-plan/refs/planning.md` | 落档批次契约展开（组语义/范围字段/两模式） | ≤8192 |
| T9 | `tools/spec-check/lib/artifacts.mjs` | 就绪窗口核心（`parseScopeField`/`scopesOverlap`/`computeWindow`/`windowLines`） | 零新依赖 |
| T10 | `tools/spec-check/bin/preflight-apply.mjs` | 入口自检窗口输出 + 登记簿路径修正（A1） | ≤25 行报告 |
| T11 | `tools/spec-check/bin/recover.mjs` | 恢复摘要窗口输出 + 三态 NEXT + 路径修正（A1/A5） | ≤35 行 ≤6KB |
| T12–T15 | `tools/spec-check/test/{artifacts,cli.preflight-apply,cli.recover,integration}.test.mjs` | 单测/回归（夹具写 `/tmp` 登记簿） | 全绿 |
| T16 | `tools/spec-check/README.md` | 脚本契约文档同步 | — |
| T17 | `dsh/README.md` | 用户文档同步（入口/恢复/执行半程段） | — |
| T18–T21 | `openspec/changes/spec-apply-auto-concurrency/specs/{spec-apply,spec-workflow,spec-self-check,spec-plan}/spec.md` | delta（本变更工件） | validate --strict 过 |

证据锚与逐文件关键改动点（行号级）见 `code-design.md` ①②；接口签名（`computeWindow`/`windowLines` 返回形状、`范围：` 语法、CLI 行协议、登记簿取值约定）见 `code-design.md` ③。

## 逐任务组要点（承 code-design ⑤，与 tasks.md 对齐）

- **G1 脚本核心契约**：`artifacts.mjs` 实现四导出 + `parseTasks` scope 字段；`artifacts.test.mjs` 用例（解析/重叠归一/跨组窗口/冲突延后/上限/active/legacy/scopeUnknown/有界）。
- **G2 CLI 窗口化与集成**：`preflight-apply`/`recover` 窗口输出与路径修正；三测试夹具带 `范围：` 且登记簿写 `/tmp`；README 同步。
- **G3 spec-apply 四文档**：SKILL.md 骨架/execution.md 重写压缩/coordination.md 等量压缩/failure-modes.md 新条目。
- **G4 spec-plan/spec-workflow 口径**：两 skill 各两文档（契约/恢复协议/失败表），含 A5/A6 修正。
- **G5 delta specs 与严格校验**：T18–T21（本变更已生成，执行期核对维护）。
- **G6 文档同步与收口回归**：dsh/README + 全量 grep 一致性 + 长度门 + `node --test` + `openspec validate` + 行为冒烟。

## Risks / Trade-offs

> 记录级风险（质疑 A7–A17，本次不修、留痕）

- [A7 coordination 净增空间仅 68 cp，压缩来源紧] → 等量压缩 §1/§5/§7 冗句，验证句断言 3800≤len≤6400
- [A10 窗口满 8 时只读孙代理派发可能超限] → 窗口上限为孙代理预留名额或调低 parallelism（运行规则留痕）
- [A11 登记簿在易失 /tmp（宿主 tmpfiles 清理）致中间态/计数丢失] → 丢失时回退人工判定，恢复协议兜底
- [A12 parallelism 取快照 meta 无过期核对] → 改映射后重写快照；运行规则留痕
- [A13 波次制队头阻塞（同波最慢任务决定整波时长）] → 用户拍板取舍；收口可恢复性优先
- [A14 L1/L0 变更 tasks 可能缺 `范围：` 整变更 legacy] → 明示可接受降级；step 模式 `!SCOPE` 噪音容忍
- [A15 多仓无仓前缀假冲突] → 保守安全下界，损失部分并发
- [A16 机械前缀判据比 lead 断言口径判并发保守] → `范围：` 鼓励精确到文件粒度
- [A17 Team 模式工具面自检写法] → `team_task_*` 仅 Team 模式开启后可见，自检按工具面实际可见性

## Open Questions

无（DQ1–DQ4 已全部拍板；实现期可安全回答的细节均已落在 code-design ⑥ 假设清单）。
