# Spec Delta

## ADDED Requirements

### Requirement: 执行入口自检与批量任务提取

spec-apply SHALL 以 `preflight-apply` 校验四件套、tasks 勾选与当前组、两材料落档副本、执行环境块、路由快照与登记簿；接续时 SHALL 以 `recover` 重建事实并按其 `SEGMENT` 继续；SHALL 使用脚本输出的当前组任务行派发，`parse=partial` 时 SHALL 回读 `tasks.md`；脚本输出 SHALL NOT 替代 `tasks.md` 的权威地位。

#### Scenario: 入口校验

- **WHEN** spec-apply 独立进入或由 spec-workflow 委托进入
- **THEN** 先运行 `preflight-apply`，按 `VERDICT` 决定继续、指回规划或走失败处置

#### Scenario: 接续恢复

- **WHEN** 接续未完成变更或压缩后继续
- **THEN** 以 `recover` 输出重建进度与路由，不重读 `tasks.md`/`progress.md` 全文

#### Scenario: 当前组提取

- **WHEN** 进入某批次派发
- **THEN** 使用脚本输出的组标题与本组未勾选任务原文构造提示，不凭会话记忆拼任务

#### Scenario: 解析不完整

- **WHEN** 报告 `parse=partial` 或当前组缺失
- **THEN** 回读 `tasks.md` 并如实标注，不得只凭报告派发

#### Scenario: 脚本不可用

- **WHEN** 自检脚本缺失或报告 exit 2
- **THEN** 回退原人工入口检查并在留痕注明「脚本未校验」

### Requirement: 执行路由资料的按需加载

spec-apply SHALL 在阶段开始（含压缩后首轮）读取一次 `refs/routing.md`；之后派发前 SHALL 只跑 `route-check --snapshot`，快照缺失时 SHALL 先以 `--write-snapshot` 重建；仅路由报错、改道、读图或快照与阶段不符时 SHALL 回读该文件；快照优先、三档回退与子代理 `ROUTE-ACK` 自证红线 SHALL 保留。

#### Scenario: 阶段首读

- **WHEN** 执行阶段开始或压缩后首轮
- **THEN** 读取一次 `refs/routing.md`，并据映射与覆盖解析执行侧路由

#### Scenario: 快照缺失先重建

- **WHEN** `routing.md` 缺失或与当前阶段不符
- **THEN** 先以 `--write-snapshot` 重建并校验，重建完成前不派发

#### Scenario: 每批只跑脚本

- **WHEN** 同一阶段内连续派发且路由未变
- **THEN** 每批只运行 `route-check --snapshot`，不重复读取 `routing.md`

#### Scenario: 红线不因瘦身丢失

- **WHEN** 检查入口正文与执行侧 refs
- **THEN** 显式路由、快照优先、三档回退、`ROUTE-ACK`/`ROUTE-MISMATCH` 自证仍完整可读

