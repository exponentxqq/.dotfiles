本文件展开 spec-apply SKILL.md 第二节③（引擎与模式）、第三节（批次循环骨架：提交纪律/硬停/留痕/干净窗口）与第四节（待决中转）；回入口引用写「SKILL.md 第三节」。

**subagent 引擎（默认）**：

- **具名派发（fresh）**：每任务一个 fresh 子代理——`subagent(name="apply-<组>-<任务>", description=…, prompt=…, provider=<快照 provider>, model=<快照 model>)`，`name` 按 [coordination.md](coordination.md) §2 规约派发前即可推导。**路由字段必传**：每批先逐任务判档（判据见 [routing.md](routing.md)），跑 `dispatch --change <change> --key apply --tier <档>`，`args=` 原样传入；仅快照值为 `inherit` 时省略并记 `route=inherit`；取参规则见 [routing.md](routing.md)「路由快照」）。调用**立即返回名**，回执 `started subagent <name>` 与 `name` 一致才算已派发；不用 fork（继承上下文、不支持模型选择）；派发只走 `name`/`description`/`prompt`（可选 `cwd`）与路由字段，无后台参数。
- **完成通知自动递送**：子代理结束、父级在线即自动收到通知（含最终回答，除非其结束前刚发过消息）——据此推进，**不轮询** `list_agents`：running/inactive「不表示任务完成、成功或失败」，替代不了登记簿。
- 提示自包含（缺一不可）：**项目根绝对路径**（隔离执行时=worktree 路径，见 spec-workflow refs/worktree.md——唯一权威源）、**任务原文（含编号）**、**design.md 所属组实现要点逐字引用**（不得转述）、验收标准=**验证句原文**、写范围（允许改的文件/目录，含触达面所列文件）、**路由键与快照路径**（池形态 `路由键：apply/<档>`，档随判档；读图 `vision`；快照 `/tmp/spec-flow/<change>/routing.md`）、禁止事项（不 `git add`/`git commit`、不改 `tasks.md` 勾选、不改写范围外文件、不跑破坏/不可逆命令）、**栈对应 writer skill 加载指令**——从落档 `design.md` 决策记录读栈识别结论点名 skill 名（豁免注明依据；**记录无从取得则重识别一次**并更新落档；加载失败按待决问题上浮，不静默跳过）。**受控嵌套**：profile `maxDepth: 2` 使孙代理可达 → 只许派**只读孙代理**（检索/分析/复核），不得派可写子代理；其提示同样自包含、写明「**只读：不写文件、不 git**」并转述本任务硬约束，产出由派发者核对。
- 组内并发派发、**组间串行**；并行上限以映射文件 `parallelism` 为准（键缺失按 3）。
- **派发台账（防压缩丢失，v4）**：通知与回执只在对话里，压缩即丢。登记簿 `/tmp/spec-flow/<change>/progress.md` 为**单源**（派发台账+租约+废止令）：写者仅主会话，子代理**只读**；条目含 `T`/`scope`/`agent`/`state`/`at`/`src`/`route`/`tier`/`reason`，状态机 `active→done|void|stalled`，**先登记全批再并发派发**，更新一律 `Edit` 定点改、**禁止 `Write` 整文件覆盖**。`route` 记本次实际路由（取自 `/tmp/spec-flow/<change>/routing.md` 快照，**派发源是快照、不是本行**）；`inherit` 仅映射为空/回退②并记原因；`tier=light|standard|heavy` **池形态必填**、与 `route=` 并列（扁平映射/`--model apply=` 不要求，旧行缺视为 legacy 放行）。v3 的 `agent` 记 **name**——可寻址的唯一稳定身份（Session id 仍是执行身份）；`list_agents` running/inactive 无完成语义、随会话存活，**不能替代落盘台账**。schema 与派发序见 [coordination.md](coordination.md) §2/§3，恢复协议据此核查。
- **协调注入（仅 subagent 引擎）**：每个 fresh 子代理提示粘该文件 §4 注入段**全文**（连 `coord-inject` 标记）——三处检查点（动手前/每次写文件前/跑验证句前）、上行格式与冲突裁决纪律都在段内，不摘要不转述。
- 回执格式：**首行自证标记之一**（`ROUTE-ACK model=<子代理系统提示实际模型>`：池形态=实际模型 ∈ 快照池成员集——lead 不得预填，非本档加 `POOL-MEMBER actual=<模型>` 留痕不重派，`inherit` 也 ACK；扁平=与本键一致 / `ROUTE-MISMATCH expected=<路由> actual=<模型>` / `ROUTE-LEGACY` / `ROUTE-MISSING key=<键>`），正文含改动文件清单、验证命令与输出摘要、偏差与未完成项、**待决问题（TOP 待决项）**。任务路由**两引擎通用**（读图 `vision`）；提示首行写 `路由键：apply/<档>`（或 `vision`）+ 快照路径。**检查点命中废止/停滞时回执首行 `VOIDED`/`STALLED`**。
- **待决中转**（第四节协议）：子代理遇需用户拍板的决策不得自行假设，在产物与回执中上浮 → 主会话**立即代问用户**（≤5 问/轮）→ **同实例续话优先**：`send_message(agent="<name>")` 把「上轮回执摘要 + 用户答复」回给同一实例续轮（闲置即起轮、运行中在步骤边界收 steer，上下文保留）。此为 subagent 与用户交互的事实机制（子代理不能提问，`DELEGATED_CALLER`）。
- **冷兜底重派**：仅当目标已不可恢复（实例丢失/路由失败）才新派——新名追 `-r2`，提示并入上轮回执摘要 + 用户答复；**任务失败重试同样派 fresh**（同一提示+上次失败输出摘要），不复用实例补跑。
- **上行直报**：紧急项可 `send_message(agent="lead")`（根名寻址，单发不候复，决/异两类，格式见 [coordination.md](coordination.md) §5）；发送失败降级为回执上浮，不重试、不阻塞。
- 核对不通过：auto → 派修复子代理（附失败输出）再核对；step → 呈现问题与证据等用户裁决（见 [failure-modes.md](failure-modes.md)「审核被拒」）。

