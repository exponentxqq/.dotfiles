# Spec Delta

## MODIFIED Requirements

### Requirement: 执行入口与编排委托

系统 SHALL 提供全局 skill `spec-apply` 与命令 `/spec-apply <变更名>` 作为执行半程入口:可被 `spec-workflow` 编排层在衔接完成后委托进入,也可独立进入。独立进入 SHALL 先校验变更已落档(变更目录四件套存在且 tasks.md 非空),未落档 SHALL 指回规划;进入后 auto 模式 SHALL 从就绪窗口继续(在途波先收口),step 模式 SHALL 按最小组序继续;执行模式与引擎未知 SHALL 先询问,SHALL NOT 自行假设。

#### Scenario: 独立入口直达执行

- **WHEN** 用户对已落档变更调用 `/spec-apply <变更名>`
- **THEN** 校验落档事实后 auto 模式从就绪窗口继续(在途波先收口),step 模式从最小组继续,不重跑已完成任务

#### Scenario: 未落档指回规划

- **WHEN** `/spec-apply` 指向的变更 tasks.md 为空或变更目录不存在
- **THEN** 提示先完成规划落档,不进入执行

#### Scenario: 编排层委托进入

- **WHEN** spec-workflow 衔接完成(模式/引擎确认、执行环境就绪)
- **THEN** 委托 spec-apply 按衔接预置项执行,已预置项不重问

### Requirement: subagent 执行引擎

默认引擎 SHALL 为 subagent：每任务由独立 fresh 具名子代理完成（`name=apply-<组>-<任务>`，重派加 `-r<n>`），提示 SHALL 自包含（任务描述、验收标准、design 该组实现要点逐字引用、写范围、栈对应 writer skill 加载指令——沿用阶段 1.7 栈识别结论点名 skill 名，豁免时注明依据），并 SHALL 注入协调协议段（≤15 行，见「subagent 运行协调」）；派发前 SHALL 在登记簿登记本波全部条目（含 name）；派发 SHALL 立即返回名称，完成通知自动送达；auto 模式按就绪窗口跨组并发、波次收口（见「就绪窗口调度」「波次收口与依赖延后」），step 模式保持组序；主会话 SHALL 以验证句与变更差异核对通过后才勾选 tasks.md。待决回送 SHALL 同实例续话优先，冷目标才重派一次；任务失败 SHALL 以 fresh 新名（`-r2`）重试一次，仍失败暂停当前波并报告。执行子代理 SHALL NOT 再派可写子代理；检索/分析/复核类 MAY 派只读孙代理，其产出由派发者核对。

#### Scenario: 执行提示携带设计要点

- **WHEN** 派发执行任务子代理
- **THEN** 其提示逐字引用 design 该组实现要点，不依赖子代理即兴做结构设计

#### Scenario: 执行提示含 writer skill 加载指令

- **WHEN** 阶段 1.7 已加载栈对应 writer skill 且以 subagent 引擎派发执行任务
- **THEN** 每个执行子代理的提示点名先加载同一 writer skill，规范约束随任务直达实现

#### Scenario: 产出未通过核对

- **WHEN** 波次收口验证中某任务不满足其验证句
- **THEN** auto 模式下主会话派修复后重新核对；step 模式下向用户呈现问题等裁决

#### Scenario: 任务失败

- **WHEN** 子代理执行任务失败且判为真实失败（非依赖未就绪）
- **THEN** 以 fresh 新名（`-r2`）重试一次，仍失败则暂停当前波并报告，不中断其他波次

#### Scenario: 派发注入协调段

- **WHEN** 以 subagent 引擎派发执行任务且提示不含协调协议段
- **THEN** 视为提示不完整，补齐协调段后才派发；派发前登记簿已登记本波全部条目

#### Scenario: 具名派发即返名

- **WHEN** 主会话派发执行子代理
- **THEN** 派发立即返回 `started subagent <name>`，不阻塞；登记簿同步回填 name，完成通知随回合自动送达

#### Scenario: 完成后同实例续话

- **WHEN** 用户或主会话需向已完成的任务子代理追加答复、审核意见或补正要求
- **THEN** 以 `send_message` 回送同一具名子代理，其在原上下文中继续；仅在不可寻址时才重派

#### Scenario: 受控嵌套只读

- **WHEN** 执行子代理需要大范围检索、分析或复核
- **THEN** MAY 派只读孙代理（提示自包含、写明「只读：不写文件、不 git」并转述本任务硬约束）；不得派可写孙代理；其产出由派发者核对后并入自己的回执

### Requirement: team 执行引擎

