# spec-apply Specification

## Purpose
spec 驱动工作流的执行半程:落档后的批次执行——双引擎(subagent/team)、三模式(auto/step-task/step-group)、核对与审核-提交分离、执行期留痕与工件维护、隔离执行落点;从落档工件与提交历史重建执行进度,可被编排层委托或经 `/spec-apply` 独立进入。

## Requirements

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

### Requirement: 多仓分立提交

目标项目涉及多个独立 git 仓(嵌套独立子仓、工作区外独立仓)时,提交 SHALL 分仓进行:代码、工件、生成物各归其仓,N 仓 SHALL 各自形成完整、可独立回溯的提交,SHALL NOT 跨仓混提或以单仓提交覆盖另一仓改动。执行期需求波及工作区外独立仓 SHALL 先停下回用户(呈证点呈报或按硬停条件),用户明示后改动 SHALL 随该仓提交并以留痕注明外溢。

#### Scenario: 双仓分别提交

- **WHEN** 某批次同时产出子仓代码改动与根仓工件改动
- **THEN** 两仓分别显式 add 并各自提交,提交信息各自描述本仓改动

#### Scenario: 外部独立仓外溢经用户明示

- **WHEN** 执行期需求波及工作区外独立仓
- **THEN** 停下呈报等用户明示;明示后改动随该仓提交、留痕注明外溢,不并入目标项目仓

### Requirement: 执行期沉淀回流

执行半程 SHALL 在执行期收集沉淀回流清单:执行期改动的工作流仓文件(skill 文本、工作流配置)逐条列明——已提交项标注去向、未提交项交用户决定提交与方式;执行半程 SHALL NOT 代为提交工作流仓;清单 SHALL 随终末汇报(由 spec-done 归档六要素承载)输出。

#### Scenario: 沉淀回流清单随终末汇报输出

- **WHEN** 终末(归档)汇报输出
- **THEN** 含执行期收集的沉淀回流清单(已提交项标注去向一行、未提交项列明),由用户决定提交,执行半程不代提交

### Requirement: 真实凭据纪律

执行与验证需要的真实密钥 SHALL 只经命令行参数或环境变量传入进程,SHALL NOT 写入任何入库文件、工件、日志或提交信息;依赖真实凭据的验证在凭据缺失时 SHALL 以明确报错失败(如提示缺少参数),SHALL NOT 静默跳过或伪造结果。

#### Scenario: 凭据只经参数传入

- **WHEN** 冒烟或验证需要真实密钥
- **THEN** 密钥经 `-P` 参数或环境变量传入进程,任何提交内容与日志中零出现

#### Scenario: 缺凭据明确失败

- **WHEN** 未提供所需密钥
- **THEN** 验证以「缺少参数」类明确报错退出,不静默跳过、不伪造结果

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

### Requirement: 子代理与用户的交互中转(执行期)

被父代理拥有的子代理 SHALL NOT 直接向用户提问(提问会被以 `DELEGATED_CALLER` 拒绝),执行半程 SHALL 提供中转式交互:执行任务的子代理 SHALL 把需拍板的决策(问题、选项、推荐、影响面)写入产物并在回执中上浮,SHALL NOT 自行假设;上浮通道 SHALL 含回执与上行消息两条(`send_message(agent="lead")` 直报主会话);主会话 SHALL 当批次即时代问(≤5 问/轮、附推荐),SHALL NOT 为等答复阻塞或轮询;回送 SHALL **同实例续话优先**(回同一具名子代理),仅在目标不可寻址时才以上轮回执摘要+答复重派一次;用户授权「按假设清单推进」时 SHALL 跳过代问并标注。

#### Scenario: 执行子代理上浮待决问题

- **WHEN** 执行子代理遇到需用户拍板的决策
- **THEN** 它不自行假设,写入产物与回执上浮;主会话当批次即时代问

#### Scenario: subagent 引擎接续重派

