# spec-check

spec-* 工作流的**分步、只读、零依赖**自检脚本：把 OpenSpec 根、git 事实、能力、路由、工件与恢复事实变成确定性的行式报告，决策与红线仍由 skill 承担。

- 七个入口按步骤分开，**没有** `--stage` 之类的跨步骤开关；`route-check`、`dispatch` 与 `recover` 是横切入口。
- 只依赖 Node 标准库（Node ≥ 20），不需要 `node_modules` 或构建步骤。
- 默认只读：不创建 `openspec/`、不写仓库文件；唯一例外是显式 `--write-snapshot`（限定目录）与测试用的 `/tmp` 夹具。

## 快速开始

```bash
BIN=/home/xuqinqin/develop/dotfiles/tools/spec-check/bin
cd <项目根>   # 含 openspec/ 的目标项目；工件仓根或子目录均可

node $BIN/preflight-plan.mjs  --change <变更名>       # spec-plan 开工
node $BIN/preflight-flow.mjs  --change <变更名>       # spec-workflow 开工/接续
node $BIN/route-check.mjs     [--snapshot <快照>]     # 路由授权 + 白名单
node $BIN/dispatch.mjs        --change <变更名>|--snapshot <快照>  [--key apply]  # 派发参数
node $BIN/preflight-apply.mjs --change <变更名> [--write-snapshot]   # spec-apply 入口
node $BIN/preflight-done.mjs  --change <变更名> [--probe]            # spec-done 入口
node $BIN/recover.mjs         --change <变更名> [--write-snapshot]   # 恢复摘要
```

每个入口都支持 `--help`。

## 报告与退出码契约

- 行式报告：固定段名（`== PLAN ==`）、`key=value`、问题行以 `!` 开头、列表超限折叠、末行 `VERDICT <判决>`；不打印文件全文。
- 行数上限：`preflight-*` ≤ 25 行、`route-check` ≤ 20 行、`dispatch` ≤ 12 行、`recover` ≤ 35 行（`recover` 同时 ≤ 6KB）。
- `!` 行 = 未通过/未校验/需留痕的检查项；是否阻断由 `VERDICT` 与退出码决定（例如 `ok-static` 带 `!AUTH unchecked`）。
- 退出码：

| 退出码 | 含义 | 技能侧动作 |
| --- | --- | --- |
| `0` | 通过（或显式降级：`ok-static`） | 按 `VERDICT` 继续；降级项留痕 |
| `1` | 确定问题 | 按 `VERDICT` 处置；不派发、不归档、不带病推进 |
| `2` | 无法评估（`unchecked` / `parse-error` / CLI 缺失） | 走人工兜底，并在留痕中注明「脚本未校验」 |

**`unchecked` 与 `parse-error` 永不视为通过**；`parse=partial` 时不得只凭报告派发，必须回读 `tasks.md`。

## 七个入口

| 入口 | 覆盖 | 判决（verdict） |
| --- | --- | --- |
| `preflight-plan` | OpenSpec 根、可选变更、git 脏文件、`openspec-propose`/`openspec-explore`/`grill-me` 能力 | `ready` / `openspec-uninitialized` / `store-unresolved` / `change-not-found` / `skills-missing` / `blocked` / `unchecked` |
| `preflight-flow` | 同上 + `spec-plan`/`spec-apply`/`spec-done`/`openspec-verify-change`/`openspec-archive-change` | 同上 |
| `preflight-apply` | 四件套、两材料、当前组与任务、执行环境块、路由快照、登记簿、writer 记录 | `ready` / `change-missing` / `change-archived` / `not-landed` / `tasks-empty` / `mismatch` / `unchecked` |
| `preflight-done` | 归档状态（`openspec list --json --all` + archive 目录）、任务勾选、执行环境、每仓 worktree/分支/脏文件、`--probe` 时的远端合并状态 | `archived` / `ready-archive` / `tasks-incomplete` / `change-missing` / `change-ambiguous` / `blocked` / `unchecked` |
| `route-check` | 映射（含 fallback、`--model`、`--snapshot`）⊆ 会话授权面与 profile `allowedModels`；`--image-key` 读图能力 | `ok` / `ok-static` / `providers` / `mismatch` / `authorized-unparsed` / `unchecked` |
| `dispatch` | 读快照输出本轮派发的 `provider`/`model`、可复制 `args=`、提示首行；核对快照与映射是否过期（`source=--model` 除外） | `ready` / `mismatch` / `unchecked` |
| `recover` | `SEGMENT`（plan/apply/done）、tasks 勾选与当前组、登记簿、快照、两材料、worktree、git 事实 | `plan` / `apply` / `done` / `change-missing` / `change-ambiguous` / `unchecked` |