执行半程 SHALL 支持可选 team 引擎，前置为**根会话开启 Team 模式**（用户在会话菜单操作，模型不能自开；未开启或用户拒绝 SHALL 回退 subagent 并留痕）。开启后 lead SHALL 以 `team_task_create` 把**波次就绪窗口（跨组）**发布到共享任务板（任务卡含 `write_scopes` 与 `blocked_by`），并以具名子代理派发 implementer；implementer SHALL 按当前 revision 以 CAS 认领任务卡后执行；任务卡 SHALL 含与 subagent 引擎同款的 writer skill 加载指令；审核反馈以消息送达对应成员；成员待决问题由 Lead 代问后回送同一成员；`apply` 路由 SHALL 同样应用；成员不可用 SHALL 以续话补正或重派一次，仍不可用降级 subagent。Team 模式无成员数上限，在线并发受 `maxActiveSubagents` 与映射 `parallelism` 约束（两引擎同池），SHALL NOT 以并发为由切换引擎。

#### Scenario: 逐 task 审核下修复

- **WHEN** 用户在 team 审核点要求修改某任务产出
- **THEN** Lead 把修改要求以消息发给负责成员，由其在原上下文内修复

#### Scenario: 任务卡含 writer skill 加载指令

- **WHEN** 阶段 1.7 已加载栈对应 writer skill 且以 team 引擎发布窗口任务卡
- **THEN** 每张卡点名先加载同一 writer skill，与 subagent 引擎同款接线

#### Scenario: 成员不可用

- **WHEN** 某 implementer 创建失败或长时间无进展
- **THEN** Lead 以续话补正或重派一次；仍不可恢复时降级 subagent 完成该任务

#### Scenario: Team 模式未开回退

- **WHEN** 用户指定 `--engine team` 但根会话未开启 Team 模式或拒绝开启
- **THEN** 自动回退 subagent 引擎执行并在阶段摘要与登记簿留痕，不静默假装已用 team

#### Scenario: 任务卡含依赖与写范围

- **WHEN** 波次就绪窗口内任务需写范围协调或存在显式前置
- **THEN** 任务卡携带 `blocked_by` 与 `write_scopes`（与登记簿 scope 同源）；跨组冲突任务已由窗口预判延后，不在同窗发布

### Requirement: 执行模式与提交节奏

执行半程 SHALL 支持三种执行模式:auto(按波次连续执行,不在波次之间询问进度)、step-task(每任务后停留审核)、step-group(每批次后停留审核)。停留 SHALL 呈现证据(波次/批次号、任务号、改动文件、验证输出摘要、diff stat)并等待用户确认——主会话核对通过 SHALL NOT 等同于审核通过;任何模式 SHALL NOT 在用户审核确认前提交实现改动,auto SHALL 在全部波次完成后停留呈证等待确认(用户明确豁免审核时除外);引擎 SHALL 允许波次间切换(含 team↔subagent)并将切换与原因留痕;step 模式每批次经审核确认后 SHALL 单独提交一次。

#### Scenario: 逐 task 审核的提交

- **WHEN** step-task 模式下某批次通过用户审核
- **THEN** 该批次单独产生一次提交

#### Scenario: 审核点呈现证据等确认

- **WHEN** 某波次/批次核对完成进入停留点
- **THEN** 呈现波次/批次号、任务号、改动文件、验证输出摘要与 diff stat，等待用户确认，不代行提交

#### Scenario: 连续执行不打断

- **WHEN** auto 模式波次执行中不存在不可逆操作、安全敏感动作、工作区外副作用或计划彻底失效
- **THEN** 不在波次之间询问是否继续，波次收口核对后即派下一波，直至全部完成后停留呈证

#### Scenario: auto 完成后不自动提交

- **WHEN** auto 模式全部波次完成
- **THEN** 停留呈现证据等待用户审核确认,确认后才提交;用户明确豁免审核时除外

#### Scenario: 引擎批次间切换

- **WHEN** 用户要求自某波次起改用另一引擎
- **THEN** 自该波次起按新引擎派发,并把切换与原因留痕

### Requirement: 干净窗口验收

执行半程 SHALL 在宣称波次验证通过前(波次收口、本波在途任务清零)做干净窗口确认:①确认无并发构建/测试进程;②确认验证任务真实执行——输出 SHALL NOT 含被跳过(SKIPPED)的验证任务,且任务计数为 executed 而非命中缓存或空转。并发工具会使验证任务被静默跳过而整体仍报成功,SHALL NOT 仅凭构建成功字样判定通过。

#### Scenario: 并发构建的静默跳过被拦截

