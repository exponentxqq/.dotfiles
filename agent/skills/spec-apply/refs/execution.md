本文件展开 spec-apply SKILL.md 第二节③（引擎与模式）、第三节（批次循环骨架）、第四节（待决中转）；回入口写「SKILL.md 第三节」。

**subagent 引擎（默认）**：

- **具名派发（fresh）**：每任务一个 fresh 子代理——`subagent(name="apply-<组>-<任务>", prompt=…, provider=<快照 provider>, model=<快照 model>)`，`name` 派发前即可推导（规约见 [coordination.md](coordination.md) §2）。**路由字段必传**：逐任务判档（见 [routing.md](routing.md)），跑 `dispatch --change <change> --key apply --tier <档>`，`args=` 原样传入；仅快照值 `inherit` 时省略并记 `route=inherit`。调用**立即返回名**，回执 `started subagent <name>` 与 `name` 一致才算已派发；不用 fork（继承上下文、不支持模型选择）；只走 `name`/`description`/`prompt`（可选 `cwd`）与路由字段，无后台参数。
- **完成通知自动递送**：子代理结束即自动通知（含最终回答，除非其结束前刚发过消息）——据此推进，**不轮询** `list_agents`（running/inactive 无完成语义，替代不了登记簿）。
- 提示自包含（缺一不可）：**项目根绝对路径**（隔离执行=worktree，见 spec-workflow refs/worktree.md）、**任务原文（含编号）**、**design.md 所属组实现要点逐字引用**（不得转述）、验收标准=**验证句原文**、写范围（可改文件/目录，含触达面）、**路由键与快照路径**（`apply/<档>` 或读图 `vision`；快照 `/tmp/spec-flow/<change>/routing.md`）、禁止事项（不 `git add`/`git commit`、不改 `tasks.md` 勾选、不改写范围外文件、不跑破坏/不可逆命令）、**栈对应 writer skill 加载指令**——按落档 `design.md` 栈识别点名 skill（豁免注明依据；**无从取得则重识别并更新落档**；加载失败按待决问题上浮）。**受控嵌套**：`maxDepth: 2` 下只许派**只读孙代理**（检索/分析/复核；禁可写），其提示自包含、写明「**只读：不写文件、不 git**」并转述硬约束，产出由派发者核对。
- **就绪窗口与波次（auto）**：每波读脚本窗口（`WINDOW`/`TASK`/`DEFER`，legacy `GROUP`）：scope 唯一来源 = tasks.md 任务行 `范围：`（登记簿 `scope` 仅复核/legacy 回退），重叠判据转指 [coordination.md](coordination.md) §2；窗口 ≤ 映射 `parallelism` 与 `maxActiveSubagents`（默认 8）较小者。**先登记全窗口再并发派发**（行含 `agent`/`route`/`tier`）；**逐任务判档**并各以 `dispatch --key apply --tier <档>` 取参（池形态每任务可异档）。回执即轻核对（ROUTE-ACK+diff stat+验证输出摘要），通过后行保持 `active`+`src=receipt`（待波次收口）；**波次收口**在干净窗口逐任务跑验证句+diff，通过才勾选 `tasks.md` 并置 `done`。依赖未就绪按 `DEPENDENCY-NOT-READY` 延后（不耗重试名额、下一波自动再入窗）；全无 `范围：` 旧变更走 **legacy 组序回退**；缺/非法 `范围：` 报 `!SCOPE` 不入窗、不猜；**step 模式保持组序**。
- **派发台账（防压缩丢失，v4）**：登记簿 `/tmp/spec-flow/<change>/progress.md` 为**单源**（台账+租约+废止令；写者仅主会话，子代理**只读**）：条目含 `scope`/`agent`/`state`/`src`/`route`/`tier`/`reason` 等，状态机 `active→done|void|stalled`，**先登记全窗口再并发派发**，一律 `Edit` 定点改、**禁 `Write` 覆盖**。`route` 为实际路由（源=`routing.md`，非本行）；`inherit` 仅映射为空/回退②并记原因；`tier=light|standard|heavy` **池形态必填**、与 `route=` 并列（扁平/`--model apply=` 不要求，旧行缺按 legacy 放行）。`agent` 记 **name**（可寻址唯一身份；Session id 仍是执行身份）；`list_agents` running/inactive 无完成语义，**不能替代落盘台账**。schema/派发序见 [coordination.md](coordination.md) §2/§3。
- **协调注入（仅 subagent 引擎）**：每个 fresh 子代理提示粘该文件 §4 注入段**全文**（连 `coord-inject` 标记）——检查点/上行/冲突裁决均在段内，不摘要不转述。
- 回执格式：**首行自证标记之一**（`ROUTE-ACK model=<实际模型>`：池形态=实际模型 ∈ 快照池成员集——lead 不得预填，非本档加 `POOL-MEMBER actual=<模型>` 留痕不重派，`inherit` 也 ACK；扁平=与本键一致 / `ROUTE-MISMATCH expected=<路由> actual=<模型>` / `ROUTE-LEGACY` / `ROUTE-MISSING key=<键>`），正文含改动文件清单、验证输出摘要、偏差与未完成项、**待决问题（TOP 待决项）**。提示首行写 `路由键：apply/<档>` + 快照路径。**检查点命中废止/停滞时回执首行 `VOIDED`/`STALLED`**。
- **待决中转**：待决决策不得自行假设，在产物与回执中上浮 → 主会话**立即代问用户**（≤5 问/轮）→ **同实例续话优先**：`send_message(agent="<name>")` 把「上轮回执摘要 + 用户答复」回给同一实例续轮（闲置起轮、运行中步骤边界收 steer，上下文保留）。此为 subagent 与用户交互的事实机制（子代理不能提问，`DELEGATED_CALLER`）。
- **冷兜底重派**：仅目标不可恢复（实例丢失/路由失败）才新派——新名追 `-r2`，提示并入上轮回执摘要 + 用户答复；**任务失败重试同样派 fresh**（同一提示+上次失败输出摘要），不复用实例。
- **上行直报**：紧急项可 `send_message(agent="lead")`（根名寻址，单发不候复，决/异两类，格式见 [coordination.md](coordination.md) §5）；发送失败降级为回执上浮，不重试、不阻塞。
- 核对不通过：auto → 派修复子代理（附失败输出）再核对；step → 呈现问题与证据等用户裁决（见 [failure-modes.md](failure-modes.md)「审核被拒」）。