## 混合路由授权（route-check）

路由自检做两道比对：**映射 ⊆ 会话授权面**（`list_subagent_models` 的当前真实输出）与**映射 ⊆ profile `allowedModels`**。授权面拿不到时不得假装核对过。

第一步，列出本轮映射涉及的 provider（含 fallback、`--model`、快照路由）：

```bash
node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/route-check.mjs --print-providers
```

第二步，对每个 provider 调 `list_subagent_models(provider=<id>)`，把返回的模型整理成 `provider=<id> model=<id>` 行，经标准输入交给脚本：

```bash
node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/route-check.mjs --authorized-stdin <<'EOF'
provider=<provider-A> model=<model-A>
provider=<provider-B> model=<model-B>
EOF
```

- 上面的值**以映射文件当前内容为准**，本文不举例具体模型（防双源漂移）；`--print-providers` 会给出需要查询的 provider。
- 授权面输出无法识别 → exit 2 + `authorized-unparsed`，不得回退为静默通过。
- 工具不可用或本轮不查授权面 → 显式 `--no-authorized`（或不传 `--authorized-stdin`）：仅静态核对，输出 `ok-static` 与 `!AUTH unchecked`；技能必须留痕，并依赖派发错误 + 三档回退。
- 授权面在阶段开工核对一次即可；每个批次派发前跑 `dispatch --change <change> --key apply` 复核快照路由并取参（见下节）。

## 路由快照

- 默认只读：`preflight-apply`/`recover` 只报告快照键值或 `missing`，不创建、不修改任何文件。
- 显式 `--write-snapshot` 才由**映射 + `--model` 覆盖**派生并写入 `/tmp/spec-flow/<change>/routing.md`；目标必须精确落在该前缀内（`<change>` 与 `--change` 一致），越界 exit 2 且不落文件。
- 原子写（临时文件 + rename）；重写保留旧 `history`，路由变化时追加一条。
- 写后必须用 `dispatch --change <change> --key apply` 校验（`ready` 才可派发；`source=--model` 表明快照由显式覆盖派生，不做映射过期判定）。

## 派发参数（dispatch）

`subagent` 工具里 `provider`/`model` 是**可选参数**：省略即静默继承父会话路由——这正是「子代理跑成主会话模型」的根因。`dispatch` 把路由快照变成一段可直接复制的参数，堵住手抄与省略：

```bash
node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/dispatch.mjs --change <变更名> --key apply
# route=zcode-plan/glm-5.3-flash src=snapshot
# args={"provider":"zcode-plan","model":"glm-5.3-flash"}
# prompt=路由键=apply｜快照=/tmp/spec-flow/<变更名>/routing.md
# rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>
```

- `args=` 原样作为 `subagent` 调用的参数；**提示里不写期望模型**（写了就等于让子代理回读你给的值，自证失效）。
- 快照缺失 → exit 2（先 `preflight-apply --write-snapshot`）；键缺失或快照过期 → exit 1，不按问题快照派发。
- `inherit`（映射为空或回退②）输出 `args={}`，由子代理按快照 `inherit` 自证。

## 恢复摘要与当前组

`recover` 一次输出：`SEGMENT` 判段（未落档 `plan` / 已落档未完成 `apply` / 已归档或任务全勾 `done`）、`tasks` 勾选数、当前最小编号未完成组的组标题与本组未勾选任务原文（含 `验证：` 续行）、登记簿（v4/legacy/missing）、快照、两材料、worktree 与 git 事实。

- 当前组任务上限 **12 行、每行 200 字符**；超出折叠为一行计数，`tasks.md` 仍是权威。
- `parse=partial` → `VERDICT unchecked` + exit 2：必须回读 `tasks.md`，不得只凭报告派发。
- 登记簿无 v4 行 → `registry=legacy`，不推断 `active`/`stalled`，按 v3 人工读取。

## 脚本不可用时

入口缺失、exit 2 或 `unchecked`：执行 skill 原文里的人工检查项（`openspec list`、`git status`、能力加载、路由人工比对），并在阶段摘要/留痕中注明「脚本未校验」。**不把跳过当通过**，不阻断在途变更。

## 目录与测试

```
tools/spec-check/
├── bin/           七个用户入口（薄壳）
├── lib/           共享解析（内部模块，不是 CLI）
└── test/          单测 + /tmp 集成演练（node --test tools/spec-check/test）
```

测试全部使用系统临时目录与 `/tmp/spec-flow/<唯一变更名>/`，只清理自己创建的精确路径；仓库工件零写入。
