# Spec Delta

## ADDED Requirements

### Requirement: 规划开工自检脚本

spec-plan SHALL 在开工时以 `tools/spec-check/bin/preflight-plan.mjs` 采集 OpenSpec 根、git 事实与所需 skill 存在性，并按其 `VERDICT` 表处置；派发前 SHALL 以 `route-check` 完成混合授权核对；脚本不可用（exit 2 或缺失）时 SHALL 回退到原人工检查项并留痕，SHALL NOT 视为通过。

#### Scenario: 开工自检

- **WHEN** spec-plan 被独立调用或被 spec-workflow 委托进入
- **THEN** 先运行 `preflight-plan`，按 `VERDICT` 与 `!` 行决定继续、问用户或走失败处置

#### Scenario: 能力缺失

- **WHEN** 报告 `skills-missing` 或缺 `openspec-propose`/`grill-me`/`openspec-explore`
- **THEN** 按既有失败处置顺序修复；`grill-me` 可降级但须如实告知，`openspec-explore` 不得静默降级

#### Scenario: 脚本不可用

- **WHEN** 自检脚本缺失、`openspec` 不可用或报告 exit 2
- **THEN** 回退执行原五项人工检查，并在阶段摘要注明「脚本未校验」

#### Scenario: 路由双比对

- **WHEN** 规划线/复算线/设计线派发前
- **THEN** 以 `route-check`（含会话授权面与 profile 白名单）核对路由，失配按三档回退处置

### Requirement: 规划路由资料的按需加载

spec-plan SHALL 在阶段开始（含压缩后首轮）读取一次 `refs/routing.md`；规划期 SHALL NOT 建立路由快照，之后派发前 SHALL NOT 重复读取该文件；仅当路由报错、改道或需读图时 SHALL 回读；显式 `provider`/`model`、三档回退与子代理自证红线 SHALL 仍保留在入口正文。

#### Scenario: 阶段首读

- **WHEN** 规划阶段开始或压缩后首轮
- **THEN** 读取一次 `refs/routing.md` 获得完整路由规则，再进入派发

#### Scenario: 每批不重读

- **WHEN** 同一阶段内连续派发多个批次且路由未变
- **THEN** 不重复读取 `routing.md`，直接按阶段开工已核对的路由派发

#### Scenario: 异常再读

- **WHEN** 派发报路由错误、发生改道或需读图
- **THEN** 回读 `refs/routing.md` 并按三档回退处置，不凭记忆猜测

#### Scenario: 红线不因瘦身丢失

- **WHEN** 检查入口正文与 refs
- **THEN** 显式路由、快照优先、三档回退、子代理自证仍完整可读

