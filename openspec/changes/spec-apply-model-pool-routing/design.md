# Design

## Context

spec-apply 执行侧路由现状：`dsh/spec-workflow.yaml` 的 `models.apply` 为单一扁平路由，`preflight-apply`/`recover` `--write-snapshot` 派生 4 键快照（`apply`/`apply_fallback`/`vision`/`verify`），每批 `dispatch --key apply` 取 `args={provider,model}` 原样派发，子代理按快照本键 ROUTE-ACK 自证，登记簿 v4 行记 `route=`，三档回退 fallback→inherit→暂停，白名单 ⊆ profile `allowedModels`。全部执行任务共用一个模型，无复杂度区分——这是本变更要补的缺口。动机见 proposal.md「Why」。

约束：工具零依赖（手写 YAML 解析、未知形状即 `ParseError`）、行式有界报告、exit 0/1/2 契约；skill 文档长度硬界（coordination 3800–6400 cp、其余 ≤8192 cp）；`node --test` 测试面基线 79/78/1（1 条既有断言漂移随本变更修正）；深度契约（触达面 F1–F26、证据锚、接口与数据形状、决策 D1–D15、逐组要点 G1–G9、假设 A1–A10）以**落档副本 `code-design.md`** 为权威，本文件逐断言承载其结论。

## Goals / Non-Goals

**Goals:**
- `apply` 键池化（三档固定档名、允许子集、每档独立 fallback）+ 主会话逐任务判档 + `dispatch --tier` 取参，全程 ROUTE-ACK/STALE/登记簿/回退/白名单适配池形态
- 扁平旧形态行为逐字不变（在途变更与既有流程零阻断）

**Non-Goals:**
- 不池化规划键（lineA/lineB/panel/design/challenge）与 `verify`；不做脚本自动判档、不做 tasks.md 预打标、不做单档 `--model` 覆盖语法；不动 profile 白名单机制与主会话模型切换；不改 DSH 平台能力。

## Decisions

### 栈识别（writer skill 接线）

触达面约一半为 skill markdown 文档（判据表、注入段、协调 schema）+ 零依赖 Node ESM 脚本 + YAML 配置：Spring/Nuxt 自动判据未命中、非纯文档类（含应用代码）→ 按手册三选一**问用户**，用户指认 **`writing-skills`**（其 TDD 纪律、配方非禁令、可观察谓词、长度纪律为本次设计硬约束；证据 = 触达面 F1–F26 中 8 个 markdown 文件 + 15 个代码/配置文件）。执行半程沿用此结论（落档记录唯一来源）。

### 已定决策（用户拍板，阶段 1.5 + 落档分歧点）

| 决策 | 结论 |
| --- | --- |
| 判档主体 | 主会话按判据表逐任务判档（Q1）；dispatch 保持纯解析角色 |
| 档位集合 | 三档 light/standard/heavy、默认 standard、拿不准升一档（Q2） |
| 池成员判定 | 全部核对点统一放宽：ROUTE-ACK 与 STALE 按「实际/快照路由 ∈ 池（各档主路由 ∪ fallback）」通过；非池键精确一致；派发必显式红线保留（Q5b） |
| 初始池值 | heavy=zai-coding-cn/glm-5.4（fb deepseek-official/deepseek-flash）、standard=opencode-go/deepseek-v4.1-flash（fb zai-coding-cn/glm-5.3-flash）、light=zai-coding-cn/glm-5.3-flash（fb opencode-go/deepseek-v4.1-flash）——全部已在白名单（Q3；值以 YAML 为唯一来源，文档不例举） |
| `--model` 语义 | `--model apply=<p/m>` 整池扁平回单路由形态（Q5） |
| 登记簿 | v4→v4.1 行加 `tier=` 字段（Q6） |
| 判据形态 | 正向配方判据表落 `refs/routing.md` 唯一权威源（Q7） |
| 与在途变更关系 | 独立落档、内容锚不锁行号、执行顺序接续时定（Q4） |
| **A8 落档分歧点** | 执行 T10 前，`dsh/spec-workflow.yaml` 既有未提交 lineB hunk **先单独提交**（提交隔离）；T10 验证加「暂存区无 lineB 改动」断言 |