- **WHEN** 目标子代理已不可寻址（会话已亡或冷恢复被拒）
- **THEN** 把上轮回执摘要与答复并入新提示重派一次，并留痕重派原因

#### Scenario: team 引擎同实例多轮澄清

- **WHEN** team 引擎下某成员上浮待决策问题
- **THEN** Lead 代问后以消息回送该成员，成员在原上下文中继续，可多轮往返

#### Scenario: 授权假设清单推进

- **WHEN** 用户明确授权「按假设清单推进」
- **THEN** 跳过代问，产物与回执标注「已授权的假设清单」

#### Scenario: 上行直报不改变代问节奏

- **WHEN** 执行子代理经上行消息直报待决问题(早于回执到达)
- **THEN** 主会话仍按当批次即时代问处理，不因早到而新开问答通道

#### Scenario: 同实例续话优先

- **WHEN** 用户答复执行子代理上浮的问题
- **THEN** 主会话以 `send_message` 回送同一具名子代理，其在原上下文中继续

### Requirement: 栈识别与 writer skill 接线(执行侧)

执行半程 SHALL 在派发时按落档 `design.md` 决策记录读取栈识别结论(writer skill 名与证据,由 spec-plan 落档写入),执行子代理提示与 team 任务卡 SHALL 点名先加载同一 writer skill 并以其规范为硬约束(豁免时注明依据);结论无从取得(接续恢复后丢失)时 SHALL 重识别一次并更新落档记录;加载失败 SHALL 按失败处置顺序修复,仍失败 SHALL 报告问用户且 SHALL NOT 静默降级。

#### Scenario: 执行提示携带设计要点与加载指令

- **WHEN** 派发执行任务子代理
- **THEN** 其提示逐字引用 design 该组实现要点,并按 design.md 决策记录点名先加载同一 writer skill

#### Scenario: 任务卡含 writer skill 加载指令

- **WHEN** 以 team 引擎发布批次任务卡
- **THEN** 每张卡点名先加载同一 writer skill,与 subagent 引擎同款接线

#### Scenario: 结论无从取得时重识别

- **WHEN** 接续恢复后 design.md 决策记录缺失栈识别结论
- **THEN** 主会话重识别一次,更新落档记录并如实标注

#### Scenario: writer skill 加载失败上浮

- **WHEN** 派发前核对或子代理回执发现 writer skill 不可加载
- **THEN** 按失败处置顺序(登记核对→`/commands-reload`→重启兜底)修复,仍失败则报告问用户,不静默降级

### Requirement: 隔离执行落点

隔离执行期,子代理提示的项目根与验证句执行目录 SHALL 为 worktree 路径;代码批次提交 SHALL 落 worktree 的 `feature/<change>` 分支、工件提交 SHALL 落根仓主工作区(多仓分立提交不变)。

#### Scenario: 隔离执行的提交落点

- **WHEN** 隔离执行批次核对通过且用户审核确认提交
- **THEN** 代码提交落在该代码仓 worktree 检出的 feature 分支,工件提交落在根仓主工作区,N 仓各自完整提交不跨仓混提

### Requirement: 压缩后指令完整存活

spec-apply SHALL 保证指令在压缩后完整可用:批次循环骨架、核对纪律(验证句+diff 核对通过才勾选)、审核-提交分离、不得静默假设待决项等红线 SHALL 留在入口正文;引擎细节 SHALL 位于可按需读取的同 bundle 资源,入口 SHALL 提供定位它的路由指引;外移与路由 SHALL NOT 改变行为语义。

#### Scenario: 压缩后红线内容仍可用

- **WHEN** 执行中压缩上下文
- **THEN** 批次骨架与核对红线仍完整存在于入口正文,从工件与勾选态无损接续,不重复已完成任务

#### Scenario: 外移内容可按需读取

- **WHEN** 派发前需要引擎细节(提示模板、回执格式、路由回退)
- **THEN** 入口路由指引足以定位并读取对应资源文件,获得等价指令

