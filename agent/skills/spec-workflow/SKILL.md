---
name: spec-workflow
description: 固定 spec 驱动开发工作流的统一编排入口——四段委托：规划（spec-plan）、衔接与执行环境决策（本 skill）、执行（spec-apply）、终末归档与收尾（spec-done），含恢复协议与判段路由。Use when 用户要"走 spec 工作流/固定工作流/spec-flow"或接续未完成的 OpenSpec 变更；全程体验一体化。
---

# spec-workflow 固定工作流

本 skill 是**执行手册**：每步按本文执行，未写到的情况回到用户。本文件面向**没有本次对话上下文**的未来会话——一切从工件与命令输出重建。

## 一、总览

四段流水线，入口为 `/spec-flow`（命令薄壳加载本 skill）：**阶段 1→2（规划）委托 `spec-plan`** 至落档提交；**本 skill 承载衔接**（模式/引擎确认、执行环境决策与创建装配）与**编排**（恢复协议、判段路由）；**阶段 3 执行委托 `spec-apply`**；**阶段 4 验证归档 + 收尾闭环由 `spec-done` 承载**（执行完成自动委托）：

```
阶段1 独立双线规划 → 阶段1.5 差异收敛 → 阶段1.7 代码设计 → 阶段1.72 方案质疑 → 阶段1.75 界面演示（条件） → 阶段2 落档（spec-plan 承载，至落档提交）
→ 衔接（本 skill：模式/引擎/执行环境）→ 阶段3 执行（spec-apply 承载）→ 阶段4 验证与归档 + 收尾闭环（spec-done 承载）
```

**状态载体 = 工件**：权威进度 = 工件 + `tasks.md` 勾选态 + `git log`（**三方对齐**）；`/tmp/spec-flow/<change>/` 材料易失、不入库、不进提交。`code-design.md`/`diff-matrix.md`（串行 `decisions.md`）由 spec-plan 产出并**随落档提交至变更目录**，执行期由本 skill 维护**落档副本**（组段终形态化见第六节）；`demos/` 同理，执行期只读。

承诺：**阶段边界必汇报**、**规划外 scope 变化回到用户**、**不假设未给出的选项**。

参数与模式（询问规则见第三节）：

| 参数 / 选项 | 取值与缺省（含询问时机） |
| --- | --- |
| `<需求描述>` | 需求原文，转发 spec-plan；为空则问「要做什么」 |
| `continue <变更名>` | 接续未完成变更（第八节） |
| `--parallel` | 规划编排参数，**原样转发 spec-plan** |
| `--auto` / `--step-task` / `--step-group` | 执行模式；落档摘要后问 |
| `--engine team` | 执行引擎（映射文件 `engine` 键，缺省 `subagent`）；**需用户在根会话菜单开启 Team 模式**，未开启或成员创建失败 → 回退 `subagent` 并留痕；与模式同问 |
| `--worktree` | 预置**隔离**（衔接点跳过询问）；缺省按判据问（第五节） |
| `--model <阶段>=<provider>/<模型>` | 执行键覆盖（`apply` 交接 spec-apply、`verify` 交接 spec-done）；**规划键原样转发 spec-plan** |

展开内容按**消费时机**外移到 **`refs/`**（按下表按需读取，读到的与正文同等权威）：

| 消费时机 | 读什么 |
| --- | --- |
| 衔接点执行环境与恢复核对 | [worktree.md](refs/worktree.md) —— 隔离判据、布局与装配、配置错开、执行环境块 schema、恢复核对 |
| 异常、边界、失败 | [failure-modes.md](refs/failure-modes.md) —— 处置表主体（红线见第十节） |
| 执行期展开 | 读 **spec-apply** 的 SKILL.md 与 refs/（execution/routing/failure-modes）——执行半程唯一权威源 |

**压缩后恢复速查**（红线级）：进度只认**三方对齐**（工件+勾选态+提交历史）；**绝不重跑已完成任务**，从就绪窗口继续（第五节）。

## 二、前置检查

开工前四项：**①脚本自检（首选）**——项目根跑 `node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/preflight-flow.mjs [--change <变更名>]`，读 `VERDICT` 与 `!` 行：`ready` 继续；`openspec-uninitialized` / `change-not-found` / `skills-missing` / `blocked` 按 [failure-modes.md](refs/failure-modes.md) 处置；**exit 2 / `unchecked` → 人工兜底**（按原人工检查项核对并注明「脚本未校验」）｜**②参数**（需求原文 / continue 名 / 模式 / 引擎 / 模型覆盖）｜**③工作目录事实**（脚本 `git=dirty`；无关脏改动**不擅自 stash / commit / revert**）｜**④能力自检**（脚本 `capability=`；不可加载按 failure-modes 处置）。

## 三、模式收集

