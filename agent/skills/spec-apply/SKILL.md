---
name: spec-apply
description: spec 驱动工作流的执行半程——落档后批次执行：双引擎（subagent/team）、三模式（auto/step-task/step-group）、核对与审核-提交分离、留痕与工件维护、隔离执行落点。Use when 用户要「执行/继续执行某变更任务」或调用 /spec-apply <变更名>，或被 spec-workflow 编排委托进入执行；变更未落档指回规划。
---

# spec-apply 执行半程

本 skill 是**执行手册**：每步按本文执行，未写到的情况回到用户。本文件面向**没有本次对话上下文**的未来会话——一切从工件与命令输出重建。

## 一、总览

执行半程 = 落档提交后、归档前的全部实现工作：批次循环 → 主会话核对 → 工件维护 → 按模式停留呈证 → **用户审核确认后提交**。上游：skill `spec-workflow` 衔接（模式/引擎/执行环境已定则预置，衔接后自动委托本 skill；恢复协议由其判段路由）；下游：全部任务完成后归档链由 skill `spec-done` 承载（编排层自动委托）。

**状态载体 = 工件 + `tasks.md` 勾选态 + `git log` 三方对齐**；`/tmp/spec-flow/<change>/` 材料易失、不入库、不进提交。`code-design.md`/`diff-matrix.md`（串行 `decisions.md`）以变更目录落档副本为维护对象。

承诺：**核对通过 ≠ 审核通过**（提交在用户确认后）、**绝不重跑已完成任务**、**不静默假设待决项**、规划外 scope 变化回到用户。

参数：`<变更名>`（缺省问用户；恰有一个未完成变更时可确认推断）；模式/引擎未预置时首动询问。

## 二、入口与前置检查

①**自检**：项目根跑 `node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/preflight-apply.mjs --change <变更名>`（首次执行段加 `--write-snapshot`），读 `VERDICT` 与 `!` 行：`ready` 继续；`not-landed`/`tasks-empty` 回规划；`change-missing`/`change-archived` 停下（归档走 done）；`mismatch` 按 [routing.md](refs/routing.md)；**exit 2/`unchecked`（含 `parse=partial`）→ 人工兜底、注明「脚本未校验」，不据此派发**。②**进度重建**：按 spec-workflow 恢复协议；独立进入自查三方对齐。③**模式与引擎**：`auto`/`step-task`/`step-group`；`subagent`（默认）/`team`（需用户开启 Team 模式，未开则回退并留痕）。④**执行环境**（`isolation=`）：有块按隔离（项目根/验证目录 = worktree，代码落 `feature/<change>`、工件落根仓），无块按非隔离；手册 = spec-workflow `refs/worktree.md`；材料缺失按恢复协议第 4 步补复制。⑤**能力自检**（`writer=`）：栈识别结论读 design.md，`writer=unknown` 重识别；失败按 [failure-modes.md](refs/failure-modes.md)。

**压缩后恢复速查（红线级）**：进度只认三方对齐；**路由只认 `/tmp/spec-flow/<change>/routing.md` 快照**（缺失先按映射文件重建，重建前不派发）；绝不重跑已完成任务，从就绪窗口继续（step 模式按组序）。

## 三、批次循环骨架

```
while 存在未勾选任务:
    定窗/定组：auto=就绪窗口（任务行 `范围：` 无重叠才同窗，冲突自动延后下一波；scopeUnknown 不入窗（`!SCOPE`），legacy 全无 `范围：` 回退组序）；step=编号最小的未完成组（保持组序）
    逐任务判档（判据唯一权威源 = [routing.md](refs/routing.md)）→ 跑 `dispatch --change <change> --key apply --tier <档>` 取 `args=`（池快照必填 tier；缺快照先 `preflight-apply --write-snapshot` 重建，重建前不派发；压缩后首轮必须重跑）
    if 引擎 == subagent: 窗口/组内每任务派一个 fresh 子代理（同一条消息并发，上限 parallelism；provider/model 必传，原样复制 args）
    else:                窗口/组内任务 team_task_create(subject, description, blocked_by[], write_scopes[]) 发布（卡含路由键+快照+自证句），具名 implementer（subagent(name=…, provider=…, model=…)）经 team_task_update(id, owner, revision) CAS 认领
    回执即轻核对：ROUTE-ACK + diff stat + 验证输出摘要
    auto 波次制：每波全部回执 → 轻核对 → 波次收口（干净窗口逐任务核对验证句 + diff，通过才勾选）→ 下一波（不滚动补派；依赖未就绪失败延后重排、不耗重试名额）
    step 组序：组内全部回执 → 主会话逐任务核对（验证句 + 读改动 + git diff + 回执首行 ROUTE-ACK）→ 通过才勾选 tasks.md
    组收尾挂点（该组任务在波次收口全部验证通过并勾选后）：路由核对 → 勾选核对（本组任务全 [x]）→ 工件维护（code-design 组段终形态化、R<n> 留痕）→ 按模式停留呈证 → 用户确认后才提交
```

