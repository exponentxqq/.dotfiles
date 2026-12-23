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
node $BIN/route-check.mjs     --image-key apply.<档>  # 池档读图能力（<档>=light|standard|heavy）
node $BIN/dispatch.mjs        --change <变更名>|--snapshot <快照>  [--key apply] [--tier <档>]  # 派发参数（池快照必填 --tier）
node $BIN/preflight-apply.mjs --change <变更名> [--write-snapshot]   # spec-apply 入口
node $BIN/preflight-done.mjs  --change <变更名> [--probe]            # spec-done 入口
node $BIN/recover.mjs         --change <变更名> [--write-snapshot]   # 恢复摘要
```

每个入口都支持 `--help`。

### 映射池形态（`models.apply.pool`）

`models.apply` 支持两种写法：扁平 `provider`/`model`/`fallback`，或池 `pool`（固定档名 `light`/`standard`/`heavy`，允许只配子集）；`pool` 仅允许出现在 `apply` 键，其他模型键只能使用扁平写法。池 schema 可执行样例（把 `<provider>`/`<model>` 换成映射文件当前值；**本文不复制具体模型值**，`dsh/spec-workflow.yaml` 才是唯一来源）：

```yaml
models:
  apply:
    pool:
      light:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
      standard:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
      heavy:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
