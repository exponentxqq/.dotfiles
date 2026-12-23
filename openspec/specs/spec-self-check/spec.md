# spec-self-check Specification

## Purpose

为 spec-* 工作流提供分步骤、只读、可测试的自检脚本：把 OpenSpec 根、git 事实、能力、路由、工件与恢复事实变成确定性报告，决策与红线仍由 skill 承担。

## Requirements

### Requirement: 分步自检入口

系统 SHALL 在 `tools/spec-check/` 提供七个按步骤分开的只读入口：`preflight-plan`、`preflight-flow`、`preflight-apply`、`preflight-done`、`route-check`、`dispatch`、`recover`；SHALL NOT 以单一 `--stage` 开关合并四个步骤；入口 SHALL 由共享 `lib/` 解析、各自只承担本步骤的检查与 `VERDICT`。`dispatch` SHALL 从路由快照输出本轮派发的 `provider`/`model`、可复制 `args=` 与只含路由键和快照路径的提示首行，并在快照缺失、键缺失或快照与映射过期时分别报告 `unchecked`、`mismatch`、`mismatch`；快照 `source=--model` 且覆盖键含 `apply` SHALL NOT 判过期（仅他键覆盖仍按映射判定）。`dispatch` SHALL 支持 `--tier`（池快照必填），池档契约见「dispatch 池档取参与池成员过期判定」。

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

### Requirement: 报告与退出码契约

脚本 SHALL 输出行式报告：固定段名、`key=value`、问题行以 `!` 开头、末行 `VERDICT`、列表超限截断，SHALL NOT 打印文件全文；退出码 SHALL 为 `0`（通过）、`1`（确定问题）、`2`（无法评估），且 `unchecked` 与 `parse-error` SHALL NOT 被视为通过。

#### Scenario: 三类退出码

- **WHEN** 自检分别命中通过、确定问题、无法评估
- **THEN** 脚本分别以 `0`、`1`、`2` 退出，并在末行给出对应 `VERDICT`

#### Scenario: 报告有界

- **WHEN** 被检查文件很大（如 14KB 的 `tasks.md`）
- **THEN** 报告只包含摘要行与受上限约束的列表，不包含文件全文

#### Scenario: unchecked 不等于通过

- **WHEN** 报告为 `unchecked` 或 `parse-error`
- **THEN** 技能不得据此判定通过，必须走人工兜底并留痕

### Requirement: 混合路由授权

`route-check` SHALL 同时核对映射（含 `fallback` 与 `--model` 覆盖）⊆ 会话授权面（经 `--authorized-stdin` 传入 `list_subagent_models` 输出）与 ⊆ profile `allowedModels`；授权面不可用时 SHALL 显式降级为 `ok-static` 并留痕，SHALL NOT 静默视为已核对；SHALL 支持 `--image-key` 报告图片能力与来源。

池形态映射 SHALL 全量核对（各档主路由 ∪ 各档 fallback 逐项参与两道比对与 provider 清点）。`--model apply=<p/m>` 覆盖池映射时 SHALL 只输出单条 `apply` 路由（无池档项）；扁平映射下 `--model apply=` 的输出 SHALL 与既有行为一致（含映射 fallback 项）。`--image-key` SHALL 接受扁平键与池档键（`apply.<档>`）；池形态映射下裸 `--image-key apply` SHALL 报参数错误并列出可用池档键。

#### Scenario: 两道比对

- **WHEN** 映射与 `--model` 覆盖已确定且授权面可解析
- **THEN** 逐键输出映射路由是否同时在会话授权面与 profile 白名单内

#### Scenario: 池全量核对

- **WHEN** 映射 apply 为池形态且授权面可解析
- **THEN** 逐档输出各档主路由与 fallback 的核对结果，池任一成员缺白名单/授权即 `mismatch`

#### Scenario: 整池扁平只出单条

- **WHEN** 对池形态映射传入 `--model apply=<p/m>`
- **THEN** 路由核对只输出单条 `key=apply` 的 `--model` 覆盖项；对扁平映射传同样参数时输出保持既有形状

#### Scenario: 授权面缺失

- **WHEN** 未提供 `--authorized-stdin` 或明确传 `--no-authorized`
- **THEN** 仅完成 profile 白名单静态核对，输出 `ok-static` 与 `!AUTH unchecked`，技能须留痕并依赖派发错误与三档回退

#### Scenario: 授权输入不可解析

- **WHEN** `--authorized-stdin` 的内容无法解析出任何 `provider/model`
- **THEN** 以 exit 2 报告 `authorized-unparsed`，不回退为静默通过

#### Scenario: 图片能力

- **WHEN** 传入 `--image-key vision` 或 `--image-key apply.<档>`
- **THEN** 报告该键路由的 `image=yes|no|unknown` 与来源（profile 显式声明或内置 pi-ai 数据）