- **WHEN** 波次收口验收窗口内存在其他并发构建/测试进程(含本波尚未收口任务)
- **THEN** 先等待其收口或重跑,确认无并发后再核验,不以单次成功输出判定通过

#### Scenario: 干净窗口验收通过

- **WHEN** 波次收口时无并发进程且验证任务全部 executed、无 SKIPPED
- **THEN** 该验收证据可作为本波任务勾选与批次核对依据

### Requirement: 执行期留痕与工件维护

某组全部任务在波次收口验证通过并勾选后 SHALL 先核对本组任务全部勾选(漏勾先补跑该任务验证句核对再勾)才进工件维护与停留呈证,并 SHALL 把变更工件同步到终态:`code-design.md` 对应任务组段 SHALL 更新为终形态(含实测事实、被否方案与验收数据),组段终形态化以落档副本在变更目录为前提,缺失 SHALL 按恢复协议处置,SHALL NOT 以 /tmp 原件替代维护;执行期新证实的项目级运行规则 SHALL 以编号条目留痕(tasks.md 附录或 diff-matrix 执行期章),条目 SHALL 自包含,推翻前裁定 SHALL 在前条标注并重跑连锁同步;过程证据 SHALL 落易失目录,不入库不进提交。

#### Scenario: 组段终形态化

- **WHEN** 某组任务完成波次收口核对
- **THEN** code-design.md 该组段更新为终形态,记录实测事实与验收数据

#### Scenario: 组收尾勾选核对

- **WHEN** 某组全部任务在波次收口验证通过进入收尾
- **THEN** 先确认本组任务全部勾选(漏勾先补核对验证句再勾),再进工件维护与呈证

#### Scenario: 留痕条目含连锁面

- **WHEN** 执行期以 R<n> 编号留痕新证实的运行规则
- **THEN** 条目含规则、依据、适用范围与连锁面清单;后续条目推翻它时前条标注「被 R<n'> 推翻」并重跑连锁同步

#### Scenario: 证据不入库

- **WHEN** 生成过程证据文件
- **THEN** 落易失目录,仅结论摘要进留痕,提交内容不含证据文件

### Requirement: subagent 运行协调（登记簿 v3·检查点·上行）

subagent 引擎 SHALL 以单一登记簿 `/tmp/spec-flow/<change>/progress.md`（v3）承担派发台账、租约与废止令：写者仅主会话，子代理只读；条目含任务号、写范围、`agent`（name）、状态与时刻；状态机 active→done|void|stalled；auto 派发前 SHALL 先登记全波窗口（跨组）再并发，step 按组全批登记；回执轻核对通过后行保持 `active`+`src=receipt`（待波次收口），收口验证通过才 `done`；依赖未就绪置 `void` 记 `reason=DEPENDENCY-NOT-READY`（不耗重试名额）。子代理 SHALL 在开工、写前、验证前三处检查点按 `agent=<name>` 读自己条目，遇 void|stalled 或写范围相交 SHALL 停手并上行（`send_message(agent="lead")`，限决、异两类）。软废止以登记簿为唯一权威，下行通知只加速。本配置无 `interrupt_agent`，SHALL NOT 依赖硬中断。

#### Scenario: 写范围重叠让路

- **WHEN** 窗口预判遗漏致他人 active 条目的写范围与自己的相交（开工检查点发现）
- **THEN** 交集路径一律不写；整任务无法避让时上行为「决」交主会话裁决，不自行协商

#### Scenario: 检查点废止生效(VOIDED)

- **WHEN** 子代理在任一检查点读到自己的条目(按 agent=name 定位) state=void
- **THEN** 立即停手：不再改动、不 git 操作，回执首行写 VOIDED 并列出已改文件

#### Scenario: 停滞判定与重派(不轮询)

- **WHEN** 某任务写范围零落盘且无上行无回执
- **THEN** 主会话判定 stalled：先对现存 diff 跑该任务验证句，通过补勾 done，未过才重派（@r2 新行，原行留存）；不做定时轮询

#### Scenario: 引擎升级判据仅在派发前提示

- **WHEN** 派发前本波任务存在依赖图、需动态认领或需写范围重叠告警，且用户愿意在会话菜单开启 Team 模式
- **THEN** 提示建议 `--engine team`；并发量不构成理由；不自动切换，已派发中无硬中断

#### Scenario: 登记簿单写者与子代理只读

- **WHEN** 任何登记簿状态变更（登记/销账/废止/停滞/回执回填）
- **THEN** 由主会话以定点编辑完成，子代理不写登记簿；终态行不改写不删除

#### Scenario: 下行废止通知仅加速