**共同纪律**：**回执即轻核对**（ROUTE-ACK + diff stat + 验证输出摘要）；**波次收口在干净窗口逐任务核对**（验证句 + diff），**验证通过才勾选**；主会话必须自己按**验证句 + diff** 核对，**核对通过才勾选**；**验收须干净窗口**（无并发构建、验证任务真实 executed 无 SKIPPED——展开见 [execution.md](refs/execution.md)）。

**协调纪律（仅 subagent 引擎）**：派发前核对登记簿全表与 `dispatch` 产物（`/tmp/spec-flow/<change>/routing.md`）——他人 `state=active` 的写范围一律让路；升级判据见 `coordination.md §9`（单条；只提示不自动切）；auto 就绪窗口（跨组）派发前先登记全窗口条目（含 `route=<快照值>`）并回填 `name`；每个 fresh 子代理的提示须粘贴 coordination.md §4 注入段全文。

展开内容按消费时机外移 **refs/**：**阶段开工首读 [execution.md](refs/execution.md)（两引擎）**（编排、模式与提交、干净窗口、留痕、模板）；**阶段开工首读 [routing.md](refs/routing.md)，异常再读**（执行键路由、三步回退、白名单、读图、自检与快照）；**仅 subagent 引擎派发前查 [coordination.md](refs/coordination.md)**（登记簿、检查点、上行、注入段）；**异常先读 [failure-modes.md](refs/failure-modes.md)**。

## 四、执行期待决中转

执行子代理**不能直接向用户提问**（`DELEGATED_CALLER`，平台设计不是故障）——它在产物与回执**上浮**待决项 → 主会话**当批次即时代问**（≤5 问/轮附推荐）→ 回送：**同实例续话优先**（`send_message(agent="<name>")`），冷目标走**冷兜底重派**（新名 `-r2`）。**不得把待决项静默变成假设**，不得为等答复阻塞轮询。展开见 [execution.md](refs/execution.md)。**上行通道**：子代理可 `send_message(agent="lead")` 直报主会话（单发不候复），与回执上浮并行——上行不替代回执、不候答复。

## 五、模型路由（执行侧）

映射文件 **`/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml`**（绝对路径）：消费 `apply`（两引擎适用——fresh 才支持模型选择）、`vision`、`engine`、`parallelism`；`verify` 由 spec-done 复用。优先级 `--model` > 映射文件 > 继承会话模型。**池形态（pool 路由，apply）**：`apply` 为池路由——主会话逐任务判档后以 `dispatch --key apply --tier <档>` 取参，路由键记 `apply/<档>`、登记簿行记 `tier=`（池形态派发必填，`route` 自输出 `tier=` 行复制）；判档判据与自证契约只读 [routing.md](refs/routing.md)，本文件不复述。**路由快照（防压缩丢失）**：开工写入 `/tmp/spec-flow/<change>/routing.md`；每批 `dispatch` 取参、`args=` 原样传 `provider`/`model` 并记 `route`；提示不写期望模型，子代理回执自报实际模型、不符即停手（`ROUTE-MISMATCH`）。**三步回退**（fallback→继承会话模型→报告暂停）与**读图改道 vision** 见 [routing.md](refs/routing.md)（阶段首读、异常再读）。

## 六、全部任务完成后

最后批次经用户审核确认提交 → **停留，归档链与收尾由 skill `spec-done` 承载**（编排层自动委托；或用户 `/spec-done <变更名>`）。本 skill 不归档、不推送、不清理分支。**沉淀回流清单**（执行期改动的工作流仓文件，逐条列明已提交去向/未提交待决）在最后批次组收尾时**工件化**——以 R<n> 条目或独立小节追加到 `tasks.md` 附录、随最后批次提交；spec-done 六要素汇报**从工件读出**（其会话可能无执行期上下文）。

## 七、边界与失败（红线）

**绝不做**：不在用户审核确认前提交实现改动（用户豁免时除外）；不提交未过验证的内容；不静默假设待决项；不把 `/tmp` 规划材料当进度依据（登记簿与快照是恢复凭据，不在此列）；**不以会话记忆代替快照——派发省略 `provider`/`model` 即静默继承，属违规**；不重跑已完成任务；不动 CI、密钥、生产配置（真实密钥只经参数传入进程）；多仓分立提交不跨仓混提；不 force push。**auto 硬停四条件**（不可逆/安全敏感/工作区外副作用/计划彻底失效）与任务失败重试一次纪律见 [execution.md](refs/execution.md)；其余异常处置见 [failure-modes.md](refs/failure-modes.md)，**遇异常先读它**。