#### Scenario: 快照路由也在白名单

- **WHEN** 传入 `--snapshot /tmp/spec-flow/<change>/routing.md`
- **THEN** 快照中的非 `inherit` 路由同样参与白名单核对

### Requirement: 恢复摘要与当前组提取

`recover` SHALL 输出 `SEGMENT`、tasks 勾选、就绪窗口（`WINDOW`/`TASK`/`DEFER`，legacy 回退 `GROUP`/`TASK`）、登记簿 v4 active/stalled（在途波含 `received=<m>`）、路由快照、两材料落档副本、worktree 匹配与 git 事实；`preflight-apply`/`recover` SHALL 从 `/tmp/spec-flow/<change>/` 读登记簿并输出就绪窗口任务行（有行数/字符上限），`parse=partial` 时 SHALL 要求回读 `tasks.md`；缺/非法 `范围：` SHALL 报 `!SCOPE` 不入窗；legacy 登记簿 SHALL 明示且不臆测 active；在途波 SHALL 输出 active 态并提示核对回填再收口。只读快照摘要 SHALL 区分形态：池形态以 `apply=pool(<已配置档列表>)` 摘要、扁平形态保持既有单路由值显示；登记簿 v4.1 行的 `tier` 字段 SHALL 原样透出供恢复核对。

#### Scenario: 池快照摘要

- **WHEN** 快照为池形态且入口为只读模式
- **THEN** 摘要行显示 `apply=pool(light,standard,heavy)` 形态与档列表，不逐档展开路由值

#### Scenario: 恢复段判定

- **WHEN** 变更未落档、已落档未完成、已归档或任务全勾
- **THEN** `SEGMENT` 分别为 `plan`、`apply`、`done`、`done`

#### Scenario: 当前组提取

- **WHEN** `tasks.md` 任务行携带 `范围：` 字段且无在途 active 登记行
- **THEN** 报告输出 `WINDOW`/`TASK`/`DEFER` 行（`WINDOW active=0 tasks=<k> ids=<…> parallel=<p>`，含验证句续行、有界折叠）；legacy 变更（全无 `范围：`）回退输出 `GROUP`/`TASK` 行

#### Scenario: 在途波提示收口

- **WHEN** 登记簿存在 active 登记行（波次未收口）
- **THEN** 报告输出 `WINDOW active=<n> received=<m>`（`received=<m>` 为已收 `src=receipt` 回执条数）与在途态 `NEXT`（等回执收口、不派下一波；先 `grep state=active` 核对回填再判），lead 先核对回填再收口

#### Scenario: 解析不完整

- **WHEN** `tasks.md` 分组或任务行无法可靠解析
- **THEN** 报告 `parse=partial`，技能必须回读 `tasks.md`，不得只凭报告派发

#### Scenario: legacy 登记簿

- **WHEN** `progress.md` 无可识别的 v4 行
- **THEN** 报告 `registry=legacy` 且不推断 active/stalled，技能按 v3 人工读取

#### Scenario: 缺范围不猜

- **WHEN** 未勾选任务行缺 `范围：` 或取值非法
- **THEN** 报告 `!SCOPE missing <ids>`，该任务不入自动窗口，技能人工补范围后入窗，不猜写范围

### Requirement: 快照生成与只读边界

`preflight-apply`/`recover` SHALL 默认只读；仅显式 `--write-snapshot` 时 SHALL 由映射 + `--model` 覆盖派生并写入 `/tmp/spec-flow/<change>/routing.md`，SHALL 拒绝该前缀之外的路径；写后 SHALL 支持 `route-check --snapshot` 校验，重写 SHALL 保留并追加 history。

池形态映射派生 SHALL 逐档写池键（含各档 fallback 或 `none`）；`--model apply=` 覆盖 SHALL 写扁平快照（无池键）；派生 SHALL 在 meta 记录被覆盖键列表；写入遇混合形态（扁平键与池键并存）SHALL 拒绝且不落文件；形态切换重写 SHALL 追加形态切换 history。

#### Scenario: 默认只读

- **WHEN** 未传 `--write-snapshot`
- **THEN** 脚本报告现有快照键值或不存在的状态，不创建或修改任何文件

#### Scenario: 显式写快照

- **WHEN** 传入 `--write-snapshot` 且目标位于 `/tmp/spec-flow/<change>/`
- **THEN** 写入含池键（或扁平键）、`vision`/`verify`/`engine`/`parallelism`/`source`/`written` 的快照，并在重写时追加 history

#### Scenario: 越界拒绝

- **WHEN** `--write-snapshot` 解析出的路径不在 `/tmp/spec-flow/<change>/` 前缀内
- **THEN** 以 exit 2 拒绝写入，不产生任何文件

#### Scenario: 写后校验