**team 引擎（可选，Team 模式）**：

- **前置检查（缺一不可）**：①`--engine team` 或映射 `engine` 显式启用；②**根会话菜单已开启 Team 模式**（模型不能自开）——自检=当前会话可见 `team_task_*` 任务板工具（**此自检不由脚本覆盖，主会话核对**）。任一不满足 → **不启用 team**，回退 subagent 完成该任务，把「未开启/不可用 + 退因 + 实际引擎」写入留痕；该不该升级见 [coordination.md](coordination.md) §9（单条判据，只提示不自动切——并发量不构成理由，两引擎同受在线上限）。
- 主会话作为 Lead：`team_task_create(subject, description, blocked_by[], write_scopes[])` 把组内每任务发布到**共享任务板**（挂 subagent 树根 Session）——卡片含任务原文、**验证句原文**、写范围、产出要求、**路由键 `apply/<档>`（判档）与快照路径 + 自证句**，以及同 subagent 引擎的**栈对应 writer skill 加载指令**（从落档 design.md 决策记录点名 skill 名）。
- `blocked_by` 填组内依赖 id（就绪性由任务板判定）；`write_scopes` 填仓内相对路径前缀（重叠由任务板告警）——两者与登记簿 `scope` 同源，不另造口径。
- **具名 implementer**：以同名 `subagent(name="apply-<组>-<任务>", …, provider=<快照 provider>, model=<快照 model>)` 派发（立即返回名），成员数与任务数同阶、不另建成员；成员按卡片路由键读快照自证，失配停手上行。
- **CAS 认领**：implementer 先 `team_task_get` 取最新 `revision`，再 `team_task_update(task_id, action="claim", expected_revision=<rev>)` 认领——**CAS 失败即重读 revision 重试，不硬写**；认领后 owner=其 name，按卡片执行。
- **审核反馈回同一 implementer**：`send_message` 把修改要求发给其负责的 implementer，在同一上下文内修复（反馈不重派新成员）。
- **待决中转**（第四节协议）：implementer 上浮的待决项由 Lead **立即代问用户**，再 `send_message` 把答复**回送同一 implementer**（上下文保留、可多轮往返澄清）——与审核反馈同一通道，也是 implementer 与用户交互的唯一通路（成员同样不能直接提问）。
- **无成员上限假设**：任务数不封顶 implementer 数；在线并发受 `maxActiveSubagents`（默认 8，两引擎同池）与映射 `parallelism` 约束。
- **卡死/失败处置**：本配置无硬中断（`interrupt_agent` 未挂载，见 [coordination.md](coordination.md) §1）——不「中断后重建」；先 `send_message` 续话重试 → 冷兜底重派（新名 `-r2`）→ 仍不可用则**降级 subagent** 完成并留痕。
- **路由适用**：`apply` 键（池形态 `apply/<档>`）**两引擎均应用**——implementer 即具名 fresh 子代理，路由字段随 preset；会话未生效时派发报 `child model selection is disabled…`——是「会话未生效」不是工具损坏，**报错不硬闯**，按 [routing.md](routing.md) 逐档回退。
- 该引擎**不注入协调段**：team 以共享任务板 + `send_message` 为控制面，登记簿仅记批次条目与终态供恢复核对。

