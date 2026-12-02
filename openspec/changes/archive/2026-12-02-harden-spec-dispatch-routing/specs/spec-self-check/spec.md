# Spec Delta

## MODIFIED Requirements

### Requirement: 分步自检入口

系统 SHALL 在 `tools/spec-check/` 提供七个按步骤分开的只读入口：`preflight-plan`、`preflight-flow`、`preflight-apply`、`preflight-done`、`route-check`、`dispatch`、`recover`；SHALL NOT 以单一 `--stage` 开关合并四个步骤；入口 SHALL 由共享 `lib/` 解析、各自只承担本步骤的检查与 `VERDICT`。`dispatch` SHALL 从路由快照输出本轮派发的 `provider`/`model`、可复制 `args=` 与只含路由键和快照路径的提示首行，并在快照缺失、键缺失或快照与映射过期（快照 `source` 非 `--model`）时分别报告 `unchecked`、`mismatch`、`mismatch`；快照 `source=--model` SHALL NOT 判为过期。

#### Scenario: 四步各一入口

- **WHEN** 调用任一 spec-* skill 的开工/接续/收尾检查
- **THEN** 只运行该步骤对应的一个入口命令，不切换其他步骤的入口

#### Scenario: 不设 stage 开关

- **WHEN** 检查任一入口的参数
- **THEN** 不存在 `--stage` 或等价的跨步骤开关；`route-check`、`dispatch` 与 `recover` 是横切入口

#### Scenario: 共享解析不成为用户入口

- **WHEN** 查看 `tools/spec-check/lib/`
- **THEN** 其中只有被入口 import 的纯解析函数，没有可独立调用的 CLI

#### Scenario: 派发参数单一来源

- **WHEN** 执行侧准备派发任务子代理
- **THEN** 运行 `dispatch` 并原样复制其 `args=`，不手抄或省略 `provider`/`model`

#### Scenario: dispatch 报表有界

- **WHEN** 运行 `dispatch`
- **THEN** 报告不超过 12 行，末行为 `VERDICT ready|mismatch|unchecked` 并以退出码 0/1/2 对应
