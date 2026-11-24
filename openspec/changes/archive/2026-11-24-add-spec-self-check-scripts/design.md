# Design

## Context

现状与动机见 `proposal.md`：四技能的自检/前置/恢复由模型逐项执行，两份 `refs/routing.md` 各含约 30 行重复内联脚本；恢复期读取 `tasks.md`（样本 7.3–14.4KB）与 `progress.md`（最大 16.5KB）。

约束：

- 四个 skill 实体在 `agent/skills/`，经 skctl 以 symlink 挂进 dsh 容器；脚本按 dotfiles 绝对路径调用即可，无需安装。
- dsh 容器 node v26.13.1、`openspec` 2.1.1；宿主 opencode 侧 node ≥20，脚本只用标准库。
- 不改 `dsh/spec-workflow.yaml` 键值、profile 白名单与既有 4 个脏文件；无 DSH 平台/插件改动。
- 仓库无 CI；验证 = `node --test` + 真实仓命令 + 负例 + `/tmp` 集成演练 + `openspec validate --strict`。

## Goals / Non-Goals

**Goals:**

- 机械事实由只读脚本确定性产出；决策、红线、三档回退仍归 skill。
- token 收益可量化：恢复摘要替代大文件读取、当前组提取、路由资料退出热路径、删重复内联脚本。
- 脚本不可用/不可解析时显式失败并保留人工兜底，不静默通过。
- 单测、真实文件守卫与 `/tmp` 集成演练能抓住「文档与脚本不一致」。

**Non-Goals:**

- 不覆盖 team 工具面自检、子代理 `ROUTE-ACK` 自证、模式/引擎/隔离/归档决策。
- 不做单一 `--stage` 大脚本；不在技能文档复制第二份解析逻辑。
- 不引入 npm 依赖、后台服务、插件或 DSH 平台改动。
- 不改映射/白名单值；不自动提交或归档。

## Decisions

**D1 六个分步入口 + 共享 `lib/`，而非单脚本或每 skill 复制**

- 入口：`preflight-plan` / `preflight-flow` / `preflight-apply` / `preflight-done` / `route-check` / `recover`；`route-check` 与 `recover` 是横切入口，四步各一入口。
- `lib/` 只放 `args/report/proc/git/openspec/skills/mapping/whitelist/routes/artifacts/registry/snapshot` 纯函数；入口各 30–50 行，只声明本步骤查什么与 `VERDICT`。
- 被否：单脚本 `--stage`（步骤边界模糊、参数面膨胀、单点回归半径大）；每 skill 自带完整脚本（解析复制 2–6 份，重演当前内联脚本漂移）。

**D2 路由自检用混合授权，而非纯静态或纯人工**

- 流程：`route-check --print-providers` 取映射涉及的 provider → `list_subagent_models` 逐 provider 取会话授权面 → 原始输出 heredoc 传 `route-check --authorized-stdin`。
- 脚本做两道比对：映射（含 fallback、`--model` 覆盖、快照路由）⊆ 会话授权面；映射 ⊆ profile `allowedModels`。
- 授权面不可用时显式 `--no-authorized` → `ok-static` + `!AUTH unchecked`，技能留痕并依赖派发错误 + 三档回退；`--authorized-stdin` 解析失败 → exit 2。
- 被否：纯静态（看不到会话授权漂移，虽然派发会报错但更晚）；纯人工（实测工具输出仅 1–3 行/provider，但人工子集比对仍会漏）。

**D3 行式有界报告 + 三档退出码**

- 段名 + `key=value`；`!` 问题行；末行 `VERDICT`；`preflight-*` ≤25 行、`route-check` ≤20 行、`recover` ≤35 行。
- 退出码 `0/1/2`：通过 / 确定问题 / 无法评估；`unchecked`、`parse-error`、`authorized-unparsed` 一律 2。
- 否决项：JSON 默认输出（键名重复、token 更多）；无界输出（恢复期反而变贵）。

**D4 当前组提取，但 `tasks.md` 仍是权威**

- `preflight-apply`/`recover` 输出 `GROUP <n> <标题>` + 本组未勾选 `TASK <id> <原文>`，含 `验证：` 续行；上限 12 行/200 字符。
- `parse=partial` 时技能必须回读 `tasks.md`；脚本报告 `source=tasks.md`，不写回、不改勾选。
- 被否：只给编号（模型仍要读全文）；把 tasks 复制成第二份持久文件（漂移风险）。

