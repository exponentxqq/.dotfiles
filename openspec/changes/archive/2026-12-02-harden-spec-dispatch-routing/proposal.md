# Proposal

## Why

2026-11-25 的 `T9.2前置` 会话（`batch-2-entrypoint` 执行）暴露了一个会静默跑错模型的缺陷：33 次 `subagent` 派发中 4 次（T2.2 波 2、波 A 三任务）**没有携带 `provider`/`model`**。dsh 对这两个可选参数的规定是「省略即用父会话路由补全」（`dsh-subagent` 的 `resolveChildAgentOptions`），而该会话主模型是 `zcode-plan/glm-5.3` —— 子代理因此跑成主会话模型，且**不报错**：

- 4 个错误子代理的会话 `request/header` 与 `subagent/descriptor` 均记录 `zcode-plan/glm-5.3`；其中 T2.2 的产物已作为批次提交；
- 派发提示当时只保留了「完成消息第一行必须是 `ROUTE-ACK model=glm-5.3-flash`」的模板，**§4 自证段整段丢失**，子代理照抄期望值回执——自证退化成回音壁，主会话没有任何失配信号；
- 压缩（seq 3853）后主会话未按路由文档「压缩属异常、须重读」重读 `routing.md`，也未在派发前运行任何快照校验命令，路由值只来自压缩摘要。

根因不是平台覆盖显式参数：重派（seq 4205–4207）显式传参后，子会话实际请求即 `zcode-plan/glm-5.3-flash`。真正的缺口是**取参靠手抄/记忆、提示预填期望模型、缺参无任何拦截**。本变更把「派发参数」变成脚本产物与可核对的动作。

## What Changes

- 新增第七个只读入口 `tools/spec-check/bin/dispatch.mjs`：读路由快照，输出可原样复制的 `args={"provider":…,"model":…}`、提示首行（只含路由键与快照路径）与自证规则；快照缺失/键缺失/快照与映射过期分别以 `unchecked`/`mismatch`/`ready` 退出（`source=--model` 时不做映射过期判定）。报告 ≤ 12 行。
- 执行侧派发契约改为**唯一取参方式 = `dispatch` 输出**：`provider`/`model` 原样传入，禁止手抄与省略；提示**不写期望模型**；子代理回执首行只写其系统提示里读到的实际模型；主会话在派发后核对本轮工具调用参数，缺任一项即作废本轮派发（不认 ACK）。
- 压缩后的首轮明确为异常：必须重读 `refs/routing.md` 并重跑 `dispatch`，不凭压缩摘要的路由值派发。
- 快照固定行与各入口文档同步（七入口、行数上限、`dispatch` 用法）；失败模式表新增「缺参静默继承」处置行。
- 规格 delta：修改 `spec-apply` 的「执行派发的显式路由与子代理自证」「执行路由资料的按需加载」，修改 `spec-self-check` 的「分步自检入口」（六入口 → 七入口，新增 `dispatch`）。

## Capabilities

### Modified Capabilities

- `spec-apply`: 派发参数取自 `dispatch` 并原样复制；提示不预填期望模型；主会话核对自身调用参数；压缩后首轮重读路由资料并重跑 `dispatch`。
- `spec-self-check`: 新增 `dispatch` 入口（快照 → 可复制派发参数），入口由六个增至七个。

## Impact

- **新增代码**：`tools/spec-check/bin/dispatch.mjs` 与 `test/cli.dispatch.test.mjs`；`lib/snapshot.mjs` 仅改快照尾部两条契约文案。
- **修复既存缺陷**：仓根 `.gitignore` 的 `bin` 规则把 `tools/spec-check/bin/` 整目录忽略，导致上一变更的 6 个入口脚本**从未入库**（`git ls-tree HEAD` 只有 lib/test/README/package.json）。本变更补 `!tools/spec-check/bin/` 并随提交纳入 7 个入口。
- **技能文本**：`spec-apply/SKILL.md`、`refs/routing.md`、`refs/coordination.md`、`refs/execution.md`、`refs/failure-modes.md`；`agent/skills/README.md`。
- **文档**：`dsh/README.md`、`tools/spec-check/README.md`。
- **零改动**：映射文件键值、profile 白名单、其它 skill、DSH 平台层；不新增持久状态（`dispatch` 严格只读）。
- **兼容**：规划期无路由快照，不使用 `dispatch`；执行侧旧流程若仍在手抄参数，行为不变但失去本闸门——技能文本已强制改为脚本取参。