**team 引擎（可选，Team 模式）**：

- **前置检查（缺一不可）**：①`--engine team` 或映射 `engine` 显式启用；②**根会话菜单已开启 Team 模式**（模型不能自开）——自检=会话可见 `team_task_*` 任务板工具（**脚本不覆盖，主会话核对**）。任一不满足 → **不启用 team**，回退 subagent 并留痕（未开启/不可用+退因+实际引擎）；升级判据见 [coordination.md](coordination.md) §9（只提示不自动切；并发量不构成理由）。
- 主会话作为 Lead：`team_task_create(subject, description, blocked_by[], write_scopes[])` 把**本波就绪窗口（跨组）**发布到**共享任务板**（挂树根 Session）——卡片含任务原文、**验证句原文**、写范围、产出要求、**路由键 `apply/<档>`（判档）与快照路径 + 自证句**、**栈对应 writer skill 加载指令**（按 design.md 点名）。不「一次发布全部」（A2）。
- 窗口内无 scope 重叠，`blocked_by` 通常为空，仅显式依赖/预发布后续冲突链填跨组 scope 重叠前置；`write_scopes`/`blocked_by` 与登记簿 `scope` 同源。
- **具名 implementer**：同名 `subagent(name="apply-<组>-<任务>", …, provider=…, model=…)` 派发（立即返回名）；成员数=任务数、不另建；成员按卡片路由键读快照自证，失配停手上行。
- **CAS 认领**：implementer 先 `team_task_get` 取最新 `revision`，再 `team_task_update(task_id, action="claim", expected_revision=<rev>)` 认领——**CAS 失败重读 revision 重试，不硬写**；owner=其 name。
- **审核反馈回同一 implementer**：`send_message` 把修改要求发给其负责的 implementer，在同一上下文内修复（反馈不重派新成员）。
- **待决中转**（第四节协议）：implementer 上浮的待决项由 Lead **立即代问用户**，再 `send_message` 回送**同一 implementer**（上下文保留、可多轮往返）——与审核反馈同一通道（成员不能直接提问）。
- **无成员上限假设**：任务数不封顶 implementer 数；在线并发受 `maxActiveSubagents`（默认 8，两引擎同池）与映射 `parallelism` 约束。
- **卡死/失败处置**：本配置无硬中断（`interrupt_agent` 未挂载，见 [coordination.md](coordination.md) §1）——不「中断后重建」；先 `send_message` 续话 → 冷兜底重派（新名 `-r2`）→ 仍不可用**降级 subagent** 并留痕。
- **路由适用**：`apply` 键（池形态 `apply/<档>`）**两引擎均应用**——implementer 即具名 fresh 子代理，路由字段随 preset；会话未生效报 `child model selection is disabled…` 系会话事实非工具损坏，**报错不硬闯**，按 [routing.md](routing.md) 逐档回退。
- 该引擎**不注入协调段**：team 以共享任务板 + `send_message` 为控制面，登记簿仅记批次条目与终态供恢复核对。