**唯一规则：一次只问该阶段需要的选项，已由参数预置的不再问，绝不自行假设。**规划期参数（`--parallel`、规划键 `--model`）转发 spec-plan 后视同已预置；执行模式与引擎在落档摘要后问（第五节）。答复写进进度笔记（变更名、模式、引擎、**执行侧 `--model` 覆盖逐字原样**，无则「未预置」）。

## 四、规划阶段（1→2）：委托 spec-plan

**加载 `spec-plan` skill，按其手册推进至落档提交**：`<需求描述>`、`--parallel` 与规划键 `--model` **原样转发**，已预置项不重问。落档后**核对两件事**再衔接：**四件套存在**（`openspec/changes/<change>/` 与 `tasks.md` 非空）、**栈识别结论已写入 design.md 决策记录**（缺失则要求补落）。规划方法论以 spec-plan 为唯一权威源。衔接完成后**委托 `spec-apply` 进入执行**（预置项随指针交接）。

## 五、衔接与恢复协议

**衔接（落档提交后、执行前）**：①**确认执行模式与引擎**（未预置时）：`auto` / `step-task` / `step-group` / **暂不执行**；引擎（参数 `--engine` > 映射文件 `engine` > 默认 `subagent`）——**选 `team` 需先在根会话菜单开启 Team 模式**，我会在执行前自检，未开则回退 `subagent` 并告知；②提示用户（原话模板）：**「如需切换主会话模型请现在切换；也可 /compact（建议批次边界）后说继续，恢复协议会重建路由快照。」**③**执行环境决策**（`--worktree` 预置跳过）：按 [worktree.md](refs/worktree.md) 判据推荐**整批隔离**（全部触达代码仓建 worktree）或直用主工作区，一次问清；选定后创建+装配，**执行环境块写入落档 design.md 决策记录**（随衔接后首个批次提交）；衔接三步完成即**委托 spec-apply 进入执行**。被打断的会话按恢复协议重建进度。

**恢复协议（任何时刻生效：新轮次、`/compact` 之后、会话重启之后、用户说「继续」）**：

1. **先跑恢复摘要（首选）**：`node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/recover.mjs --change <change>`，读 `SEGMENT` / `WINDOW`+`TASK`（legacy 为 `GROUP`+`TASK`）/ `registry` / `snapshot` / `worktree` / `git` 段（有界输出，不全文读 `tasks.md`、`progress.md`）。`VERDICT unchecked` 或 exit 2（脚本缺失、`parse=partial`、登记簿不可解析）→ **人工兜底**：`openspec status --change <change> --json`（`status` 不收位置参数，用 `--all --json`）→ 读 `tasks.md` 勾选态 → `git log --oneline`，注明「脚本未校验」。
2. **进度事实来源**：脚本可用时以 `recover` 的 `tasks=` / `git=` 为准；不可用才手工读 `tasks.md` 勾选态与 `git log --oneline` 批次提交。
3. 三方对齐：**工件 + 勾选态 + 提交历史**；勾选但无验证证据 → 回退为未完成并报告；**提交对不上时以现存 diff 为准**（`auto` 收尾才提交，未提交**属预期**）：跑该任务验证句，通过即**保持勾选**、不重派。**登记簿核对**：`/tmp/spec-flow/<change>/progress.md`（v4；v3 可读、legacy 不阻断，细则见 spec-apply refs/coordination.md §2）有在途条目且未勾选 → 以**条目状态 + 写范围落盘事实**判「在途/已丢」：`state=active` 且写范围内预期文件已出现 = 在途；`active`+`src=receipt` = 回执已收、待波次收口——**先核对回填再收口**（对现存 diff 跑该任务验证句：过则勾选并置 `done`、不过按真实失败处置，不重派不轮询）；零落盘且无上行无回执 = 已丢（先跑验证句：过则补勾、未过重派）；在途等回执、已丢才重派，禁止盲目重派双写（`job_list` 不得作为在途判据）。**路由快照核对**：读 `routing.md`（`recover` 的 `snapshot=` 给初值）；缺失或与当前阶段不符 → 当前半程按映射 + 笔记覆盖重建写回，**重建完成前不派发**；派发一律取自快照，不凭会话记忆。
4. **落档副本存在性检查**：`code-design.md` 与 `diff-matrix.md`（串行 `decisions.md`）须在变更目录——缺失且 `/tmp/spec-flow/<change>/` 原件在 → 从原件**补复制入变更目录并留痕**（随下次批次提交）；两者皆无 → 报告问用户，**不以 /tmp 幸存为默认**。
5. **执行环境核对**：design.md 决策记录有执行环境块（隔离）时 → `git worktree list` 比对——worktree 在 → 续用（含装配核对，缺则补）；缺失但分支在 → 按 [worktree.md](refs/worktree.md) 重建+装配+三方对齐核对；均无 → 问用户。
6. **判段路由**：以 `recover` 的 `SEGMENT` 为初值（plan/apply/done 与本节语义一致），再按重建结果确认——未落档 → 回规划（再加载 spec-plan 改工件）；已落档未完 → 路由 spec-apply（从就绪窗口继续）；已归档 → 路由 spec-done（收尾）。
7. **绝不重跑已完成任务**；从就绪窗口继续（step 模式按组序）。
8. 恢复后先输出一行进度摘要（`change / 已完成 N/M / 就绪窗口/在途波 / 引擎 / 模式 / 路由 apply=<route> / 当前段 / 下一步`），字段取自 `recover` 报告与三方对齐结论。
9. 上下文一律从工件现读（specs、design、tasks），**不依赖对话记忆**。

