# Spec Delta

## ADDED Requirements

### Requirement: 收尾前置自检脚本

spec-done SHALL 以 `tools/spec-check/bin/preflight-done.mjs` 判定变更归档状态、tasks 完成度、执行环境块、每仓 worktree/分支与推送能力（`--probe` 可选）；其 `VERDICT` SHALL 驱动既有入口分支：`archived` 进三方重建、`ready-archive` 进归档链、`tasks-incomplete` 拒绝入口；脚本 SHALL NOT 改变归档、推送、合并与删 worktree 的既有红线；脚本不可用时 SHALL 回退人工检查。

#### Scenario: 已归档变更

- **WHEN** `preflight-done` 报告 `archived`
- **THEN** 直接进入三方重建，使用脚本输出的执行环境块与 git 事实，不重新判定归档

#### Scenario: 未归档但任务全完成

- **WHEN** 报告 `ready-archive`
- **THEN** 进入验证门与归档执行链，不跳过归档直接收尾

#### Scenario: 任务未完成

- **WHEN** 报告 `tasks-incomplete`
- **THEN** 拒绝收尾入口，提示先经 spec-apply 完成执行，不代跑

#### Scenario: 推送探测可选

- **WHEN** 需要判定推送能力且网络可用
- **THEN** 以 `--probe` 获取 fetch/ls-remote 结果；未开启或失败时给宿主命令并等回告，不绕行换协议

#### Scenario: 脚本不可用

- **WHEN** 自检脚本缺失或报告 exit 2
- **THEN** 回退原四项人工检查并在留痕注明「脚本未校验」