**引擎可波次间切换**：波次开始前可按用户指示切换（含 team↔subagent），自该波起生效；**切换与原因写入留痕**（见下）。

## 附：三模式与提交纪律、硬停条件（对应 SKILL.md 第二节③、第三节）

**三种执行模式与提交节奏（审核点与提交点分离——完成后均不自动提交）**：

| 模式 | 停留点 | 提交时机 | 提交信息示例 |
| --- | --- | --- | --- |
| `auto` | 波次内部不停（波间不打断）；**全部完成后停留呈证** | **用户审核确认后**提交一次 | `feat(<scope>): 完成 <change> 实现` |
| `step-task` | **每个任务**核对后停留审核（保持组序） | **用户审核确认后**该批提交一次 | `feat(<scope>): 批次 N <组名>` |
| `step-group` | **每批次（组）**核对后停留审核（保持组序） | 同上 | 同上 |

- **停留时展示证据**：波次/批次号、任务号、改动文件、验证输出摘要、diff stat，然后**等用户确认**。**主会话核对通过≠审核通过**：核对通过才勾选 `tasks.md`，**提交一律在用户审核确认之后**（豁免审核须留痕）。
- **提交纪律**：只 `git add` 本批次涉及文件（含 `tasks.md` 勾选）；不提交密钥、构建产物、日志、临时文件；批次提交信息**含批次号**。**提交隔离断言**：add 前 `git status --porcelain` 与批次预期路径集比对，非本变更脏文件逐条归属并显式排除；**禁止按父目录整体 add**；提交前断言暂存区 ⊆ 批次路径集（归档同此）。
- **多仓分立提交**：代码、工件、生成物各归其仓——嵌套独立子仓与工作区外独立仓（用户明示参与后）同循：**N 仓各自完整提交、不跨仓混提**；隔离执行时代码仓检出即 worktree（`feature/<change>` 分支）——代码提交在 worktree 内、工件在根仓主工作区，布局见 spec-workflow refs/worktree.md。
- **外部仓外溢**：执行期需求波及工作区外独立仓=规划外 scope 变化 → 停下回用户（呈证点呈报或按硬停条件③）；用户明示后改动随该仓提交、R<n> 留痕注明外溢。
- **真实凭据纪律**：验证/冒烟所需真实密钥**只经命令行参数或环境变量传入进程**，绝不写入任何入库文件、工件、日志或提交信息；凭据缺失以明确报错失败，**不静默跳过、不伪造结果**。
- **中途恢复（`auto` 尤甚）**：勾选任务的改动**尚在工作区、未提交属预期**；**先读快照 `/tmp/spec-flow/<change>/routing.md` 重建路由**（缺失先重建，重建前不派发），再对现存 diff 跑该任务验证句——通过即**保持勾选、不重派**，未通过才回退勾选并报告；登记行 `active+src=receipt`=回执已收待波次收口。
- `auto` 的**硬停条件**（必须停下问用户，不得自行推进）：①不可逆（删除/覆盖/force push/迁移/发布）；②安全敏感（凭据/权限/生产配置）；③工作区外副作用（宿主文件/其他仓库/重启服务）；④计划彻底失效（与 design/spec 前提矛盾）。此外 auto 不在波次间询问「是否继续」。
- 任务失败：**真实失败**重试一次（同一提示+上次失败输出摘要），仍失败则**暂停当前波**并报告（任务号、错误、进度、建议），不中断其他波；**依赖未就绪**不耗重试名额：登记 `void`+`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`，下一波自动再入窗；转真实失败唯一判据（DQ3=d）：上一波报缺的产出所属任务已勾选、本波仍报缺（`count` 仅延后次数留痕）；收口验证失败不勾选、按真实失败纪律处置。