**引擎可批次间切换**：批次开始前可按用户指示切换（含 team↔subagent），自该批起生效；**切换与原因写入留痕**（见下）。

## 附：三模式与提交纪律、硬停条件（对应 SKILL.md 第二节③、第三节）

**三种执行模式与提交节奏（审核点与提交点分离——完成后均不自动提交）**：

| 模式 | 停留点 | 提交时机 | 提交信息示例 |
| --- | --- | --- | --- |
| `auto` | 批次间不打断；**全部完成后停留呈证** | **用户审核确认后**提交一次 | `feat(<scope>): 完成 <change> 实现` |
| `step-task` | **每个任务**核对后停留审核 | **用户审核确认后**该批提交一次 | `feat(<scope>): 批次 N <组名>` |
| `step-group` | **每批次（组）**核对后停留审核 | 同上 | 同上 |

- **停留时展示证据**：批次/任务号、改动文件、验证输出摘要、diff stat，然后**等用户确认**（继续/修改/停止）。**主会话核对通过≠审核通过**：核对通过才勾选 `tasks.md`，**提交一律在用户审核确认之后**（明确豁免审核才可跳过等待，豁免指令须留痕）。
- **提交纪律**：只 `git add` 本批次涉及文件（含 `tasks.md` 勾选）；不提交密钥、构建产物、日志、临时文件；批次提交信息**含批次号**。**提交隔离断言**（同仓并行防误吞）：add 前 `git status --porcelain` 与批次预期路径集比对，非本变更脏文件逐条归属并显式排除；**禁止按父目录整体 add**；提交前断言暂存区 ⊆ 批次路径集（归档同此，见 spec-done 归档暂存纪律）。
- **多仓分立提交**：代码、工件、生成物各归其仓——嵌套独立子仓（如根仓放工件、子仓放代码）与工作区外独立仓（用户明示参与后）同循：**N 仓各自完整提交、不跨仓混提**；隔离执行时代码仓检出即 worktree（`feature/<change>` 分支）——代码提交在该 worktree 内做、工件提交在根仓主工作区，布局与装配见 spec-workflow refs/worktree.md（唯一权威源）。
- **外部仓外溢**：执行期需求波及工作区外独立仓=规划外 scope 变化 → 停下回用户（呈证点呈报或按硬停条件③）；用户明示后改动随该仓提交、R<n> 留痕注明外溢。
- **真实凭据纪律**：验证/冒烟所需真实密钥**只经命令行参数或环境变量传入进程**，绝不写入任何入库文件、工件、日志或提交信息；凭据缺失以明确报错失败（如提示缺少参数），**不静默跳过、不伪造结果**。
- **中途恢复（`auto` 尤甚）**：勾选任务的改动**尚在工作区、未提交属预期**（收尾经用户确认才提交）；**先读快照 `/tmp/spec-flow/<change>/routing.md` 重建路由**（缺失先重建，重建前不派发），再对现存 diff 跑该任务验证句——通过即**保持勾选、不重派子代理**，未通过才回退勾选并报告。
- `auto` 的**硬停条件**（必须停下问用户，不得自行推进）：①不可逆操作（删除/覆盖/force push/数据迁移/发布上线）；②安全敏感（凭据、密钥、权限、生产配置）；③工作区外副作用（改宿主文件、其他仓库、重启容器或服务）；④计划彻底失效（实现与 design/spec 前提矛盾）。除此之外 auto 不在批次间询问「是否继续」。
- 任务失败：**重试一次**（同一提示+上次失败输出摘要）；仍失败则**暂停本批次并报告**（任务号、错误摘要、已完成/未完成清单、建议），不中断整个流程、不擅动其他批次。