### 关键实现决策（摘 code-design ④，含质疑修正）

D1 池 schema（固定档名/子集/互斥/仅 apply）、D2 判档主体与工具角色（缺 `--tier` exit 2 堵漏判）、D4 快照池键静态固定白名单（未知 `apply_*` 记 problems）、D7 登记簿 `tier=` 仅池形态必填（旧行 legacy 放行）、D8 history 逐键 + 形态切换摘要、D13 池缺档按候选序列取档（质量优先）、D14 临时扁平映射 + `--mapping` 保扁平回归、D15 tier 错误退出码分档（用法错 exit 2 / 键缺失 exit 1）——完整决策与被否方案见落档 `code-design.md` ④（D1–D15，每项带反例）。

**质疑修正级落点（阶段 1.72，8 条全部并入）**：A1 池自证契约补 `inherit` 分支（footer/判据/注入段 + 测试 + GREEN 场景）；A2 混合形态快照读侧记 problems exit 2（③3.5/③3.9 补行 + 用例）；A3 快照 meta 增**覆盖键列表**，dispatch 仅 `source=--model ∧ 覆盖键∋apply` 才跳过 STALE（堵「仅 vision 覆盖的旧扁平快照」绕过判档）；A4 route-check `--model apply=` 单条输出**仅限池映射**、扁平映射输出逐字不变；A5 判据表主观谓词换可观察代理 + 「拿不准」=判档输入缺失或 heavy/light 谓词同时命中；A6 判档行为测试边界任务各 ≥5 次采样（GREEN 门=边界 ≥4/5 + 典型 3/3）；A7 RED 基线补三项行为对照（注入段自证/dispatch 无 tier/登记无 tier）；A8 如上表。

### 执行环境（衔接期决策，2026-12-22）

- 执行环境：直用主工作区。用户拍板「先把改动都提交了，然后直用主工作区」——主工作区两处无关脏改动已先行单独提交（lineB hunk → `82e6d19`、cordis.patch name 覆盖 → `58a9d42`，A8 前置提前满足）；无 worktree、无分支、无端口/库/本地配置错开（零依赖 Node 工具，装配无需 pnpm install）；模式 auto、引擎 subagent、派发路由取 `/tmp/spec-flow/spec-apply-model-pool-routing/routing.md` 快照。

### 质疑与演示结论

阶段 1.72（L2，challenge 路由，ROUTE-ACK 一致）：触达 26/26 + 接口 9 节 + 决策 15 条；15 攻击点（翻案 0 / 修正 8 / 记录 7）——**部分修正**，架构幸存，修正级已全部并入上文与 tasks；记录级（A9–A15）作遗留风险见下节。阶段 1.75：未触发（C1 不成立，命中排除表「纯后端 / CLI / 配置 / 脚本」行）。详见落档 `code-design.md` 附录。

## 触达面清单（承 code-design ①）

26 条目全落 dotfiles 根仓（任务行以 F 编号引用，内容锚不锁行号）：