### Requirement: 入口与资源按单次加载完整交付

spec-apply 的入口 SHALL 在单次按名加载内完整交付,每个外置资源文件 SHALL 在单次读取内完整交付——SHALL NOT 因宿主裁剪阈值丢失指令;入口与各资源文件 SHALL 各自控制在阈值内;外移与节结构重组 SHALL NOT 改变行为语义与触发条件。

#### Scenario: 单次加载得到完整入口

- **WHEN** 会话按名加载 spec-apply
- **THEN** 返回内容完整含红线最小集与按需读取路由指引,无指令被裁剪

#### Scenario: 资源文件独立完整交付

- **WHEN** 按入口路由读取任一资源文件
- **THEN** 该文件完整交付、不触发宿主裁剪,与外移前等价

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

### Requirement: 执行侧模型路由（两引擎适用）

执行半程 SHALL 从共用映射文件 `dsh/spec-workflow.yaml` 读取执行侧配置并在派发时应用：键 `apply` 对应执行子代理，`vision` 为读图覆盖，`engine`/`parallelism` 为引擎与并行度偏好；显式路由 SHALL 是允许列表子集，映射为空 SHALL 沿用会话模型，命令参数 SHALL 能覆盖主路由；主路由不可用 SHALL 按共用回退顺序处置（池形态下逐档、不影响他档），SHALL NOT 反复重试。`apply` 键对 subagent 与 team 两引擎 SHALL 均适用；并行度 SHALL ≤ `parallelism` 并与在线子代容量相容。`apply` 支持池形态（`pool.{light,standard,heavy}`，判档与池派发契约见「执行键模型池与复杂度判档」），池全部成员 SHALL 在允许列表内；`--model apply=<provider>/<model>` SHALL 整池扁平。

#### Scenario: 映射指定执行模型

- **WHEN** 映射文件为 apply 指定模型路由
- **THEN** 执行子代理使用该模型，且该路由已在允许列表中

#### Scenario: 映射为空

- **WHEN** 映射文件未指定执行阶段模型
- **THEN** 派发的子代理沿用会话模型

#### Scenario: team 引擎同样应用 apply 键

- **WHEN** 以 team 引擎派发且映射含 apply 路由
- **THEN** 成员（具名子代理）同样应用该路由（池形态下按其任务的判档档位），与 subagent 引擎一致

### Requirement: 执行期路由快照

执行半程 SHALL 在阶段开工时解析执行侧路由（`--model` 覆盖 > 共用映射文件 `dsh/spec-workflow.yaml` > 继承会话模型），并写入 `/tmp/spec-flow/<change>/routing.md` 路由快照；快照 SHALL 含 `apply`、`apply_fallback`、`vision`、`verify`、`engine`、`parallelism`、来源与 history，SHALL 声明映射文件为唯一权威、自身为本次运行已解析副本，SHALL NOT 写死任何具体模型值。回退、读图改道或 `--model` 变更 SHALL 先更新快照再重派；快照缺失 SHALL 由当前半程重建后再派发。池形态 SHALL 按固定档序逐档写 `apply_<档>`/`apply_<档>_fallback`，MUST NOT 与扁平 `apply`/`apply_fallback` 键并存；meta SHALL 记录 `--model` 覆盖键列表；逐键变化与形态切换 SHALL 入 history；逐档回退 SHALL 更新该档行并记来源。

#### Scenario: 阶段开工写路由快照

- **WHEN** spec-apply 进入执行且执行侧路由可解析
- **THEN** 先写 `/tmp/spec-flow/<change>/routing.md`，后续派发参数取自该快照

#### Scenario: 回退或读图改道更新快照

- **WHEN** 主路由不可用走 `fallback`、映射为空走继承、或任务需读图改道 `vision`
- **THEN** 先更新快照 `apply`（或对应键/池档键）并记 source 与 history，再按新值派发

#### Scenario: 池形态快照逐档写键