- **WHEN** 主会话写入 void 后追加一次 `send_message` 下行通知
- **THEN** 子代理以登记簿条目为准停写；通知只缩短生效时延，不构成第二份令

#### Scenario: 本配置无硬中断可用

- **WHEN** 执行期需要立即叫停某子代理
- **THEN** 以软废止 + 三处检查点实现；不依赖 `interrupt_agent`（本配置 preset 关闭）

### Requirement: 登记簿 v4 路由审计与漂移处置

执行半程登记簿 SHALL 升 v4：每行新增 `route=<provider>/<model>|inherit` 审计字段；`inherit` 仅用于映射为空或三档回退②并记原因；`reason` SHALL 可承载 `ROUTE-DRIFT actual=<模型>`、`DEPENDENCY-NOT-READY missing=<…> count=<n>` 与 `POOL-MEMBER actual=<模型>`。主会话 SHALL 波次收口核对回执首行与登记行 `route`；漂移 SHALL 留痕修正后续派发，SHALL NOT 重跑验证句与 diff 已核对通过的任务（用户另有指示除外）。v3 与无快照路径视为 legacy，SHALL NOT 阻断在途变更。池形态派发行另含 `tier=<light|standard|heavy>`（实际派发档，与 `route=` 并列；缺档取档时两档一并留痕）；扁平与 `--model apply=` 整池扁平不要求 `tier`，旧行缺 `tier` 视为 legacy 放行；池成员自证但实际模型非本档路由 SHALL 留痕、不重派。

#### Scenario: 组收尾核对回执自证

- **WHEN** 本波任务回执到达并进入波次收口核对
- **THEN** 主会话比对回执首行 `ROUTE-ACK`/`ROUTE-MISMATCH` 与登记行 `route`/`tier`，失配按失败模式处置

#### Scenario: 漂移不重跑已合格任务

- **WHEN** 回执显示路由漂移但该任务的验证句与 diff 已独立核对通过
- **THEN** 该行以 `ROUTE-DRIFT actual=<模型>` 留痕后勾选，不重跑；漂移窗口在呈证报告

#### Scenario: inherit 仅限回退②

- **WHEN** 登记行出现 `route=inherit`
- **THEN** 该行原因须为映射为空或三档回退②，否则视为登记违规并修正

#### Scenario: 池形态登记含档位

- **WHEN** 池形态派发一个任务
- **THEN** 登记行含 `tier=<档>` 与 `route=<该档路由>`；缺档取档时判档档与实际档同时留痕

#### Scenario: 池内非本档留痕不重派

- **WHEN** 回执自证为池成员但实际模型非本档路由
- **THEN** 登记行 `reason=POOL-MEMBER actual=<模型>` 留痕，任务照常核对勾选，不重派

### Requirement: 执行入口自检与批量任务提取

spec-apply SHALL 以 `preflight-apply` 校验四件套、tasks 勾选、两材料落档副本、执行环境块、路由快照与登记簿；接续时 SHALL 以 `recover` 重建事实并按其 `SEGMENT` 继续；auto 模式 SHALL 使用脚本输出的就绪窗口任务行（`WINDOW`/`TASK`/`DEFER`，legacy 为 `GROUP` 行）派发，step 模式保持组序派发；`parse=partial` 时 SHALL 回读 `tasks.md`；缺/非法 `范围：` 的未勾选任务 SHALL 报 `!SCOPE` 且不入自动窗口；脚本输出 SHALL NOT 替代 `tasks.md` 的权威地位。

#### Scenario: 入口校验

- **WHEN** spec-apply 独立进入或由 spec-workflow 委托进入
- **THEN** 先运行 `preflight-apply`，按 `VERDICT` 决定继续、指回规划或走失败处置

#### Scenario: 接续恢复

- **WHEN** 接续未完成变更或压缩后继续
- **THEN** 以 `recover` 输出重建进度与路由，不重读 `tasks.md`/`progress.md` 全文

#### Scenario: 当前组提取

- **WHEN** 进入某波次派发（tasks.md 携带 `范围：` 字段）
- **THEN** 使用脚本输出的 `WINDOW`/`TASK`/`DEFER` 行构造派发提示，不凭会话记忆拼任务；legacy 变更回退 `GROUP` 行

#### Scenario: 解析不完整

- **WHEN** 报告 `parse=partial` 或窗口缺失
- **THEN** 回读 `tasks.md` 并如实标注，不得只凭报告派发

#### Scenario: 脚本不可用

- **WHEN** 自检脚本缺失或报告 exit 2
- **THEN** 回退原人工入口检查并在留痕注明「脚本未校验」

## ADDED Requirements

### Requirement: 就绪窗口调度

