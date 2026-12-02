# Spec Delta

## MODIFIED Requirements

### Requirement: 固定工作流入口

系统 SHALL 提供全局 skill `spec-workflow` 与命令 `/spec-flow` 作为统一编排入口;命令 SHALL 接受需求描述、接续名、并行开关、模式、引擎与模型覆盖。编排 SHALL 四段委托:规划阶段(1→2)委托 skill `spec-plan` 完成至落档提交;执行半程(衔接完成后)委托 skill `spec-apply`;终末半程(验证归档与收尾闭环)由 skill `spec-done` 承载;本 skill 保留全流程编排、衔接与恢复路由。需求描述、并行开关与规划键模型覆盖 SHALL 原样转发,已预置项不重问,未给选项 SHALL 在对应阶段开始前询问,SHALL NOT 自行假设。规划半程 SHALL 含阶段 1.75 界面演示 gate(条件触发,判定与产物规范以 skill `ui-demo` 为唯一权威源);界面演示产物 `demos/` 随落档提交入变更目录,执行期只读、不参与组段终形态化。规划半程 SHALL 于 1.7 后、1.75 前含阶段 1.72 方案质疑线,翻案级结论上浮用户裁决。

#### Scenario: 以需求描述新建流程

- **WHEN** 用户调用 `/spec-flow 给登录页加验证码`
- **THEN** 以该需求启动,先由 spec-plan 完成规划至落档提交,在需要时询问未给出的选项

#### Scenario: 未预置执行模式

- **WHEN** 调用命令时未携带执行模式参数
- **THEN** 流程在落档完成后的衔接点询问执行模式,而不是自行选择

#### Scenario: 规划参数转发

- **WHEN** 调用携带 `--parallel` 与规划键 `--model`
- **THEN** 参数原样转发给 spec-plan,规划按预置编排与路由执行,不重问

#### Scenario: 阶段 1.75 条件触发

- **WHEN** 规划半程的需求涉及界面设计且无设计依据
- **THEN** spec-plan 在阶段 1.7 后、落档前执行界面演示 gate,演示产物随落档复制入变更目录 demos/;未命中时落档不含 demos/ 且草案留未触发事实

#### Scenario: 阶段 1.72 方案质疑

- **WHEN** 规划半程进入阶段 1.7 回执核对之后
- **THEN** spec-plan 按档位派发阶段 1.72 方案质疑线,翻案级结论上浮用户裁决,结论附录随 code-design.md 落档

### Requirement: 阶段级模型路由

编排层 SHALL 以共用映射文件 `dsh/spec-workflow.yaml` 为唯一路由配置源,键的消费分工 SHALL 为:规划键(`lineA`、`lineB`、`panel`、`design`、`challenge`)由 `spec-plan` 消费;执行键 `apply`、能力键 `vision` 与 `engine`/`parallelism` 由 `spec-apply` 消费;`verify` 由 `spec-done` 复用。每条路由 SHALL 支持可选 `fallback`;映射为空 SHALL 沿用会话模型;命令参数 SHALL 能覆盖主路由,命令中的规划键覆盖 SHALL 被原样转发;主会话阶段(衔接与编排)的模型由用户切换,编排层仅提示。

#### Scenario: 映射指定阶段模型

- **WHEN** 映射文件为任一半程键指定模型路由
- **THEN** 对应半程消费方按分工应用该路由,且该路由必须已在允许列表中

#### Scenario: 规划键覆盖被转发

- **WHEN** 命令携带规划键的 `--model` 覆盖
- **THEN** 编排层不消费该键,原样转发给 spec-plan

#### Scenario: 映射为空

- **WHEN** 映射文件未指定某阶段模型
- **THEN** 对应派发沿用会话模型

#### Scenario: challenge 键由 spec-plan 消费

- **WHEN** 映射文件为 `challenge` 指定路由
- **THEN** spec-plan 在阶段 1.72 派发质疑子代理时应用该路由,且该路由必须已在允许列表中
