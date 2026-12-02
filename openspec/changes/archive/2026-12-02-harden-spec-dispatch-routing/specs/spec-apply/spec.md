# Spec Delta

## MODIFIED Requirements

### Requirement: 执行派发的显式路由与子代理自证

执行任务子代理派发 SHALL 显式传 `provider`/`model`（快照值为 `inherit` 时除外），参数 SHALL 取自 `dispatch` 输出并原样复制；提示 SHALL 含路由键与快照路径，SHALL NOT 预填期望模型。子代理 SHALL 在开工检查点读快照本键并与系统提示声明的模型名比对：一致或 `inherit` SHALL 以回执首行 `ROUTE-ACK` 自证；不一致 SHALL 停手并 `ROUTE-MISMATCH`；快照缺失 SHALL 以 `ROUTE-LEGACY` 继续；本键缺失 SHALL 停手并 `ROUTE-MISSING`。主会话 SHALL 在派发后核对本轮工具调用参数，`provider`/`model` 任一缺失 SHALL 作废该轮派发并重取参数重派。

#### Scenario: 压缩后从快照重建路由

- **WHEN** 执行期压缩上下文后由子代理消息或用户「继续」触发新一轮
- **THEN** 每批先运行 `dispatch` 并原样传入其 `args=`，不继承主会话模型，不凭压缩摘要的路由值派发

#### Scenario: 子代理自证失配停手

- **WHEN** 执行子代理的系统提示模型名与快照本任务路由的模型不一致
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

### Requirement: 执行路由资料的按需加载

spec-apply SHALL 在阶段开始（含压缩后首轮）读取一次 `refs/routing.md`；之后每批派发前 SHALL 只跑 `dispatch`（快照路由 + 可复制参数），快照缺失时 SHALL 先以 `--write-snapshot` 重建；仅路由报错、改道、读图或快照与阶段不符时 SHALL 回读该文件。压缩 SHALL 视为异常：压缩后首轮 SHALL 重读该文件并重跑 `dispatch`，SHALL NOT 以压缩摘要中的路由值充当快照。快照优先、三档回退与子代理 `ROUTE-ACK` 自证红线 SHALL 保留。

#### Scenario: 阶段首读

- **WHEN** 执行阶段开始或压缩后首轮
- **THEN** 读取一次 `refs/routing.md`，并据映射与覆盖解析执行侧路由

#### Scenario: 快照缺失先重建

- **WHEN** `routing.md` 缺失或与当前阶段不符
- **THEN** 先以 `--write-snapshot` 重建并跑 `dispatch` 校验，重建完成前不派发

#### Scenario: 每批只跑脚本

- **WHEN** 同一阶段内连续派发且路由未变
- **THEN** 每批只运行 `dispatch`，不重复读取 `routing.md`，不手工拼写 `provider`/`model`

#### Scenario: 红线不因瘦身丢失

- **WHEN** 检查入口正文与执行侧 refs
- **THEN** 显式路由、快照优先、三档回退、`ROUTE-ACK`/`ROUTE-MISMATCH` 自证仍完整可读
