# Proposal

## Why

spec-apply 在 subagent 引擎 + `auto` 模式下仍严格按 tasks.md 组序串行派发（组间串行）：写范围互不冲突的任务只因分组不同就被排队，并发吞吐被组边界浪费；而组序本身只是规划期的审核批次约定，不承载真实的写冲突信息。用户要求 auto 模式下无冲突即尽量并发、不必在意依赖顺序。

## What Changes

- **就绪窗口调度 + 波次制**（subagent 引擎、`auto` 模式）：主会话按组序扫描未完成任务，写范围（scope）与窗口内已选任务、登记簿在途条目均无重叠才入窗，冲突任务自动延后；窗口满 `parallelism` 或扫完即先登记全窗口再并发派发；每波全部回执后收口——干净窗口逐任务跑验证句 + diff，通过才勾选——再派下一波（不滚动补派）。`step-task`/`step-group` 保持组序原语义。
- **两段核对**：回执到达即轻核对（diff stat + ROUTE-ACK + 回执验证输出摘要）；波次收口 = 干净窗口验证，通过才勾选 `tasks.md`（「核对通过才勾选」红线保留、时序后移）。
- **依赖类失败延后重排**：依赖未就绪不消耗重试名额（登记簿 `DEPENDENCY-NOT-READY` 延后行）；上一波报缺的产出所属任务已勾选、本波仍报缺才转「重试一次→暂停报告」纪律。
- **tasks.md 新增机器可读写范围字段**：`范围：<仓内相对路径,逗号分隔>`（与触达面 T 编号引用并存；零写仓写 `范围：无`；禁 brace/glob/绝对路径/`..`）；旧变更无字段走 legacy 组序兼容。
- **波次脚本进 spec-check**：`lib/artifacts.mjs` 新增 `parseScopeField`/`scopesOverlap`/`computeWindow`/`windowLines`；`preflight-apply`/`recover` 输出 `WINDOW`/`TASK`/`DEFER` 行与三态 `NEXT`；脚本读登记簿路径修正为 `/tmp/spec-flow/<change>/`（修复既有注释与实现相悖的死路径）。
- **team 引擎同步跨组**：按波次就绪窗口跨组发布（与 subagent 派发同构），`blocked_by`/`write_scopes` 与登记簿 scope 同源。
- **口径统一与长度治理**：spec-plan（组=审核/提交批次 + `范围：` 字段契约）、spec-workflow（恢复协议「从就绪窗口继续」）同步；execution.md（8262 cp）与 spec-plan SKILL.md（渲染 8240）借重写压缩回 ≤8192。

## Capabilities

### New Capabilities

（无——「就绪窗口与波次调度」为 spec-apply capability 的 ADDED requirement，落在其 delta 内）

### Modified Capabilities

- `spec-apply`：subagent 执行引擎（组间串行→就绪窗口）、执行入口（最小组继续→就绪窗口）、执行模式与提交节奏（波次语义）、干净窗口验收（波次收口时序）、执行期留痕（组收尾挂点）、team 执行引擎（跨组发布）、登记簿与自检 requirement 窗口化 + ADDED「就绪窗口与波次调度」
- `spec-workflow`：编排自检与恢复摘要脚本（recover 输出就绪窗口/在途波）
- `spec-self-check`：恢复摘要与当前组提取（窗口提取、legacy 回退、`!SCOPE`）
- `spec-plan`：落档工件与执行批次契约（组=审核/提交批次不限定执行顺序、`范围：` 字段、step 组序场景）

## Impact

- 触达面 21 条目（dotfiles 根仓单仓）：`agent/skills/spec-apply/` 四文档、`agent/skills/spec-workflow/` 两文档、`agent/skills/spec-plan/` 两文档、`tools/spec-check/` 脚本三件 + 测试四件 + README、`dsh/README.md`、四个 delta spec（新建）。
- 既有超长文件（execution.md、spec-plan SKILL.md）顺带压缩回单次加载阈值；coordination.md 守 3800–6400 cp 等量压缩。
- 不改 `dsh/spec-workflow.yaml`（engine/parallelism 键语义不变）、不动路由快照 schema、不动主规格（归档同步）。
- 旧变更兼容：tasks.md 无 `范围：` → legacy 组序回退，不阻断在途。