## 六、执行半程（委托 spec-apply）

批次执行（双引擎、三模式、核对与审核-提交分离、留痕与工件维护、隔离执行落点）由 skill **spec-apply** 承载，其 SKILL.md 与 refs/（execution/routing/failure-modes）为唯一权威源，本 skill 不复述；衔接预置项（模式/引擎/模型覆盖/执行环境块）随委托指针交接。

## 七、终末半程（委托 spec-done）

验证门与归档（项目验证 → verify-change → archive 同步主规格 → 归档单独提交 → 六要素汇报）与收尾闭环（隔离八步/非隔离轻量）由 skill **spec-done** 承载。全部批次完成且审核提交后，本 skill **自动委托 spec-done 收口归档链**；用户亦可 /spec-done 独立发起。本 skill 不归档、不推送、不清理。

## 八、接续流程

触发：`/spec-flow continue <变更名>` 或用户要求接续。**①**跑**恢复协议**（第五节）｜**②**校验变更存在与归档状态（`openspec list --json`）：已归档 → 转 `spec-done` 收尾，不进③④；未归档且 `tasks.md` 空 → 尚未落档，问用户是否**回规划**（再加载 `spec-plan`）｜**③跳过已完成的规划与落档**（含阶段 1.7 设计线；不需 `/tmp` 材料；仅用户明确要求才重跑）｜**④**按第五节判段路由进入对应半程——执行段由 spec-apply 首动承接模式/引擎确认（未预置时）｜**⑤**停在审核点/失败点 → 先呈现证据再继续。

## 九、模型路由

映射文件 **`/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml`**（绝对路径）为四段共用唯一路由配置：规划键由 spec-plan 消费；`apply` 与 `engine`/`parallelism` 由 spec-apply 消费；`vision` 两半程共用；`verify` 由 spec-done 复用。值 { provider, model }，可选 fallback；优先级 `--model` > 映射文件 > 继承会话模型；规划键覆盖原样转发，`apply`/`verify` 随委托交接。**压缩持久性**：执行/验证侧路由由 spec-apply 落盘为 `/tmp/spec-flow/<change>/routing.md`（已解析副本，权威仍是映射文件）；派发必传 `provider`/`model` 并由子代理自证，失配 `ROUTE-MISMATCH` 停手（无快照 `ROUTE-LEGACY` 放行）；细则见 spec-apply refs/routing.md。池形态：`apply` 支持池 `pool.{light,standard,heavy}`（允许非空子集、每档独立 fallback），执行半程由 spec-apply 逐任务判档、`dispatch --key apply --tier <档>` 取参，快照池键 `apply_<档>`/`apply_<档>_fallback`；`--model apply=<p/m>` 整池扁平回单路由；池 schema 与判档判据表见 spec-apply refs/routing.md（唯一权威，此处不复述）。

## 十、边界与失败

**红线级条目**（违反即致不可逆、失控或静默假设）；其余异常与失败处置见 [failure-modes.md](refs/failure-modes.md)，**遇异常先读它**：

| 情形 | 处置 |
| --- | --- |
| 无 openspec 根（`root: null`） | 问 init / store / 放弃，**绝不副作用创建** `openspec/`（第二节） |
| 执行子代理需用户决策 / 直接提问被拒（`DELEGATED_CALLER`） | 走执行期待决中转（spec-apply 承载）：上浮 → 主会话**当批次即时代问** → 回送统一为**同实例续话**（`send_message(agent="<name>")`），实例不可恢复才冷兜底重派 `-r2`。**DELEGATED_CALLER 是平台设计，不是故障** |
| 计划彻底失效（工件与实现矛盾） | `auto` 硬停条件之一（四条件细则归 spec-apply 的 execution.md）：停下让用户决定重做落档（回规划 = 再加载 spec-plan 改工件）或终止 |

**绝不做**：不自行 `openspec init`；**不在用户审核确认前提交实现改动**（用户明确豁免时除外）；不提交未过验证的内容；不动目标项目的 CI、密钥、生产配置（**真实密钥只经参数传入进程**，绝不写入入库文件/日志/提交信息）；不替用户切换主会话模型；不在 `auto` 之外的模式下跳过审核停留；不把子代理上浮的待决项**静默变成假设**；不把 `/tmp/spec-flow/` 临时材料当进度依据；执行级红线（审核前不提交、auto 硬停、凭据纪律、分仓提交）归 spec-apply；收尾红线归 spec-done；本 skill 不 force push、不删 worktree。