**D5 路由资料「阶段首读 + 异常再读」，而非每批读或永不读**

- 每阶段开始（含压缩后首轮）读一次 `refs/routing.md`；执行侧之后每批只跑 `route-check --snapshot`，规划侧不建快照、只要求不重读；路由报错、改道、快照缺失（仅执行侧）、读图时回读。
- 红线（显式 `provider`/`model`、快照优先、三档回退、子代理自证）保留在 SKILL §五/§八、`execution.md`、`coordination.md`，不随瘦身删除。
- 被否：纯异常时读（压缩后首轮可能缺规则）；维持每批读（热路径付费最多）。

**D6 快照由脚本显式生成，但默认仍只读**

- `--write-snapshot` 显式开启；目标必须解析到 `/tmp/spec-flow/<change>/routing.md`，越界 exit 2；原子写；重写保留并追加 history。
- 内容由映射 + `--model` 覆盖 + `engine`/`parallelism` 派生，写后必须 `route-check --snapshot` 校验。
- 被否：只打印让模型粘贴（保留严格只读，但仍有一次写调用与截断风险）；维持手写（`ROUTE-MISSING`/漂移风险不变）。

**D7 一个变更、两组任务、A 后硬停**

- Group A：脚本、解析、接入、测试、文档；Group B：`routing.md` 退出热路径、删除内联脚本、压缩 §二/`planning.md`。
- A 全绿后停下交审阅；B 可整体回退，A 仍满足「自检脚本化」。
- 被否：两个变更（多一轮提案/落档/归档仪式）；只做 A（放弃主要 token 收益）。

**D8 测试分层与真实文件守卫**

- 单测直接打 `lib/`；CLI 冒烟用 `spawnSync` 断言退出码与 `VERDICT`。
- 守卫测试读取真实 `dsh/spec-workflow.yaml` 与 `dsh/profiles/web/cordis.patch.yml`，形状变化即红。
- `/tmp` 集成演练：独立 openspec 项目 + 假变更，按四技能新文本顺序跑六条命令，断言当前组、快照写入、退出码；不派真子代理。
- 被否：只做静态 grep（抓不到文档与脚本不一致）。

**D9 不自动提交/归档**

- 实施保持在未提交工作区；A 后与 B 后各交一次 diff 摘要；归档由用户另行决定。
- 与仓内「用户审核后提交」纪律一致。

## Risks / Trade-offs

- **[混合授权粘贴错误]** → 解析失败 exit 2；可显式 `--no-authorized` 降级并留痕；脚本只接受可识别的 `provider/model` 行。
- **[定向解析器与 YAML 形状漂移]** → 大声失败 + 真实文件守卫测试；不静默跳过。
- **[快照写错污染派发]** → 仅显式开启 + 前缀断言 + 写后 `route-check --snapshot` 校验 + history。
- **[热路径瘦身丢安全信息]** → 红线保留在入口/执行/协调文档；异常再读；Group B 可整体回退。
- **[当前组提取造成副本漂移]** → 报告标注 `source=tasks.md parse=ok|partial`；`partial` 强制回读；不写回。
- **[legacy 登记簿无 v4 行]** → `format=legacy` + 不推断 active，技能按 v3 人工读取，不阻断在途变更。
- **[脚本增加维护面]** → 单一 `lib/`、单测与守卫覆盖；入口薄，解析不重复。
- **[环境缺 node/openspec/git]** → exit 2 + 人工兜底；不把「跳过」当通过。

## Migration Plan

1. Group A：创建工件后实现 `tools/spec-check/` 与四技能接入；跑单测/真实仓/负例/集成演练；停下交审阅。
2. Group B：A 通过后改 `routing.md` 加载策略、删内联脚本、压缩 §二/`planning.md`；测量 cp/行数/读取字节与工具调用数；人工复核红线完整性；不通过只回退 B。
3. 上线：技能按绝对路径调用脚本，无需安装；脚本缺失时技能按人工兜底继续，不阻断在途变更。
4. 回滚：新增文件与文本替换，`git revert` 即可；无数据迁移、无 profile/映射改动。

## Open Questions

无。所有会影响规格、方案或任务拆分的选择已在 grill 轮次中确定（范围、混合授权、热路径、任务提取、布局、交付、快照写、提交/审阅、验证深度）。
