# Spec Delta

## MODIFIED Requirements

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

执行半程登记簿 SHALL 升 v4：每行新增 `route=<provider>/<model>|inherit` 审计字段；`inherit` SHALL 仅用于映射为空或三档回退②并记原因；`reason` SHALL 可承载 `ROUTE-DRIFT actual=<模型>`。主会话 SHALL 在组收尾核对回执首行与登记行 `route`；发生漂移 SHALL 留痕并修正后续派发，SHALL NOT 因此重跑验证句与 diff 已核对通过的任务（用户另有指示除外）。v3 登记簿与无快照路径 SHALL 视为 legacy，SHALL NOT 阻断在途变更。池形态派发行 SHALL 另含 `tier=<light|standard|heavy>`（实际派发档，与 `route=` 并列；缺档取档时判档档一并留痕）；扁平形态与 `--model apply=` 整池扁平派发不要求 `tier`，旧行缺 `tier` SHALL 视为 legacy 放行；池成员自证但实际模型非本档路由 SHALL 以 `reason=POOL-MEMBER actual=<模型>` 留痕、不重派。

#### Scenario: 组收尾核对回执自证

- **WHEN** 本批任务回执到达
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

## ADDED Requirements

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
