# Proposal

## Why

spec-apply 执行半程的派发路由是**单一固定模型**（`dsh/spec-workflow.yaml` 的 `models.apply` 一条路由）：文案微调与跨模块重构共用同一模型，成本与质量无法按任务复杂度匹配。用户要求：执行子代理从**指定的模型池**中，按每个任务的复杂度自行挑选合适的模型。

## What Changes

- **执行键池化**：`models.apply` 支持 `pool.{light,standard,heavy}` 三档模型池（档名固定、允许非空子集、每档带独立 `fallback`；与旧扁平形态互斥、pool 仅允许 apply 键，规划键 lineA/lineB/panel/design/challenge 与 verify 不池化）。
- **逐任务判档派发**：主会话派发前按**正向判据表**（落 `agent/skills/spec-apply/refs/routing.md` 唯一权威源）逐任务判档（默认 standard、拿不准升一档）；`dispatch --key apply --tier <档>` 取参——池快照下 `--tier` 必填（缺/错 exit 2），非池快照传 `--tier` 报错（防假分档）。
- **池成员判定**（用户核心决定）：池形态下一切「实际路由 vs 期望路由」核对点统一放宽为**成员判定**——子代理 ROUTE-ACK 自证按「实际模型 ∈ 池（各档主路由 ∪ 各档 fallback）」通过（非本档仅留痕 `POOL-MEMBER` 不重派），dispatch 快照-映射 STALE 比对按「快照路由 ∈ 池」通过（覆盖逐档回退后状态）；非池键（vision/verify/扁平 apply）保持精确一致；派发参数必显式红线与主会话参数核对保留。
- **快照池键**：`/tmp/spec-flow/<change>/routing.md` 池形态写 `apply_<档>`/`apply_<档>_fallback`；逐档回退改该档行 + history；`--model apply=<p/m>` 整池扁平回单路由形态（全部任务同模型）。
- **登记簿 v4→v4.1**：行新增 `tier=` 字段（池形态派发必填；旧行缺不阻断）。
- **兼容**：扁平形态行为逐字不变；池映射+旧快照 → STALE 提示重建；白名单核对覆盖全池（初始池值全部已在 `allowedModels` 内）。
- 修既有测试漂移：`cli.route-check.test.mjs` 断言已不存在的 `provider=zcode-plan`（基线 78/79，随本变更换池断言修正）。

## Capabilities

### New Capabilities

（无——池化是既有能力的 requirement 级变化，落在两个既有 capability 的 delta 内）

### Modified Capabilities

- `spec-apply`：执行侧模型路由（apply 键池形态 + 判档契约）、执行期路由快照（池键派生/写读/history）、执行派发的显式路由与子代理自证（池成员 ACK + inherit 分支 + 混合形态拦截）、登记簿 v4 路由审计与漂移处置（tier= 字段 + POOL-MEMBER 留痕）、执行路由资料的按需加载（dispatch --tier 取参节奏）
- `spec-self-check`：分步自检入口（dispatch `--tier` 参数契约与错误码）、混合路由授权（池全量核对 + `--model` 扁平 + `--image-key apply.<档>`）、恢复摘要与当前组提取（池快照摘要 `apply=pool(...)`）、快照生成与只读边界（池键派生/形态互斥/扁平语义）

## Impact

- **触达 26 条目全落 dotfiles 根仓**：`tools/spec-check/`（lib×3 + bin×5 + test×7 + README）、`dsh/spec-workflow.yaml` + `dsh/README.md`、`agent/skills/spec-apply/`（SKILL + routing/coordination/execution/failure-modes）、`agent/skills/spec-workflow/SKILL.md`、两个 delta spec。任务以内容锚不锁行号。
- **与在途变更 `spec-apply-auto-concurrency` 重叠**（已落档未执行）：重叠文件 = spec-apply 四文档、spec-workflow SKILL、preflight-apply/recover 及三个测试、两 README；delta 撞「登记簿 v4 路由审计与漂移处置」一条。两变更独立，执行顺序接续时用户定；后执行者动重叠文件前先读当前内容按设计意图合入（保留对方语义），长度红线以当时基线重计。
- **工作区既有脏 hunk**（已决）：执行 T10 前，`dsh/spec-workflow.yaml` 的 lineB 未提交 hunk 先单独提交（提交隔离；`dsh/profiles/web/cordis.patch.yml` 脏改动不在触达面、保持原样）。
- 不动：profile 白名单与授权机制、spec-plan/spec-done 路由键、主会话模型切换、DSH 平台能力。