- **WHEN** 映射 apply 为池形态且开工写快照
- **THEN** 快照含每个已配置档的 `apply_<档>` 与 `apply_<档>_fallback`，不含扁平 `apply` 键

#### Scenario: 整池扁平写单路由快照

- **WHEN** 以 `--model apply=<p/m>` 覆盖派生快照
- **THEN** 快照为扁平形态（`apply=<p/m>`、无池键），history 追加形态切换记录

#### Scenario: 混合形态快照被拦截

- **WHEN** 快照同时出现扁平 `apply` 键与任一 `apply_<档>` 键（含手改引入）
- **THEN** 写侧拒绝写入、派发侧报无法评估且不派发，提示重建快照

### Requirement: 执行派发的显式路由与子代理自证

执行任务子代理派发 SHALL 显式传 `provider`/`model`（快照值为 `inherit` 时除外），参数 SHALL 取自 `dispatch` 输出并原样复制；提示 SHALL 含路由键与快照路径，SHALL NOT 预填期望模型。子代理 SHALL 在开工检查点读快照本键并与系统提示声明的模型名比对：一致或 `inherit` SHALL 以回执首行 `ROUTE-ACK` 自证；不一致 SHALL 停手并 `ROUTE-MISMATCH`；快照缺失 SHALL 以 `ROUTE-LEGACY` 继续；本键缺失 SHALL 停手并 `ROUTE-MISSING`。主会话 SHALL 在派发后核对本轮工具调用参数，`provider`/`model` 任一缺失 SHALL 作废该轮派发并重取参数重派。池形态下本任务键为 `apply_<档>`（提示写 `apply/<档>`）且取参 MUST 经 `dispatch --key apply --tier <档>`，自证按池成员判定（契约见「执行键模型池与复杂度判档」）。

#### Scenario: 压缩后从快照重建路由

- **WHEN** 执行期压缩上下文后由子代理消息或用户「继续」触发新一轮
- **THEN** 每批先运行 `dispatch` 并原样传入其 `args=`，不继承主会话模型，不凭压缩摘要的路由值派发

#### Scenario: 子代理自证失配停手

- **WHEN** 执行子代理的系统提示模型名不在快照池成员集合内（扁平形态：与快照本任务路由的模型不一致）
- **THEN** 停手不写文件，回执首行写 `ROUTE-MISMATCH` 并上行 `异`，不得静默继续

#### Scenario: 省略路由字段被自证拦截

- **WHEN** 主会话派发执行子代理时遗漏 `provider`/`model` 且快照存在
- **THEN** 主会话参数核对该轮即作废派发；子代理按快照比对自身模型并停手报告，不得以继承模型继续执行

#### Scenario: 提示不得预填期望模型

- **WHEN** 主会话构造执行子代理提示
- **THEN** 提示只写路由键与快照路径，不写期望模型值；回执首行只写子代理系统提示里的实际模型

#### Scenario: 主会话核对派发参数

- **WHEN** 本批派发已发起
- **THEN** 主会话回看工具调用，`provider`/`model` 缺一即作废该轮（不认任何回执自证），以 `dispatch` 重取参数重派

#### Scenario: 旧台账与无快照降级

- **WHEN** 登记簿为 v3 或 `routing.md` 不存在
- **THEN** 子代理以 `ROUTE-LEGACY` 放行并在回执注明，不阻断在途变更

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

### Requirement: 执行路由资料的按需加载

spec-apply SHALL 在阶段开始（含压缩后首轮）读取一次 `refs/routing.md`；之后每批派发前 SHALL 只跑 `dispatch`（快照路由 + 可复制参数），快照缺失时 SHALL 先以 `--write-snapshot` 重建；仅路由报错、改道、读图或快照与阶段不符时 SHALL 回读该文件。压缩 SHALL 视为异常：压缩后首轮 SHALL 重读该文件并重跑 `dispatch`，SHALL NOT 以压缩摘要中的路由值充当快照。快照优先、三档回退与子代理 `ROUTE-ACK` 自证红线 SHALL 保留。池形态下每批 SHALL 逐任务判档并按档取参（同组任务可异档）；取参报参数错误 SHALL 按提示更正后重发，MUST NOT 自行取默认档或凭记忆手抄路由。