## 附：执行期留痕与工件维护（该组任务在波次收口全部验证通过并勾选后做）

- **派发参数核对（先于一切 ACK）**：回看本波调用 `provider`/`model` 与 dispatch `args=` 逐字一致，池形态并核 `tier=`——缺一/不符 → 本轮派发**作废**（不认任何 ACK，登记行记 `ROUTE-DRIFT actual=<继承到的模型>`），重取重派。
- **路由核对（v4）**：本波回执首行与登记行 `route`/`tier` 逐任务比对——池形态 ACK=实际模型 ∈ 快照池成员集，非本档记 `reason=POOL-MEMBER actual=<模型>` 留痕不重派；`ROUTE-MISMATCH`/`ROUTE-MISSING` → 任务未完成，按 [failure-modes.md](failure-modes.md) 重派；回执无自证行 → `ACK-MISSING`；**漂移但验证句与 diff 已独立核对通过** → `reason=ROUTE-DRIFT actual=<模型>` 留痕、不重跑、呈证。
- **勾选核对**：本组任务全部 `- [x]` 才进工件维护与呈证——发现未勾先补跑其验证句核对再勾；勾选与工件维护、提交同为组收尾必做。
- **`code-design.md` 组段终形态化**：每组核对完成后将该组对应组段更新为**终形态**——含实测事实、被否方案与理由、验收数据；后续组与恢复以工件为准。**维护目标是变更目录内落档副本（`openspec/changes/<change>/code-design.md`，落档复制入库），随批次提交；`/tmp` 原件不再维护**；缺失按 spec-workflow 恢复协议补复制/问用户，**不得以 /tmp 原件替代**。
- **运行规则编号留痕**：执行中新证实的项目级运行规则以 **R<n> 条目**追加到 `tasks.md` 附录或 `diff-matrix.md` 执行期章（变更目录落档副本，随批次提交）；条目须自包含（规则+依据+适用范围+**连锁面**：工件 / Scenario / 代码 / 测试清单）；推翻前裁定时前条标注「被 R<n'> 推翻」并重跑其连锁面。
- **证据目录**：过程证据（验证输出、探针、复核报告）落 `/tmp/<项目>-evidence/`——易失、不入库、不进提交，**结论摘要进留痕**；`git status` 不得出现证据文件。
- **压缩友好输出**：每波收尾「下一波」预告写 `下一波 <窗口任务>，路由 apply/<档> tier=<档>（/tmp/spec-flow/<change>/routing.md）`——compact 倾向保留「下一步」，不替代快照。

## 附：干净窗口验收（两步法，波次收口触发）

并发构建/测试会使验证任务被**静默跳过**（SKIPPED）而整体仍报成功——**不得仅凭构建成功字样判通过**。宣称**波次收口**验证通过前：

0. **退出码断言**：验证命令一律重定向到日志后 `echo exit=$?` 断言退出码——管道会吞 exit code（`… | tee` 屏显正常 ≠ 命令成功）。

1. **确认无并发**：无其他构建/测试进程并行（有则等待结束或改窗口重跑）。
2. **确认任务真实执行**：验证输出**无被跳过（SKIPPED）的验证任务**，任务计数为 **executed** 而非命中缓存或空转（SKIPPED 0）。

波次收口对窗口内任务逐个跑验证句+diff，两步都过才可勾选 `tasks.md`；不过则重跑验证。
