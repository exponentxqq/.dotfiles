# Spec Delta

## ADDED Requirements

### Requirement: 编排自检与恢复摘要脚本

spec-workflow SHALL 以 `preflight-flow` 采集 OpenSpec 根、git 事实与所需 skill 存在性，以 `recover` 输出恢复摘要（`SEGMENT`、tasks/当前组、登记簿、路由快照、工件、worktree、git 事实）；SHALL 按 `SEGMENT` 进行判段路由；恢复协议原有三方对齐判断与红线 SHALL 保留，脚本 SHALL 只提供事实而不替代判断；脚本不可用时 SHALL 回退人工检查并留痕。

#### Scenario: 开工自检

- **WHEN** `/spec-flow` 新建流程或接续变更
- **THEN** 先运行 `preflight-flow`，按 `VERDICT` 决定继续、问用户或走失败处置

#### Scenario: 恢复摘要

- **WHEN** 新轮次、`/compact` 后、会话重启或用户说「继续」
- **THEN** 以 `recover` 输出重建进度与当前组，按 `SEGMENT` 路由到 spec-plan/spec-apply/spec-done

#### Scenario: 三方对齐判断仍由编排层做

- **WHEN** 脚本报告勾选态、提交历史与现存 diff 的事实
- **THEN** 编排层按既有恢复协议判断是否回退勾选、是否重跑验证句，不把脚本输出当最终结论

#### Scenario: 脚本不可用

- **WHEN** 自检脚本缺失或报告 exit 2
- **THEN** 回退原四项人工检查并在进度摘要注明「脚本未校验」