#### Scenario: 阶段首读

- **WHEN** 执行阶段开始或压缩后首轮
- **THEN** 读取一次 `refs/routing.md`，并据映射与覆盖解析执行侧路由

#### Scenario: 快照缺失先重建

- **WHEN** `routing.md` 缺失或与当前阶段不符
- **THEN** 先以 `--write-snapshot` 重建并跑 `dispatch` 校验，重建完成前不派发

#### Scenario: 每批只跑脚本

- **WHEN** 同一阶段内连续派发且路由未变
- **THEN** 每批只运行 `dispatch`（池形态带 `--tier`），不重复读取 `routing.md`，不手工拼写 `provider`/`model`

#### Scenario: 红线不因瘦身丢失

- **WHEN** 检查入口正文与执行侧 refs
- **THEN** 显式路由、快照优先、三档回退、`ROUTE-ACK`/`ROUTE-MISMATCH` 自证仍完整可读

### Requirement: 执行键模型池与复杂度判档

执行键 `apply` 的池形态：`pool.{light,standard,heavy}` 档名固定、允许子集、每档独立 `provider`/`model`/可选 `fallback`；池与扁平字段互斥，未知档名、空池、字段并存、非 `apply` 键携带 `pool` 均解析失败并给出处。池形态下主会话 SHALL 按 `agent/skills/spec-apply/refs/routing.md` 判据表逐任务判档（默认 `standard`、拿不准升一档），经 `dispatch --key apply --tier <档>` 取参：缺 `--tier`/非法档为参数错误（exit 2、不猜默认档）；目标档未配置按候选序列取已配置档并留痕判档档。池成员自证：实际模型 ∈ 池（快照全部 `apply_<档>*` 的非 `inherit`/`none` 路由）或本键 `inherit` → `ROUTE-ACK`（非本档仅留痕不重派）；池外 → 停手 `ROUTE-MISMATCH`。

#### Scenario: 池形态逐任务判档派发

- **WHEN** 映射 apply 为池形态且同组含不同复杂度任务
- **THEN** 每个任务按判据表判档并经 `dispatch --key apply --tier <档>` 取各自档位的 `provider`/`model` 派发，同组任务可异档

#### Scenario: 池缺档按候选序列取档

- **WHEN** 判档结论指向的档位未在池中配置
- **THEN** 按判据表候选序列取首个已配置档派发，并在登记行留痕判档档与实际档

#### Scenario: 命令参数整池扁平

- **WHEN** 传入 `--model apply=<provider>/<模型>`
- **THEN** 快照写为单路由形态、该轮全部任务按同一模型派发，`--tier` 不再适用

#### Scenario: 非法池形状拒绝解析

- **WHEN** 映射出现未知档名、空池、池与扁平字段并存，或非 apply 键携带 pool
- **THEN** 配置解析失败并给出出处，不静默跳过或猜测

#### Scenario: 池成员自证通过并留痕

- **WHEN** 池形态下子代理实际模型在池内但不是本档键的路由
- **THEN** 回执首行 `ROUTE-ACK model=<实际模型>`，登记行以池成员留痕记录实际模型，不重派不阻断

#### Scenario: 池内继承档自证通过

- **WHEN** 逐档回退把某档置为 `inherit` 后按继承派发
- **THEN** 子代理按本键 `inherit` 以 `ROUTE-ACK` 放行，登记行 `route=inherit` 记原因

#### Scenario: 池快照缺 tier 被拦

- **WHEN** 池形态快照下派发未提供 `--tier`
- **THEN** 取参报参数错误并提示可用档位，更正后重发，不自行取默认档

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
