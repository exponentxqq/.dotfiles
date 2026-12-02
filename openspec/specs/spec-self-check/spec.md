# spec-self-check Specification

## Purpose

为 spec-* 工作流提供分步骤、只读、可测试的自检脚本：把 OpenSpec 根、git 事实、能力、路由、工件与恢复事实变成确定性报告，决策与红线仍由 skill 承担。

## Requirements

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

#### Scenario: 两道比对

- **WHEN** 映射与 `--model` 覆盖已确定且授权面可解析
- **THEN** 逐键输出映射路由是否同时在会话授权面与 profile 白名单内

#### Scenario: 授权面缺失

- **WHEN** 未提供 `--authorized-stdin` 或明确传 `--no-authorized`
- **THEN** 仅完成 profile 白名单静态核对，输出 `ok-static` 与 `!AUTH unchecked`，技能须留痕并依赖派发错误与三档回退

#### Scenario: 授权输入不可解析

- **WHEN** `--authorized-stdin` 的内容无法解析出任何 `provider/model`
- **THEN** 以 exit 2 报告 `authorized-unparsed`，不回退为静默通过

#### Scenario: 图片能力

- **WHEN** 传入 `--image-key vision`
- **THEN** 报告该键路由的 `image=yes|no|unknown` 与来源（profile 显式声明或内置 pi-ai 数据）

#### Scenario: 快照路由也在白名单

- **WHEN** 传入 `--snapshot /tmp/spec-flow/<change>/routing.md`
- **THEN** 快照中的非 `inherit` 路由同样参与白名单核对

### Requirement: 恢复摘要与当前组提取

`recover` SHALL 输出 `SEGMENT`、tasks 勾选与当前组、登记簿 v4 active/stalled、路由快照、两材料落档副本、worktree 匹配与 git 事实；`preflight-apply`/`recover` SHALL 输出当前最小编号未完成组的组标题与本组未勾选任务原文（有行数与字符上限），`parse=partial` 时 SHALL 要求回读 `tasks.md`；legacy 登记簿 SHALL 明示且不臆测 active。

#### Scenario: 恢复段判定

- **WHEN** 变更未落档、已落档未完成、已归档或任务全勾
- **THEN** `SEGMENT` 分别为 `plan`、`apply`、`done`、`done`

#### Scenario: 当前组提取

- **WHEN** `tasks.md` 存在最小编号未完成组
- **THEN** 报告输出该组标题与本组未勾选任务原文（含验证句续行），并标注 `source=tasks.md parse=ok`

#### Scenario: 解析不完整

- **WHEN** `tasks.md` 分组或任务行无法可靠解析
- **THEN** 报告 `parse=partial`，技能必须回读 `tasks.md`，不得只凭报告派发

#### Scenario: legacy 登记簿

- **WHEN** `progress.md` 无可识别的 v4 行
- **THEN** 报告 `format=legacy` 且不推断 active/stalled，技能按 v3 人工读取

### Requirement: 快照生成与只读边界

`preflight-apply`/`recover` SHALL 默认只读；仅显式 `--write-snapshot` 时 SHALL 由映射 + `--model` 覆盖派生并写入 `/tmp/spec-flow/<change>/routing.md`，SHALL 拒绝该前缀之外的路径；写后 SHALL 支持 `route-check --snapshot` 校验，重写 SHALL 保留并追加 history。

#### Scenario: 默认只读

- **WHEN** 未传 `--write-snapshot`
- **THEN** 脚本报告现有快照键值或不存在的状态，不创建或修改任何文件

#### Scenario: 显式写快照

- **WHEN** 传入 `--write-snapshot` 且目标位于 `/tmp/spec-flow/<change>/`
- **THEN** 写入含 `apply`/`apply_fallback`/`vision`/`verify`/`engine`/`parallelism`/`source`/`written` 的快照，并在重写时追加 history

#### Scenario: 越界拒绝

- **WHEN** `--write-snapshot` 解析出的路径不在 `/tmp/spec-flow/<change>/` 前缀内
- **THEN** 以 exit 2 拒绝写入，不产生任何文件

#### Scenario: 写后校验

- **WHEN** 快照写入完成
- **THEN** `route-check --snapshot` 能核对其中路由是否可派发，失配以非 0 退出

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