- **工具 lib**：F1 `lib/mapping.mjs`（pool 解析 + TIERS/DEFAULT_TIER/isPoolRoute/configuredTiers/poolMemberSet）、F2 `lib/snapshot.mjs`（池键派生/写读/history/混合拒绝 + 覆盖键 meta）、F3 `lib/routes.mjs`（池候选项 + canonical 池键）
- **工具 bin**：F4 `bin/dispatch.mjs`（`--tier` + 池成员 STALE 矩阵）、F5 `bin/preflight-apply.mjs`、F6 `bin/recover.mjs`（池派生 + `apply=pool(...)` 摘要）、F7 `bin/route-check.mjs`（池全量核对 + `--image-key apply.<档>`）
- **配置与文档**：F8 `dsh/spec-workflow.yaml`（apply 池化 + 头注释）、F9 `dsh/README.md`、F10 `tools/spec-check/README.md`
- **测试**：F11–F18（mapping/snapshot/routes/cli.dispatch/cli.route-check/cli.preflight-apply/cli.recover/integration，含修既有 zcode-plan 断言漂移）
- **skill 文档**：F19 `spec-apply/refs/routing.md`（判据表唯一权威源）、F20 `SKILL.md`、F21 `refs/coordination.md`（v4.1 + 注入段）、F22 `refs/execution.md`（≤8192 净压缩）、F23 `refs/failure-modes.md`、F24 `spec-workflow/SKILL.md`（一句注记）
- **delta**：F25 `specs/spec-apply/spec.md`（MODIFIED 5）、F26 `specs/spec-self-check/spec.md`（MODIFIED 4）

不做（非触达）：profile 白名单、`lib/registry.mjs`（通用 key=value 已容 tier）、spec-plan/spec-done 文档、`dsh/commands/*.md`、`lib/artifacts.mjs`、主规格（归档时同步）。

## 逐任务组要点（承 code-design ⑤，与 tasks.md 对齐）

G1 映射解析核心（T1）→ G2 快照/路由库（T2–T3）→ G3 单测（T4–T5）→ G4 CLI 池化（T6–T9）→ G5 YAML 池化+真实 YAML 测试原子适配+两 README（T10–T12）→ G6 判档行为 RED 基线（T13）→ G7 skill 六文档（T14–T19）→ G8 delta 规格 + GREEN 行为验证（T20–T22）→ G9 全量收口门禁（T23）。组间串行、组内不写同一文件、单组 ≤6 任务（parallelism=8 内）。逐任务实现要点与验证命令见落档 `code-design.md` ⑤（含质疑修正后的 A5/A6/A7 采样与 RED 扩充）。

## Risks / Trade-offs

- **[A9] 池成员 STALE 使改 YAML 池值对在途快照静默无效** → 用户已决池成员判定；可选缓解：dispatch 对「≠ 本档映射值但 ∈ 池」输出非阻断 `note=tier-drift`（不强制）
- **[A10] 池内降档只在登记簿留痕** → 建议批次呈证/「下一批」行汇总本批 `POOL-MEMBER` 计数（执行侧落点，非本变更强制）
- **[A11] standard 回退落「低（验证）」档模型 / 池缺 standard 时默认档升旗舰** → 值可改 YAML；知悉留痕
- **[A12] 措辞统一逐任务/每档** → 已在 delta 与 skill 文档统一为逐任务判档
- **[A13] 池缺档 `!KEY` 落 mismatch、处置指引需按取档规则而非三档回退** → failure-modes 行已补；登记 `judged=<档>` 留痕
- **[A14] delta 生成时机** → 统一为「落档期生成（本变更即此）、执行期只核对合入」
- **[A15] preflight/recover 无 `--mapping`、扁平派生仅单测覆盖** → 记录级接受（snapshot.test 覆盖派生）
- **与在途变更 `spec-apply-auto-concurrency` 触达面重叠**（spec-apply 四文档、preflight/recover、三个测试、两 README；delta 撞「登记簿 v4」一条）→ 独立落档，后执行者动重叠文件前先读当前内容按设计意图合入（保留对方语义）、长度红线以当时基线重计；执行顺序用户接续时定
- **长度红线**：coordination 6332/6400（净空 68，需等量压缩）、execution 8262 已越界（需净压缩）→ T16/T17 硬断言把关
- **判档跨会话一致性** → 正向判据表 + RED/GREEN 行为验证（边界任务 ≥5 次采样）+ 呈证档位分布

## Open Questions

无——阶段 1.5 两轮 8 问、落档分歧点 1 问（A8）全部已决；质疑 0 翻案级。