- **WHEN** 快照写入完成
- **THEN** `route-check --snapshot` 能核对其中路由是否可派发，失配以非 0 退出

#### Scenario: 整池扁平派生

- **WHEN** 池形态映射下传入 `--model apply=<p/m>` 写快照
- **THEN** 快照为扁平形态且 history 记录形态切换

#### Scenario: 混合形态写入拒绝

- **WHEN** 待写快照同时含扁平 `apply` 键与任一池键
- **THEN** 以 exit 2 拒绝写入且不落文件，报告混合形态

### Requirement: 自检不可用与降级

当所需 CLI（`openspec`/`git`）、skills root 或 YAML 形状不可用时，脚本 SHALL 以 exit 2 与明确 `VERDICT` 失败，SHALL NOT 静默通过；技能 SHALL 保留人工兜底并在留痕中注明「脚本未校验」。

#### Scenario: CLI 缺失

- **WHEN** `openspec` 或 `git` 不在 PATH
- **THEN** 报告对应 `unchecked` 并以 exit 2 退出，不伪造通过

#### Scenario: YAML 形状漂移

- **WHEN** 映射文件或 profile 白名单出现解析器不认识的形状
- **THEN** 报告 `parse-error` 与出错位置，以 exit 2 退出，不静默跳过

#### Scenario: 技能降级留痕

- **WHEN** 技能收到 exit 2 或 `unchecked`
- **THEN** 执行原人工检查项，并在阶段摘要或留痕中注明脚本未校验

### Requirement: 测试与零依赖

`tools/spec-check/` SHALL 仅依赖 Node 标准库，SHALL 随包提供单测与 `/tmp` 集成演练；测试 SHALL 覆盖解析、混合授权、退出码、快照写边界与真实映射/profile 形状守卫。

#### Scenario: 零依赖运行

- **WHEN** 在未安装任何 npm 包的环境执行入口
- **THEN** 脚本可直接运行，不需要 `node_modules` 或构建步骤

#### Scenario: 测试覆盖

- **WHEN** 运行 `node --test tools/spec-check/test`
- **THEN** 单测与集成演练覆盖本能力全部 Requirement 的关键分支

#### Scenario: 真实文件守卫

- **WHEN** `dsh/spec-workflow.yaml` 或 `dsh/profiles/web/cordis.patch.yml` 的形状变化导致解析失败
- **THEN** 守卫测试先失败，提示需更新解析器或文档

### Requirement: dispatch 池档取参与池成员过期判定

`dispatch` 在池形态快照下 SHALL 以 `--key apply --tier <档>` 取参：缺 `--tier`（提示可用档位）、非法档名、非池快照传 `--tier`、非 `apply` 键传 `--tier`、直接以 `--key apply_<档>` 取参均 SHALL 报参数错误（exit 2）；目标档键缺失 SHALL 报 `mismatch`（exit 1）。池路由过期判定 SHALL 按池成员：快照路由 ∈ 映射池（各档主路由 ∪ 各档 fallback）即不过期；池外路由或快照与映射形态不一致（池↔扁平；`source=--model` 且覆盖键含 `apply` 的扁平快照除外）SHALL 报 `mismatch`；混合形态快照（扁平键与池键并存）SHALL 报无法评估（exit 2）。池形态输出 SHALL 含 `tier=<档>` 行与提示首行 `路由键=apply/<档>`；扁平输出 SHALL 保持既有形状。

#### Scenario: 池快照按档取参

- **WHEN** 快照为池形态且以 `--key apply --tier <档>` 取参
- **THEN** 输出该档路由的 `args=`、`tier=<档>` 行与提示首行 `路由键=apply/<档>`

#### Scenario: 池快照缺档位参数被拒

- **WHEN** 池形态快照下未传 `--tier`、传入非法档名、非池快照传 `--tier`，或直接 `--key apply_<档>`
- **THEN** 以 exit 2 报参数错误并给出正确用法，不自行取默认档

#### Scenario: 池成员过期判定

- **WHEN** 池形态快照的某档路由被逐档回退改写后仍在映射池内
- **THEN** 取参判 `ready` 不报过期；路由不在池内或快照与映射形态不一致时（显式整池扁平除外）报 `mismatch`

#### Scenario: 仅其他键覆盖的扁平快照仍判过期

- **WHEN** 扁平快照 `source=--model` 但覆盖键列表不含 `apply`（如仅 `vision` 覆盖），且映射已改池形态
- **THEN** 取参仍按映射判过期并报 `mismatch`，提示重建快照，不得作为已扁平快照放行

#### Scenario: 混合形态快照被拒

- **WHEN** 快照同时含扁平 `apply` 键与任一 `apply_<档>` 键
- **THEN** 以 exit 2 报无法评估，不输出派发参数，提示重建快照