auto 模式下执行半程 SHALL 以就绪窗口调度任务派发：以 tasks.md 每任务行的 `范围：<仓内相对路径,逗号分隔>`（零写仓写 `范围：无`；禁 brace/glob/绝对路径/`..`）为写范围唯一来源（登记簿 `scope` 仅复核/legacy 回退），窗口行由脚本输出 `WINDOW`/`TASK`/`DEFER`（legacy `GROUP`）；按组序扫描未完成任务，写范围与窗口内已选任务无重叠（前缀判据）才入窗，冲突任务自动延后；波次在途（登记簿 active）时不计算下一窗口；窗口任务数 SHALL ≤ 映射 `parallelism` 与 `maxActiveSubagents` 较小者；派发前 SHALL 先登记全窗口再并发；tasks.md 全无 `范围：` 的旧变更 SHALL 走 legacy 组序回退，SHALL NOT 阻断在途；缺/非法 `范围：` SHALL 报 `!SCOPE` 不入窗、不猜。step-task/step-group 模式 SHALL 保持组序派发，不启用就绪窗口。

#### Scenario: 跨组并发窗口

- **WHEN** auto 模式下不同组的多个未勾选任务写范围互不重叠
- **THEN** 它们进入同一就绪窗口并发派发，不受组序约束

#### Scenario: 写范围冲突延后

- **WHEN** 某任务的写范围与窗口内已选任务或登记簿在途条目前缀相交
- **THEN** 该任务自动延后不入本窗（登记 `DEFER` 留痕），持有者完成后后续窗口重新纳入

#### Scenario: 窗口并发上限

- **WHEN** 就绪候选任务数超过 parallelism 与在线上限
- **THEN** 窗口按组序取满上限，超出任务延后并记 `cap`，不超限派发

#### Scenario: legacy 变更回退组序

- **WHEN** 在途变更的 tasks.md 任务行全部无 `范围：` 字段
- **THEN** 脚本输出 legacy `GROUP` 行，执行按组序继续，不阻断、不报错

#### Scenario: 缺范围不猜

- **WHEN** 未勾选任务缺 `范围：` 或取值非法（brace/glob/绝对路径/`..`）
- **THEN** 报 `!SCOPE` 该任务不入自动窗口，由人工补范围后入窗，脚本不猜写范围

### Requirement: 波次收口与依赖延后

auto 模式执行 SHALL 以波次推进：每波=就绪窗口派发→全部回执→收口；回执到达即做轻核对（diff stat、回执首行自证、回执验证输出摘要），勾选 SHALL 待波次收口干净窗口验证（逐任务验证句+diff）通过后才执行；波次收口验证失败的任务不勾选、按真实失败纪律处置；某组全部任务收口验证通过并勾选后触发该组收尾。依赖未就绪的任务失败 SHALL 判依赖类延后：登记 `void`（`src=receipt`）+`reason=DEPENDENCY-NOT-READY missing=<…> count=<n>`（`count` 仅延后次数留痕、不作判据、不消耗重试名额），下一波重算窗口自动再入窗；上一波报缺的产出所属任务已勾选、本波仍报缺时 SHALL 转真实失败纪律（fresh `-r2` 重试一次，仍失败暂停当前波并报告）；依赖传播期内的等待 SHALL NOT 计为失败。

#### Scenario: 回执轻核对即时勾选延后

- **WHEN** 波次内某任务子代理回执到达
- **THEN** 立即轻核对（diff stat+自证首行+验证输出摘要），登记行保持 active+src=receipt，不立即勾选 tasks.md

#### Scenario: 波次收口验证通过才勾选

- **WHEN** 本波全部回执收齐且在途清零
- **THEN** 干净窗口逐任务跑验证句+diff，通过才勾选 tasks.md 并置登记行 done；失败任务不勾选按真实失败纪律处置

#### Scenario: 依赖未就绪延后不耗重试

- **WHEN** 某任务因依赖产出未就绪失败且回执注明缺项
- **THEN** 登记行置 void+reason=DEPENDENCY-NOT-READY，任务保持未勾选，下一波重算窗口自动再入窗

#### Scenario: 产出已就绪仍缺转真实失败

- **WHEN** 上一波报缺的产出所属任务已勾选，本波该任务仍报缺
- **THEN** 转真实失败纪律：fresh 新名重试一次，仍失败暂停当前波并报告

#### Scenario: 依赖传播不误判

- **WHEN** 依赖链上的前置任务尚未完成，后置任务连续多波报依赖未就绪
- **THEN** 传播期内不转失败纪律、不耗重试名额，等待前置勾选后自然就绪
