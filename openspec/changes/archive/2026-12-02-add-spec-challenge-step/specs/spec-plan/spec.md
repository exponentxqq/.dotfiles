# Spec Delta

## ADDED Requirements

### Requirement: 阶段 1.72 方案质疑线

阶段 1.7 回执核对通过后、阶段 1.75 之前，spec-plan SHALL 沿 1.7 三档分降执行方案质疑：L2/L1 SHALL 按 `challenge` 路由派 fresh 具名子代理，以最强反对者视角攻击已定型方案，产出 `challenge.md`——攻击点 SHALL 含论点、证据（file:line 或可复现命令）、严重度（翻案级/修正级/记录级）与结论，无证据 SHALL NOT 列为翻案级/修正级；结论附录 SHALL 由主会话追加进 `code-design.md`。翻案级 SHALL 上浮用户、并入落档分歧点提问，修正级 SHALL 并入落档工件，SHALL NOT 自行改方案或重开收敛；L0 SHALL 豁免派遣并留一行断言，未触发或降档 SHALL 留痕。质疑只读，SHALL NOT 修改规划材料、项目文件或 openspec 工件；派发失败 SHALL 重派一次，仍失败如实报告，不静默跳过。

#### Scenario: 独立派发与路由自证

- **WHEN** 阶段 1.7 回执核对通过且档位为 L2/L1
- **THEN** 主会话按 `challenge` 路由派 fresh 具名子代理，提示含路由键与映射文件路径，子代理回执首行 ROUTE-ACK（或失配时 ROUTE-MISMATCH 并停手上行）

#### Scenario: 翻案级上浮用户裁决

- **WHEN** 质疑报告存在翻案级攻击点
- **THEN** 主会话即时代问用户（翻案级上浮即暂停推进，用户裁决后才进 1.75），用户裁决前不自行改方案、不重开收敛

#### Scenario: 修正级并入落档

- **WHEN** 质疑报告存在成立的修正级攻击点
- **THEN** 主会话在 code-design.md 附录记录，并在落档 design.md、tasks.md 与相关 spec delta 逐条并入

#### Scenario: L0 豁免 inline 断言

- **WHEN** 触达面命中 L0（单文件、无接口变更、无逻辑分支变化）
- **THEN** 不派发质疑子代理，code-design.md 追加一行「1.72 L0 豁免：<判据事实>」；发现涉接口或多文件时升 L1/L2

#### Scenario: 未触发或降档留痕

- **WHEN** 质疑命中 L0、降档或用户书面豁免
- **THEN** 附录记录档位、判据事实、路由与回退（如有），供执行侧与接续恢复审计

## MODIFIED Requirements

### Requirement: 阶段级模型路由（规划键·恒适用）

spec-plan SHALL 从共用映射文件读取规划阶段路由（`lineA`、`lineB`、`panel`、`design`、`challenge` 依次对应 A 线、B 线、复算线、设计线、质疑线）并在派发时应用；每条路由 SHALL 支持可选 `fallback`；映射为空 SHALL 沿用会话模型；命令参数 SHALL 能覆盖主路由。规划键对全部派发恒适用——具名子代理与 Team 成员同为子代理派发，`lineA`/`lineB` SHALL 按映射应用，无编排例外；串行单线 SHALL NOT 消费规划键；显式 `--model` 覆盖 SHALL 直接应用。执行键 `apply`、`vision`、`engine`/`parallelism` SHALL 由 spec-apply 消费，`verify` 由 spec-done 复用。

#### Scenario: 映射指定规划阶段模型

- **WHEN** 映射文件为 lineA 或 design 指定模型路由
- **THEN** 对应阶段子代理使用该模型，且该路由必须已在允许列表中

#### Scenario: 映射为空

- **WHEN** 映射文件未指定规划阶段模型
- **THEN** 派发的子代理沿用会话模型

#### Scenario: 显式覆盖不丢弃

- **WHEN** 用户以 `--model lineA|lineB` 显式覆盖某线模型
- **THEN** 该线直接应用该路由，不因编排改道、不静默丢弃

#### Scenario: 规划键无编排例外

- **WHEN** 并行编排以具名子代理或 Team 模式成员派发规划线
- **THEN** `lineA`/`lineB` 均按映射应用；Team 模式仅追加共享任务板能力，不改变路由适用性

#### Scenario: 质疑线按 challenge 键派发

- **WHEN** 进入阶段 1.72 且档位为 L2/L1
- **THEN** 质疑子代理按映射文件 `challenge` 键派发；未被 `--model challenge` 覆盖时使用该键主路由与 fallback
