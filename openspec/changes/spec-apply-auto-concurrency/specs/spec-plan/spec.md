# Spec Delta

## MODIFIED Requirements

### Requirement: 落档工件与执行批次契约

spec-plan SHALL 通过 OpenSpec 变更工件落档（proposal、specs、design、tasks 四件套）；落档输入 SHALL 含代码设计草案（第 5 材料）；design SHALL 继承其深度并逐项断言核对通过；tasks SHALL 按编号分组表达审核/提交批次——step 模式按组序执行、auto 模式按就绪窗口跨组并发（不限定执行顺序），分组兼顾用户审核节奏；每任务 SHALL 携带可核验验证说明、机器可读写范围 `范围：<仓内相对路径,逗号分隔>`（零写仓写 `范围：无`）并引用触达面条目编号；落档校验通过后才交付执行。落档 SHALL 把规划材料副本（code-design、diff-matrix；串行 decisions）复制入变更目录随工件提交并执行含副本存在性的机械校验；落档副本为执行期维护与接续恢复的权威。落档展示摘要含触达仓清单。阶段 1.75 界面演示已触发 SHALL 整目录复制演示产物入变更目录 `demos/` 并入机械校验，未触发在代码设计草案留未触发判定。

#### Scenario: 分组内任务并行执行

- **WHEN** 某编号分组含多个相互独立的任务
- **THEN** 并行执行该分组内任务

#### Scenario: 分组间串行

- **WHEN** step-task 或 step-group 模式下前一分组任务尚未全部完成
- **THEN** 后续分组任务不开始执行（组序即执行顺序）

#### Scenario: 跨组就绪窗口并发

- **WHEN** auto 模式下不同分组任务的写范围（`范围：`）互不重叠
- **THEN** 执行侧可跨组并发派发，组序不限定执行顺序（冲突任务由就绪窗口自动延后）

#### Scenario: 组内单任务合法

- **WHEN** 某任务与其余任务存在依赖或写冲突而单独成组
- **THEN** 该组以单任务成组，不被强制拆分或合并

#### Scenario: design 继承设计草案深度

- **WHEN** 落档生成 design 工件
- **THEN** design 承载设计草案的触达面、接口、决策与逐组要点，核对通过后校验

#### Scenario: 任务引用触达面条目

- **WHEN** tasks 写入某任务描述
- **THEN** 该任务引用其触达文件所属的触达面条目编号并携带 `范围：` 字段（写多文件时逐文件列举、精确到文件粒度，避免目录级范围把可并发任务误判冲突），使「组内不写同一文件」与跨组写范围冲突均可机械核对

#### Scenario: 落档含规划材料

- **WHEN** 落档提交完成
- **THEN** 变更目录含 code-design.md 与 diff-matrix.md（串行为 decisions.md），随工件入库

#### Scenario: 落档校验断言材料存在

- **WHEN** 落档校验步执行
- **THEN** 先断言 code-design.md 与 diff-matrix.md（串行 decisions.md）在变更目录（test -f），缺失回复制步补齐，再跑 openspec validate --strict

#### Scenario: 执行期维护落档副本

- **WHEN** 执行期对 code-design.md 做组段终形态化或追加留痕
- **THEN** 写变更目录内的落档副本，更新随批次提交，不再维护 /tmp 侧原件

#### Scenario: 落档摘要含触达仓清单

- **WHEN** 落档展示摘要输出
- **THEN** 摘要含触达仓清单（根仓工件/各代码子仓），供执行侧衔接点执行环境决策与多仓分立提交按仓展开

#### Scenario: 落档复制界面演示产物

- **WHEN** 阶段 1.75 界面演示已触发且用户已确认
- **THEN** 落档把易失区 demos/ 整目录复制入变更目录（目录存在且非空随机械校验断言），随工件提交；未触发时变更目录不建 demos/
