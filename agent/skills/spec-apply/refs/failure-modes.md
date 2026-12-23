> 本文件为 spec-apply SKILL.md 第七节的外移正文；回入口引用写「SKILL.md 第七节」。

## 边界与失败（执行侧处置表）

| 情形 | 处置 |
| --- | --- |
| `spec-apply` skill 或 `/spec-apply` 命令不可见 | 核对容器 symlink `~/.dsh/commands/spec-apply.md` 指向 `dsh/commands/` 源本，缺失则 `mkdir -p ~/.dsh/commands && ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/spec-apply.md ~/.dsh/commands/spec-apply.md`；再 `/commands-reload`；仍不可见兜底重启 dsh（宿主操作） |
| writer skill 加载失败 | 按失败处置顺序（登记核对 → `/commands-reload` → 重启兜底）修复，仍失败报告问用户，不静默降级 |
| 用户中断 | 立即停在安全检查点；未提交改动保持原状并汇报位置，不擅自 stash / revert / 补提交 |
| 审核被拒 | 按意见修正后**重审**：不勾选、不提交；修正范围超出本变更 → 回用户确认 scope |
| lead 授权扩写（子代理上浮范围缺口、lead 判属派发预判缺口） | 授权同时 MUST 回写 tasks.md 该任务行 `范围：`（追加扩写路径、R<n> 条目留痕）并同步该任务登记行 `scope`；不回写 → 后续波次窗口仍按旧 scope 重算，扩入文件与下窗任务真实写范围重叠时机械判据失明（双写风险） |
| 任务失败（真实失败：重试一次仍失败） | 暂停当前波并报告（任务号、错误、进度、建议）；不中断整个流程、不擅动其他波次任务 |
| 依赖未就绪延后（回执报 `DEPENDENCY-NOT-READY`） | 子代理回执报缺他人产出 → 该次派发行置 `void`+`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`（其余字段保持），任务保持未勾选、**不耗重试名额**；下一波重算就绪窗口自动再入窗（新行 `@r<n+1>`、name 追 `-r<n+1>`）；**转真实失败判据（DQ3=d）**= 上一波报缺的产出所属任务已勾选、本波仍报缺 → 转真实失败纪律（fresh 重试一次 → 仍失败暂停当前波并报告）；依赖传播期等待不计失败 |
| 波次收口验证失败（验证句/核对不过） | 不勾选该任务，按真实失败纪律：fresh 重试一次（附失败输出）→ 仍失败暂停当前波并报告；修复后重收口（重跑验证句 + diff，通过才勾选、登记行置 `done`） |
| 勾选态与证据矛盾 | 以证据为准：先对现存 diff 跑该任务验证句（未提交属预期），通过保持勾选不重派；不通过才回退并报告 |
| 显式路由不在白名单（`is not allowed for this Session`） | 按**档**回退（池形态）：该档 `apply_<档>_fallback` 重派一次（登记 `source=fallback`+history）→ 仍失败该档 inherit（记原因）→ 仍失败暂停，不反复重试，其他档不受影响；白名单是 DSH 会话级授权而非本工作流自设（见 dsh/README.md；routing.md） |
| 需读图而路由不支持（`does not declare image input`） | 改用 `vision` 路由重新派发；能力事实，不重试原路由 |
| 旧会话报 `child model selection is disabled` | 配置只对新会话生效：新建会话重试；不判定工具损坏 |
| 压缩后派发漏路由 / 子代理报 `ROUTE-MISMATCH`（池外模型） | 停派；重读 routing.md 并跑 `dispatch --change <change> --key apply --tier <档>` 取参后显式重派（池形态 mismatch 修复命令必带 `--tier`）；已停手任务重派，不重跑已合格任务（routing.md）；**同窗 ≥2 任务池外漂移**（疑渠道并发满回退）→ 先暂停本波剩余派发，核对渠道/映射、必要时改道该档 `fallback` 路由后再统一重派，不逐个撞同一回退 |
| 回执自证模型 ∈ 池但非本档 | 留痕不重派：登记行 `reason=POOL-MEMBER actual=<模型>`，验收照常按验证句核对；不因档位不符重派 |
| `dispatch` 报 `!ARGS` exit 2 | 池快照派发 `--tier` 必填：缺 / 值域错 / 非 apply 键 / 扁平快照传 tier / 直接 `--key apply_<档>` 均拒；按 ArgsError 提示原样重发命令，不猜档、不手改参数位；混合形态或未知 `apply_*` 键报 `!SNAPSHOT` exit 2 → 读侧看 problems，写侧重出快照 |
| 派发工具调用缺 `provider`/`model`（静默继承主会话） | 本轮派发立即作废（**不认任何 ACK**，子代理可能回抄了提示里的期望模型）；从 `dispatch` 输出重取 `args=` 重派，登记行记 `ROUTE-DRIFT actual=<继承到的模型>` 并在呈证报告披露 |
| 自检脚本缺失 / exit 2 / `VERDICT unchecked`（含 `parse=partial`） | 执行 SKILL.md 第二节对应人工检查项（四件套、就绪窗口 `WINDOW`/`TASK`、材料、执行环境、快照、登记簿、writer），并在留痕注明「**脚本未校验**」；`parse=partial` 必须回读 `tasks.md` 再派发，**不据此派发**、不阻断在途变更。脚本路径见 `tools/spec-check/README.md` |
| `preflight-apply` 报 `mismatch`/`!ROUTE`，或 `dispatch` 报 `!STALE mapping=pool` | 路由不在白名单：按档回退，或先改映射/白名单再 `--write-snapshot` 重写并用 `dispatch --change <change> --key apply --tier <档>` 校验；`!STALE mapping=pool`（池快照路由 ∉ 池成员集 / 旧扁平快照×池映射，仅其他键 `--model` 覆盖不豁免）/ `!STALE mapping=single-route`（池快照×扁平映射）→ 重跑 `preflight-apply --write-snapshot` 重建；**不以错/过期快照派发** |
| 池快照缺该档路由（读侧 `!KEY`） | 按取档规则重判档派发并留痕 `judged=<实际档>`：light 缺取 [standard,heavy]、standard 缺取 [heavy,light]、heavy 缺取 [standard,light]；非三档顺序回退 |
| `registry=legacy`（v3 登记簿） | 按 v3 人工读取登记簿，**不推断 active/stalled**；不阻断在途变更；新条目按 v4 格式（带 `route`）追加 |
| 登记簿 v4.1 池形态派发行缺 `tier=` | 池形态派发行 `tier=` 必填（旧行 legacy 放行不追溯）；缺失补记后继续，不整表作废 |
| legacy tasks 回退（旧变更 tasks.md 无 `范围：`） | 全 tasks.md 无 `范围：` → 脚本输出原 `GROUP`/`TASK`（legacy 模式），按组序执行，不阻断在途、不报错；混合（部分有 `范围：`）→ 无 scope 任务 `!SCOPE` 人工兜底（补范围或人工调度） |
| `!SCOPE`（含 `!SCOPE invalid`） | 任务行缺 `范围：` 且登记簿无该任务 scope → `!SCOPE missing <ids>`：该任务不入自动窗口，人工补范围或人工调度（不猜）；`范围：` 取值非法（brace/glob/绝对路径/`..`）→ `!SCOPE invalid`：同处置（不入窗、人工修正）；由 preflight-apply/recover 的 `report.problem('SCOPE', …)` 输出，不静默跳过 |
| `routing.md` 缺失或与阶段不符 | 按映射文件 + 登记簿笔记覆盖重建并写回，**重建前不派发**；旧路径子代理走 `ROUTE-LEGACY` 不阻断（routing.md） |
| `ROUTE-MISSING` / 回执无自证行 | `key=apply_<档>`（池快照缺该档键）→ 停手，补快照或改派他档后重派；无自证行 → 记 `ACK-MISSING`，后续要求自证；不因此重跑已合格任务 |
| 系统提示无模型声明 | 跳过自证，回执注明；照常按验证句核对 |
| 假失配（同一模型不同显示名） | lead 判定同一模型后放行，登记行 `reason=ACK-ADJUDICATED`；判不准则按失配处置 |
| 快照值与映射文件不一致（非覆盖/回退） | 以映射文件为准 `--write-snapshot` 重建快照并在呈证报告；不按错快照继续派发 |
| team 成员创建失败 / Team 模式未开启 | Team 模式未开启 → 提示用户在根会话菜单开启后重试，否则回退 subagent 并留痕；成员创建失败同样回退并留痕；**无成员上限概念**（受 `maxActiveSubagents` 与映射 `parallelism` 约束）；控制手段 = 软废止令（登记簿该条目改 `state=void` + `reason`，仅检查点生效）+ `send_message` 下行通知，本配置无硬中断 |
| `send_message` 到 subagent/成员（下行）与子代理直报主会话（上行） | 按方向分别处置：**下行**（lead→subagent/成员）**可达**——`send_message(agent="<name>")`：运行中目标在下一步骤边界收 steer、闲置目标起一轮新轮次、冷目标恢复；**上行**（subagent→lead）用 `send_message(agent="lead")` 直报根会话，单发不候复，事件限**两类（决/异）**；派发事实以 `/tmp/spec-flow/<change>/progress.md` 登记簿为准，不因此重复派发 |
| 上下文压缩丢失派发记录/回执 | 按 spec-workflow 恢复协议 + 登记簿：以登记簿条目状态 + 写范围落盘事实判定——`state=active` 且写范围内预期文件已出现=在途（等回执，不重派、不轮询）；零落盘且无上行无回执=stalled（先对现存 diff 跑验证句：过则补勾 `done`，未过才重派 `@r2`，原行留存，恢复后不新建重复行）。`job_list` 不得作为在途判据（不含 subagent，真实运行中实测为空），防误判「已丢」造成双写 |
| 恢复/压缩后发现登记簿行 `state=active` 且 `src=receipt` | = 回执已收、待波次收口验证（不在途等回执）：**先 `grep` 该条目核对回执回填状态再判**；直接进收口验证（对现存 diff 跑验证句：过则勾选并置 `done`，不过按真实失败处置），不重派、不轮询；`src=dispatch` 且写范围已落盘才是在途等回执 |
| 验证需真实密钥而凭据缺失 | 明确报错失败，不静默跳过、不伪造结果；密钥只经参数/环境变量传入 |
| 需要宿主操作（装依赖、重启兜底） | 给确切命令交用户执行，不代劳 |
| 执行环境块缺失或 worktree 异常 | 按 spec-workflow 恢复协议与其 refs/worktree.md「恢复核对」处置；脏 → 呈证问处置，不擅自清理 |
| 检查点读到自己的条目 `state=void`/`stalled` | 停手：不再改动、不 `git` 操作（`git status --porcelain` 只读核对）；回执首行写 `VOIDED`（停滞写 `STALLED`）并列已改文件，产出交主会话裁决 |
| 上行发送失败（`send_message` 报错 / 父名不可解析 `AGENT_NAME_NOT_FOUND`） | 不重试、不阻塞：事件改写进回执并注明降级原因，主会话据回执代问或重派 |

> 注：红线级条目（审核确认前不提交、不提交未过验证内容、auto 硬停四条件、真实密钥只经参数、分仓提交、不静默假设待决项）留在 SKILL.md 第七节。
