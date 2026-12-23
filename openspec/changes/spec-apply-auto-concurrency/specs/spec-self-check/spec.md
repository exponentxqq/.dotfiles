# Spec Delta

## MODIFIED Requirements

### Requirement: 恢复摘要与当前组提取

`recover` SHALL 输出 `SEGMENT`、tasks 勾选、就绪窗口（`WINDOW`/`TASK`/`DEFER` 行，legacy 为当前最小组的 `GROUP` 行）、登记簿 v4 active/stalled（在途波含 `received` 标记）、路由快照、两材料落档副本、worktree 匹配与 git 事实；`preflight-apply`/`recover` SHALL 从 `/tmp/spec-flow/<change>/` 读登记簿并以就绪窗口任务行（有行数与字符上限）输出，`parse=partial` 时 SHALL 要求回读 `tasks.md`；缺/非法 `范围：` SHALL 报 `!SCOPE` 不入自动窗口；legacy 登记簿 SHALL 明示且不臆测 active；在途波 SHALL 输出 active 态并提示先收口。只读快照摘要 SHALL 区分形态：池形态以 `apply=pool(<已配置档列表>)` 摘要、扁平形态保持既有单路由值显示；登记簿 v4.1 行的 `tier` 字段 SHALL 原样透出供恢复核对。

#### Scenario: 池快照摘要

- **WHEN** 快照为池形态且入口为只读模式
- **THEN** 摘要行显示 `apply=pool(light,standard,heavy)` 形态与档列表，不逐档展开路由值

#### Scenario: 恢复段判定

- **WHEN** 变更未落档、已落档未完成、已归档或任务全勾
- **THEN** `SEGMENT` 分别为 `plan`、`apply`、`done`、`done`

#### Scenario: 当前组提取

- **WHEN** `tasks.md` 任务行携带 `范围：` 字段且无在途 active 登记行
- **THEN** 报告输出 `WINDOW`/`TASK`/`DEFER` 行（含验证句续行，有界折叠），并标注 `source=tasks.md parse=ok`；legacy 变更（全无 `范围：`）输出原当前组 `GROUP`/`TASK` 行

#### Scenario: 在途波提示收口

- **WHEN** 登记簿存在 active 登记行（波次未收口）
- **THEN** 报告输出 `WINDOW active=<n> received=<m>` 与在途态 `NEXT`，提示先收口再派下一波；已回执未回填的 active 行提示 lead 先核对回填

#### Scenario: 解析不完整

- **WHEN** `tasks.md` 分组或任务行无法可靠解析
- **THEN** 报告 `parse=partial`，技能必须回读 `tasks.md`，不得只凭报告派发

#### Scenario: legacy 登记簿

- **WHEN** `progress.md` 无可识别的 v4 行
- **THEN** 报告 `format=legacy` 且不推断 active/stalled，技能按 v3 人工读取

#### Scenario: 缺范围不猜

- **WHEN** 未勾选任务行缺 `范围：` 或取值非法
- **THEN** 报告 `!SCOPE missing <ids>`，该任务不入自动窗口，技能人工补范围后入窗，不猜写范围