```

- 每档是独立路由与独立 fallback；`provider`/`model` token 须满足 `^[\w.\-]+$`（替换占位符后的实际值）。
- `pool` 与 `provider`/`model`/`fallback` **互斥**；未知档名（非 `light|standard|heavy`）、未知字段、空 `pool`、重复档、档内嵌套 `pool`、档内缺 `provider`/`model` 一律 `ParseError`（带 `file:line`，exit 2，不静默跳过）。
- 映射允许只配置部分档；池快照只派生已配置档。`dispatch` 不替主会话猜档，池快照取参必须显式 `--tier <档>`（见「派发参数」）。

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
| `preflight-apply` | 四件套、两材料、就绪窗口与任务、执行环境块、路由快照（池/扁平派生、`--model` 整池扁平、`apply=` 摘要）、登记簿、writer 记录 | `ready` / `change-missing` / `change-archived` / `not-landed` / `tasks-empty` / `mismatch` / `unchecked` |
| `preflight-done` | 归档状态（`openspec list --json --all` + archive 目录）、任务勾选、执行环境、每仓 worktree/分支/脏文件、`--probe` 时的远端合并状态 | `archived` / `ready-archive` / `tasks-incomplete` / `change-missing` / `change-ambiguous` / `blocked` / `unchecked` |
| `route-check` | 映射（含 fallback、池档 `apply.<档>`、`--model`、`--snapshot`）⊆ 会话授权面与 profile `allowedModels`；`--image-key` 读图能力（池档用 `apply.<档>`） | `ok` / `ok-static` / `providers` / `mismatch` / `authorized-unparsed` / `unchecked` |
| `dispatch` | 读快照输出本轮派发的 `provider`/`model`、可复制 `args=`、提示首行（池形态按 `--tier` 取 `apply_<档>`）；核对快照与映射是否过期（池成员 STALE；`source=--model` 整池扁平除外） | `ready` / `mismatch` / `unchecked` |
| `recover` | `SEGMENT`（plan/apply/done）、tasks 勾选与就绪窗口、登记簿、快照、两材料、worktree、git 事实 | `plan` / `apply` / `done` / `change-missing` / `change-ambiguous` / `unchecked` |

## 混合路由授权（route-check）

路由自检做两道比对：**映射 ⊆ 会话授权面**（`list_subagent_models` 的当前真实输出）与**映射 ⊆ profile `allowedModels`**。授权面拿不到时不得假装核对过。

第一步，列出本轮映射涉及的 provider（含各档主路由与 fallback、池档 `apply.<档>`、`--model`、快照路由）：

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
- 池形态映射逐档核对：报告按 `key=apply.<档>` 逐档输出主路由与该档 fallback 的 `static`/`auth` 判定；白名单与授权面按全池（各档主路由 ∪ 各档 fallback）覆盖。`--print-providers` 的 `keys=` 会列出对应 `apply.<档>`。
- `--model apply=<provider>/<模型>` 对池映射整池扁平，只输出一条 `key=apply` 行（无 fallback）；`--snapshot` 的 `covered=` 按 `canonical` 去重（池快照满配为 `8`）。
- `--image-key` 接受扁平键与池档 `apply.<档>`（报告该档主路由的读图能力）；池形态映射上直接传裸 `--image-key apply` → ArgsError（`!ARGS`，exit 2）并列出可用档 `apply.<档>`；未知键同样 exit 2 并列出可用键。
- 授权面在阶段开工核对一次即可；每个批次派发前跑 `dispatch --change <change> --key apply [--tier <档>]` 复核快照路由并取参（见下节）。

## 路由快照

- 默认只读：`preflight-apply`/`recover` 只报告快照键值或 `missing`，不创建、不修改任何文件。`snapshot=present` 行的摘要：池形态输出 `apply=pool(<快照中出现的档>)`（三档满配时如 `apply=pool(light,standard,heavy)`），扁平形态保持原值（或 `?`）。
- 显式 `--write-snapshot` 才由**映射 + `--model` 覆盖**派生并写入 `/tmp/spec-flow/<change>/routing.md`；目标必须精确落在该前缀内（`<change>` 与 `--change` 一致），越界 exit 2 且不落文件。派生规则：
  - 池映射（无 `apply` 覆盖）：按 `light`→`standard`→`heavy` 顺序对每个已配置档写 `apply_<档>` / `apply_<档>_fallback`（无 fallback 的档写 `none`）；不写扁平 `apply` / `apply_fallback`。
  - 池映射 + `--model apply=<provider>/<模型>`：**整池扁平**（flatten），只写扁平 `apply=<provider>/<模型>` 与 `apply_fallback=none`，不写任何 `apply_<档>`。
  - 扁平映射：保持既有 `apply` / `apply_fallback` 派生（含 `--model apply=` 覆盖）；`vision`/`verify` 两形态均按覆盖或映射值派生，缺失写 `inherit`。
- 两形态的 apply 键**不并存**：写入混合形态、未知键或非法路由 → exit 2 且不落文件；读取遇到未知 `apply_*` 键或扁平/池混合形态记 `problems`，`dispatch` 与 `route-check --snapshot` 走 `!SNAPSHOT` exit 2。
- 原子写（临时文件 + rename）；重写保留旧 `history`，逐键路由变化追加一条，形态切换追加 `form pool -> flat` / `form flat -> pool`。
- `written=` 行在本轮派生有覆盖键时尾缀 `overrides=<键列表>`（逗号分隔，排序去重）；无覆盖时不加。
- 写后必须用 `dispatch --change <change> --key apply [--tier <档>]` 校验（`ready` 才可派发；池快照必须带 `--tier <档>`，扁平快照不带 `--tier`）。

## 派发参数（dispatch）

`subagent` 工具里 `provider`/`model` 是**可选参数**：省略即静默继承父会话路由——这正是「子代理跑成主会话模型」的根因。`dispatch` 把路由快照变成一段可直接复制的参数，堵住手抄与省略：

```bash
node /home/xuqinqin/develop/dotfiles/tools/spec-check/bin/dispatch.mjs --change <变更名> --key apply --tier <档>
# change=<变更名> key=apply tier=<档> snapshot=/tmp/spec-flow/<变更名>/routing.md written=… stage=apply source=mapping
# route=<provider>/<model> src=snapshot
# args={"provider":"<provider>","model":"<model>"}
# prompt=路由键=apply/<档>｜快照=/tmp/spec-flow/<变更名>/routing.md
# rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>；池成员判定见快照自证契约
```

- `args=` 原样作为 `subagent` 调用的参数；**提示里不写期望模型**（写了就等于让子代理回读你给的值，自证失效）。
- `--tier` 参数：值域 `light|standard|heavy`（否则 `!ARGS` exit 2）；仅 `--key apply` 可用（其他键传 `--tier` → exit 2）；池快照 + `--key apply` 缺 `--tier` → exit 2（列出可用档）；扁平快照传 `--tier` → exit 2（单路由快照不接受）；池快照直接给 `--key apply_<档>` 或 `apply_<档>_fallback` → exit 2（须用 `--key apply --tier <档>`）。
- 取键：池快照 `--key apply --tier <档>` 读 `apply_<档>`（该键缺失 → `!KEY missing key=apply_<档>` exit 1）；扁平快照 `--key apply` 读 `apply`；其他键（`vision`/`verify` 等）原样读键、不涉池。
- 输出：池形态首行含 `key=apply tier=<档>`，`prompt=路由键=apply/<档>`，rule 句追加「池成员判定见快照自证契约」；`inherit`/`none` 也保留 `tier=` 与 `prompt=路由键=apply/<档>` 行并输出 `args={}`。扁平快照输出保持既有形状（首行无 `tier=`、`prompt=路由键=apply`、无池附加句）。
- 快照过期（STALE）判定（`--no-mapping` 跳过）：
  - 池快照（`--key apply` 档路径）+ 池映射：快照路由 ∈ 映射全池成员集（各档 `apply_<档>` 主路由 ∪ 各档 `apply_<档>_fallback`）才 `ready`（不因 `source` 是 `mapping` 或 `fallback①/②` 跳过）；池外 → `!STALE mapping=pool route=<值> not-in-pool` exit 1。池快照（`--key apply` 档路径）+ 扁平映射 → `!STALE mapping=single-route` exit 1；映射无 `apply` 键时跳过。
  - 扁平快照 + 池映射：`apply`/`apply_fallback` 仅在 `source=--model` 且 `overrides` 含 `apply`（整池扁平）时跳过池形态判定；其余来源 → `!STALE mapping=pool` exit 1。`vision`/`verify` 走既有逐键比对。
  - 扁平快照 + 扁平映射：同既有行为（`source=mapping` 时逐键比对）。
- 快照缺失 → exit 2（先 `preflight-apply --write-snapshot`）；`!KEY` / `!STALE` → exit 1，不按问题快照派发；未知/混合快照键 → `!SNAPSHOT` exit 2。
- `inherit`（映射为空或回退②）输出 `args={}`，由子代理按快照 `inherit` 自证（池快照详见快照内自证契约）。

## 恢复摘要与就绪窗口

`recover` 一次输出：`SEGMENT` 判段（未落档 `plan` / 已落档未完成 `apply` / 已归档或任务全勾 `done`）、`tasks` 勾选数、就绪窗口/在途波（三态见下）、登记簿（v4/legacy/missing）、快照（`snapshot=present` 含 `apply=` 摘要：池形态 `apply=pool(<快照中出现的档>)`，扁平形态为原值）、两材料、worktree 与 git 事实。登记簿与快照同目录 `/tmp/spec-flow/<change>/`（`progress.md` 与 `routing.md`），`preflight-apply`/`recover` 从此读。

就绪窗口三态（`preflight-apply` 与 `recover` 同口径）：

- **窗口**（可派发）：`WINDOW active=0 tasks=<k> ids=<id,…> parallel=<p>` + 窗口 `TASK` 行（`ids=`/`TASK` 用 tasks.md 解析 id）；`NEXT=执行：再加载 spec-apply，从就绪窗口继续（不重跑已完成任务）`。跨组按 tasks.md 文件序选出写范围互不相交的任务；有延后时追加一行 `DEFER n=<k> ids=<id(conflict=<id>)|id(cap),…>`——`conflict=`=与已选任务 `范围：` 重叠、`cap`=已达 `parallelism`。
- **active**（在途波）：登记簿有 `state=active` 条目 → `WINDOW active=<n> received=<m> tasks=<n> ids=…` + 活动 `TASK` 行（`received=`=其中已收回执 `src=receipt` 条数；`ids=`/`TASK` 用登记簿条目原文如 `T1.1@r2`）；`NEXT=执行：本波在途 <k>（等回执收口，不派下一波）`。
- **legacy**（全 tasks.md 无 `范围：`）：回退原 `GROUP`/`TASK` 行（含 `验证：` 续行），`NEXT=执行：再加载 spec-apply，从组 <n> 继续（不重跑已完成任务）`；旧变更走组序，不阻断在途。

- scope 来源：任务行 `范围：`，缺省回退登记簿该任务 scope；两处皆无（`missing`）或取值非法（`invalid`：花括号/glob/绝对路径/`..`）→ 该任务不入窗，报告 `!SCOPE missing|invalid <ids>（回读 tasks.md 补范围或人工调度，不猜）`；窗口为空且仍有未勾选任务时 lead 人工兜底。
- `parallelism` 来源：快照 `meta.parallelism`（1..64 整数），缺/非法按 3；`--write-snapshot` 时取映射文件值；脚本不硬编码在线并发上限（skill 按在线上限与映射值取小执行）。
- `TASK` 行上限 **12 行**（超出折叠为「…(+<k> 项未列出，见 tasks.md)」）；`WINDOW`/`TASK`/`DEFER` 单行 ≤ **200 字符**，超长截断；`tasks.md` 仍是权威。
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