## 附：执行期留痕与工件维护（组收尾必做）

- **派发参数核对（先于一切 ACK）**：回看本轮工具调用 `provider`/`model` 与 dispatch `args=` 逐字一致，池形态并核 `tier=`——缺一/不符 → 本轮派发**作废**（不认任何 ACK，登记行记 `ROUTE-DRIFT actual=<继承到的模型>`），重取重派；脚本命令见 [routing.md](routing.md)。
- **路由核对（v4）**：本批回执首行与登记行 `route`/`tier` 逐任务比对——池形态 ACK=实际模型 ∈ 快照池成员集，非本档记 `reason=POOL-MEMBER actual=<模型>` 留痕不重派；`ROUTE-MISMATCH`（池外）/`ROUTE-MISSING` → 任务未完成，按 [failure-modes.md](failure-modes.md) 重派；回执无自证行 → `ACK-MISSING`；**漂移但验证句与 diff 已独立核对通过** → `reason=ROUTE-DRIFT actual=<模型>` 留痕、不重跑、呈证报告。
- **勾选核对**：本组任务全部 `- [x]` 才进工件维护与呈证——发现未勾先补跑其验证句核对再勾；勾选与工件维护、提交同为组收尾必做。
- **`code-design.md` 组段终形态化**：每组核对完成后将该组对应组段更新为**终形态**——含实测事实（框架 API 行为、环境约束）、被否方案与理由、验收数据；后续组与接续恢复以工件为准。**维护目标是变更目录内落档副本（`openspec/changes/<change>/code-design.md`，spec-plan 落档时复制入库），随批次提交；`/tmp` 原件不再维护**。**前提——落档副本在变更目录**：缺失按 spec-workflow SKILL.md 恢复协议补复制或问用户，**不得以 /tmp 原件替代**。
- **运行规则编号留痕**：执行中新证实的项目级运行规则（工具怪癖/目录约定/验收口径）以 **R<n> 条目**追加到 `tasks.md` 附录或 `diff-matrix.md` 执行期章（**亦为变更目录内落档副本**，随批次提交）；条目须自包含（规则 + 依据 + 适用范围 + **连锁面**：联动需同步的工件 / spec Scenario / 代码 / 测试清单）；推翻前裁定时前条标注「被 R<n'> 推翻」并重跑其连锁面。
- **证据目录**：过程证据（验证输出、探针、复核报告）落 `/tmp/<项目>-evidence/`——易失、不入库、不进提交，**结论摘要进留痕**；`git status` 不得出现证据文件。
- **压缩友好输出**：每批收尾「下一批」预告写 `下一批 <组>，路由 apply/<档> tier=<档>（/tmp/spec-flow/<change>/routing.md）`——compact 倾向保留「下一步」，该行是快照外第二道提示，不替代快照。

## 附：干净窗口验收（两步法）

并发构建/测试会使验证任务被**静默跳过**（SKIPPED）而整体仍报成功——**不得仅凭构建成功字样判通过**。宣称批次验证通过前：

0. **退出码断言**：验证命令一律重定向到日志后 `echo exit=$?` 断言退出码——管道会吞 exit code（`… | tee` 屏显正常 ≠ 命令成功）。

1. **确认无并发**：无其他构建/测试进程并行（有则等待结束或改窗口重跑）。
2. **确认任务真实执行**：验证输出**无被跳过（SKIPPED）的验证任务**，任务计数为 **executed** 而非命中缓存或空转（gradle 口径：`N actionable tasks: N executed`、SKIPPED 0）。

两步都过，该证据才可用于核对与勾选；不过则重跑验证。
