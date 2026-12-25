# dsh (DeepSeek Harness) 配置

统一管理 dsh 的 profile 配置。自定义插件源码已独立成仓（`~/develop/person/dsh-plugins`），本目录只保留 profile 与其插件依赖清单。运行时数据（API Key、会话）不在本目录，见下文「挂载机制」。

## 目录结构

| 路径                               | 说明                                                                 |
| ---------------------------------- | -------------------------------------------------------------------- |
| `profiles/<name>/cordis.patch.yml` | 用户配置层（主题、默认模型、provider 等），每个 profile 一份          |
| `profiles/<name>/package.json`     | profile manifest：bundles 列表与树外插件依赖（按 tag 的 git spec，由 pnpm / dsh plugin 维护） |
| `commands/*.md`                    | 用户级斜杠命令源（symlink 到容器 `~/.dsh/commands/`，经 `dsh-plugin-user-commands` 热加载；spec-* 四件与 `/code-review`） |
| `install.sh`                       | 安装脚本：纳管旧布局 profile、保障目录，幂等可重复执行                |

## 挂载机制

dsh 容器（`~/develop/docker`）通过 compose volume 把 `profiles/` 挂进容器：

```
~/develop/dotfiles/dsh/profiles  →  /home/docker/.dsh/profiles
        （宿主，版本管理）              （容器，dsh profile 根）
```

- 映射的宿主路径由 docker 仓库 `.env` 的 `DSH_HOST_PROFILES_PATH` 配置
- dsh 在容器内读写的 `~/.dsh/profiles` 实际落盘到本仓库，改动双向即时可见
- `node_modules/`、`.plugin-manager/` 等运行产物会被 gitignore 忽略（依赖锁文件入库）；历史 `.pnpm-store/` 已随 pnpm store 三端统一清理（2026-12-23），统一后不再生成
- credentials、sessions、storages 等运行时数据仍在 `/data/dsh`（`DSH_HOST_DATA_PATH`），**不入库**

> **重要**：`/data/dsh/profiles` 是容器内 `~/.dsh/profiles` 的嵌套挂载点，容器运行期间
> 宿主侧**必须保留该目录，切勿删除**——删除会使容器内挂载失效，profile 会回落到宿主目录
> 并被 dsh 按模板重新初始化到宿主机。Docker 仅在容器启动时自动创建，`install.sh` 会主动保障其存在。

## 安装

```bash
sh ~/develop/dotfiles/dsh/install.sh
```

首次纳管：若 `/data/dsh/profiles` 下仍有旧布局的 profile 目录，脚本会将其移入本仓库。

修改 `cordis.patch.yml` 后：dsh 运行中（启用 HMR）会自动重载配置；否则重启容器生效：

```bash
cd ~/develop/docker && docker compose restart dsh
```

### 常用命令

```bash
cd ~/develop/docker

docker exec dsh dsh --profile web --dump-config          # 查看合成后的配置树（含各 patch 层）
docker exec dsh dsh --profile web --dump-config-schema   # 校验配置 schema（会 import 插件模块；0.2.2-rc.1 全局 exit 1 为既有 preset 4 条豁免，按条目核对）
docker compose logs dsh | grep "dsh web:"                # 取带 token 的启动 URL

# 注：`bin/dsh` 包装脚本已删除（dsh 不经包装脚本）；宿主侧一律 `docker exec dsh dsh …`
# 或 `~/develop/docker/run.sh dsh "dsh …"`，dsh 容器内直接 `dsh …`。
```

## 自定义插件（已独立成仓）

自定义插件不再放在本仓库，统一迁到 `~/develop/person/dsh-plugins`（pnpm workspace 单仓多包），并按 **GitHub tag** 安装：

| 插件 | 说明 |
| --- | --- |
| `dsh-plugin-multi-root-workspace` | 多工作区附加根；本 fork 含附加根播种与通用附加根 `commonRoots` |
| `dsh-plugin-git-graph-multi` | 单工作区多仓 Git Graph（上游 `@linxin666/dsh-client-ui-git-graph@0.4.5` 的 fork） |

开发与发布（新仓库 `README.md` 有完整说明，各插件文档在其目录内）：

```bash
cd ~/develop/person/dsh-plugins
pnpm install          # 装齐全部插件依赖（会触发各插件的 prepare 构建）
pnpm verify           # 发布前自检
pnpm release 1.0.0    # 同步版本 + 发布提交 + tag v1.0.0
git push origin main --tags   # 容器内可直接执行（dsh 容器已挂载宿主 ~/.ssh）
```

装到 profile（`#<tag>&path:` 同时指定版本与单仓子目录）：

```bash
docker exec dsh dsh plugin --profile web add \
  "github:exponentxqq/dsh-plugins#v1.0.0&path:plugins/dsh-plugin-multi-root-workspace"
docker exec dsh dsh --profile web --dump-config          # 校验配置可加载（安装冒烟探针；schema dump 有 4 条既有 preset error，不作门禁）
```

`dsh plugin add` 会自动完成两件事：

1. 把 git spec 写进 profile 的 `package.json` 依赖（tag 锁定的源码，安装时由 `prepare` 现场构建）
2. 因包声明了 `dsh.bundle`，自动把包名追加进 `dsh.profile.bundles` 列表并激活其 patch 层

移除：`docker exec dsh dsh plugin --profile web remove dsh-plugin-<name>`。升级 profile：改 spec 里的 tag → 重装 → 重启 profile。

两个常见阻碍：

- **构建授权**：git 来源要在安装现场跑 `prepare`，pnpm ≥10 默认拦下依赖构建脚本，首次 `add` 会以非 0 退出并把待决项写进 `dsh/profiles/web/pnpm-workspace.yaml`（`allowBuilds:` 下 `koffi`、插件包名等占位 `set this to true or false`）；改成 `true` 后重跑。
- **`insteadOf` 改写**：宿主 `~/.gitconfig` 的 `url.git@github.com:.insteadOf = https://github.com/` 会随只读挂载进入 dsh 容器，容器内 `git ls-remote` 被改写成 ssh——dsh 容器现已挂载宿主 `~/.ssh`，钥匙对 GitHub 可用时 ssh 直连正常；不可用时再把该段拆到宿主专属的 `~/.gitconfig-github-ssh` 并用 `[include]` 引回（容器读不到即静默跳过），或临时给命令加 `-e GIT_CONFIG_GLOBAL=/dev/null`。

本地开发调试仍可用 `link:`：`docker exec dsh dsh plugin --profile web add /home/xuqinqin/develop/person/dsh-plugins/plugins/<name>`（改源码重启 profile 即生效，无需发布）。

> `dsh-plugin-git-graph-multi` 与 `@linxin666/dsh-client-ui-git-graph` 共用 slot id（`git-graph`）与 `/git/*` 路由前缀，**不可同时启用**：先 `remove` 再 `add`。

### 附加根配置（profile 侧，仍在本仓库）

多根插件的附加根配置在 `dsh/profiles/web/cordis.patch.yml` 的 `multi-root-registry` 行：`seedRoots` / `seedPrimaryRoots` 是 opc 的跨仓联动根（docker / dotfiles / apigen / skills，主根 `/home/xuqinqin/develop/company/opc`）；`commonRoots` 里的 `~/.cache` 对**所有项目**生效，用于让 post-commit 的 codebase-memory 重建 hook（`cbm-hook-pending`、`cbm-hook.log` 与索引库）在会话沙箱内可写——不加入时该 hook 会因 EACCES 静默失败、索引停在旧版本。（opc 登记表里若还留着早先播种出的同名条目，在面板或 `/workspace-folders remove` 删一次即可，之后只剩通用条目。）`/home/xuqinqin/.docker/buildx` 同理，为 docker 仓 dsh 容器的 buildx 客户端状态目录授权（`docker compose build` 每次 build 都写 `activity/`；该目录由容器 identity 挂载宿主 `~/.docker/buildx`，理由见 `docker/compose/tools.yml` dsh volumes 注释）。

跨进程注意：同一 `$DSH_HOME` 同时只允许一个 DSH 进程持有根登记表，另一个进程显示 `registry-contended` 并 fail-closed（持锁者退出后刷新即接管）。

## OpenSpec 变更管理

本仓库根有 OpenSpec 根目录 `openspec/`（`config.yaml` 声明 `schema: spec-driven`、语言简体中文；结构标题与 SHALL/MUST 关键字保持英文）。规划工件与主规格都在这里版本管理：

```bash
cd ~/develop/dotfiles
openspec list                       # 变更列表
openspec validate <change> --strict # 校验工件
openspec archive <change>           # 评审通过后归档
```

> 与插件相关的规范工件（`dsh-multi-repo-git-graph` 主规格与三次变更的归档）已随插件迁到 `~/develop/person/dsh-plugins/openspec/`；本仓库 `openspec/` 保留空壳，供 dotfiles 自身的变更使用。
> 仓库内不写项目本地 openspec skills 副本（`openspec init --tools none`）——dsh / opencode 的 `openspec-*` skills 已由 skctl 全局装好，见下节。

## spec-workflow 固定工作流（四段：spec-plan 规划 / spec-workflow 编排衔接 / spec-apply 执行 / spec-done 终末）

固定 spec 驱动流程：**独立双线规划 → 差异收敛与分歧复算 → 代码设计 → 落档 → 子代理执行 → 验证归档提交**；进度载体只有工件（`openspec/changes/<change>/` 与 `tasks.md` 勾选态），压缩上下文或重启会话后可从工件无损恢复。

**拆分结构**：规划半程（阶段 1→2，至落档提交）独立为 skill `spec-plan`——可经 `/spec-plan` 单独使用（只要规划不要实现），也被 `spec-workflow` 委托作为其阶段 1→2；执行半程独立为 skill `spec-apply`（阶段 3 批次执行：双引擎/三模式/核对与审核-提交分离）——可经 `/spec-apply` 单独使用，也被 `spec-workflow` 衔接后委托；终末半程由 `spec-done` 承载（阶段 4 验证归档链 + 收尾闭环），执行完成后编排层自动委托；`spec-workflow` 保留全流程编排、衔接（模式/引擎/执行环境决策）与恢复协议判段路由。规划方法论（双线模板、收敛判据、设计深度契约）以 spec-plan 为唯一权威源。

### 文件

| 文件 | 作用 |
| --- | --- |
| `agent/skills/spec-plan/SKILL.md` | 规划半程本体（执行手册），skill 名 `spec-plan`；阶段 1→1.5→1.7→1.72→2，落档提交即收尾 |
| `agent/skills/spec-plan/refs/planning.md` | 双线派发模板与回执核对、前置检查展开、代码设计环节（栈识别与 writer skill 接线、深度契约、三档分降）、落档细节（四件套、批次契约、**组=执行审核批次**）——阶段 1/1.7 派发前与落档时读取 |
| `agent/skills/spec-plan/refs/convergence.md` | 阶段 1.5 六步判据与 `grill-me` 设计树/前沿分轮方法——**阶段 1.5 读取** |
| `agent/skills/spec-plan/refs/routing.md` | 规划键（lineA/lineB/panel/design/challenge/vision）路由、图片能力、白名单、三档回退、路由自检（`route-check`）——**阶段开工首读；异常再读** |
| `agent/skills/spec-plan/refs/failure-modes.md` | 规划侧失败处置（grill-me 降级、规划线/设计线失败、栈识别三选一、writer 加载失败）——**异常时读取** |
| `agent/skills/spec-workflow/SKILL.md` | 全流程编排与衔接半程本体，skill 名 `spec-workflow`；执行/终末为委托指针 |
| `agent/skills/spec-workflow/refs/failure-modes.md` | 衔接与编排侧失败处置——**异常时读取** |
| `agent/skills/spec-apply/SKILL.md` | 执行半程本体（执行手册），skill 名 `spec-apply`；阶段 3 批次执行：双引擎/三模式/核对与审核-提交分离 |
| `agent/skills/spec-apply/refs/execution.md` | 执行引擎编排与三模式、**审核-提交分离**、干净窗口验收两步法、执行期留痕与工件维护、分仓提交、凭据纪律、提示模板（**含 writer skill 加载指令**）、回执格式、team 任务板——**首次派发前读取** |
| `agent/skills/spec-apply/refs/routing.md` | 执行键（apply/verify/vision）路由、白名单、三步回退、路由快照与自检（`route-check`）——**阶段开工首读；异常再读** |
| `agent/skills/spec-apply/refs/failure-modes.md` | 执行侧失败处置（Team 模式未开启回退、具名派发失败/卡死、凭据缺失明确失败）——**异常时读取** |
| `dsh/commands/spec-flow.md` / `dsh/commands/spec-plan.md` | 两个命令薄壳，加载对应 skill 并把 `$ARGUMENTS` 代入正文 |
| `dsh/commands/spec-apply.md` | 执行半程命令薄壳，加载对应 skill 并把 `$ARGUMENTS` 代入正文 |
| `dsh/spec-workflow.yaml` | 阶段模型路由与引擎偏好（四段共用单一文件，见下） |
| `tools/spec-check/` | 分步自检脚本（`preflight-*` / `route-check` / `recover`），只读零依赖——见下节「自检脚本（分步）」 |

### 自检脚本（分步）

`tools/spec-check/` 提供七个**按步骤分开**的只读、零依赖入口（Node ≥ 20；按仓库绝对路径调用，无需安装、无构建步骤）：

| 入口 | 消费方 | 覆盖 |
| --- | --- | --- |
| `bin/preflight-plan.mjs` | spec-plan §二 | OpenSpec 根、变更存在性、git 脏文件、`openspec-propose`/`openspec-explore`/`grill-me` 能力 |
| `bin/preflight-flow.mjs` | spec-workflow §二 | 同上 + `spec-plan`/`spec-apply`/`spec-done`/`openspec-verify-change`/`openspec-archive-change` |
| `bin/route-check.mjs` | 四段共用 | 映射（含 fallback、`--model`、`--snapshot`；`apply` 池形态逐档展开，覆盖各档主路由与 fallback）⊆ 会话授权面与 profile `allowedModels`；`--image-key` 读图能力 |
| `bin/dispatch.mjs` | spec-apply 派发 | 读快照输出本轮 `provider`/`model`、可复制 `args=` 与提示首行（池形态须传 `--tier <档>`，输出首行带 `tier=`、提示路由键 `apply/<档>`）；核对快照与映射是否过期（池形态按池成员判定，不看 `source`；仅 `--model apply=` 整池扁平的扁平快照例外，仅他键覆盖不豁免） |
| `bin/preflight-apply.mjs` | spec-apply §二 | 四件套、两材料、就绪窗口与任务、执行环境、路由快照、登记簿、writer 记录 |
| `bin/preflight-done.mjs` | spec-done §二 | 归档状态（`list --all` + archive 目录）、任务勾选、worktree/分支/脏文件、`--probe` 合并状态 |
| `bin/recover.mjs` | spec-workflow §五恢复 | `SEGMENT`、就绪窗口、登记簿、快照、两材料、worktree、git 事实 |

**报告契约**：行式 `key=value` + `!` 问题行 + 末行 `VERDICT`；退出码 `0` 通过 / `1` 确定问题 / `2` 无法评估——`unchecked`、`parse-error` 永不视为通过，`parse=partial` 必须回读 `tasks.md`。报告有界：`preflight-*` ≤ 25 行、`route-check` ≤ 20 行、`dispatch` ≤ 12 行、`recover` ≤ 35 行且 ≤ 6KB，不打印文件全文。

**路由授权（混合）**：阶段开工先 `route-check --print-providers` → 逐 provider 调 `list_subagent_models` → 把 `provider=<id> model=<id>` 行经 heredoc 传 `--authorized-stdin`（映射与 `--model` 覆盖 ⊆ 会话授权面且 ⊆ `allowedModels`）；工具不可用时显式 `--no-authorized`，输出 `ok-static` + `!AUTH unchecked`，技能须留痕并依赖派发错误 + 三步回退。授权面阶段开工核对一次；每批次派发前跑 `dispatch --change <change> --key apply [--tier <档>]`（同一次调用拿到快照路由与可复制参数，替代 `route-check --snapshot`）：扁平/已整池扁平化快照用 `--key apply`，池形态快照必传 `--tier <档>` 取 `apply_<档>`（档由主会话逐任务判定，判据表唯一权威源在 `spec-apply` 的 `refs/routing.md`）。

**快照写入**：默认只读；仅 `preflight-apply --write-snapshot`（或 `recover --write-snapshot`，仅执行段）由映射 + `--model` 覆盖派生，原子写入 `/tmp/spec-flow/<change>/routing.md`，拒绝该前缀之外的路径，重写保留 `history`；映射 `apply` 为池形态时按配置档派生 `apply_<档>`/`apply_<档>_fallback` 池快照，扁平形态仍派生 `apply`/`apply_fallback` 扁平快照（两形态不混写，切换记 `history`）；写后必须 `dispatch --change <change> --key apply [--tier <档>]` 校验（池快照必传 `--tier <档>`；仅 `--model apply=` 整池扁平的扁平快照不做池形态过期判定，池快照仍按池成员判定）。

**恢复摘要**：`recover --change <change>` 输出判段与就绪窗口（`WINDOW active=<n> received=<m>`=在途波 + 窗口 `TASK` 未勾选任务原文行、冲突/超限 `DEFER` 延后行，12 行 / 200 字符上限），替代全文读 `tasks.md` 与 `progress.md`；旧变更任务无 `范围：` 字段时回退 legacy 输出（`GROUP` 行按组序 + 未勾选 `TASK`），`registry=legacy` 明示且不推断 active，`parse=partial` 强制回读 `tasks.md`。脚本缺失或 exit 2 时，技能执行原人工检查项并在留痕注明「脚本未校验」，不阻断在途变更。

**热路径读法（阶段首读 + 异常再读）**：两份 `refs/routing.md` 只在**阶段开工**读一次并立即由 `route-check` 自检接管；逐批次派发**不再重读**，仅在失配、三步回退、`/compact` 或新会话、快照缺失等异常时回读。热路径因此只剩：开工一次自检、每批次一次 `dispatch` + 一次派发；恢复走 `recover`，不全文读 `tasks.md`/`progress.md`。**压缩属异常**：压缩后首轮必须重读 `refs/routing.md` 并重跑 `dispatch`，不凭摘要里的路由值派发。

**派发参数（为什么必须有 `dispatch`）**：`subagent` 的 `provider`/`model` 是可选参数——省略时 dsh 用**父会话路由**补全（`dsh-subagent` 的 `resolveChildAgentOptions`），子代理就会跑成主会话模型且不报错。`dispatch` 把快照变成可复制的 `args=`，派发时原样传入（池形态快照须传 `--tier <档>`，提示路由键为 `apply/<档>`；扁平与整池扁平化快照输出与旧一致）；提示只写路由键与快照路径、**不写期望模型**，子代理回执首行自报其系统提示里的实际模型（`ROUTE-ACK model=<实际>`）——主会话在提示里预填模型会让自证失效。

测试：`node --test tools/spec-check/test`（单测 + `/tmp` 独立项目集成演练；仓库工件零写入）。契约与示例见 `tools/spec-check/README.md`。

### 入口与委托

八个等价入口（四对）：skill `spec-workflow`（全流程，按描述触发）与 `/spec-flow`；skill `spec-plan`（只规划）与 `/spec-plan`；skill `spec-apply`（只执行）与 `/spec-apply <变更名>`；skill `spec-done`（终末）与 `/spec-done`。薄壳正文经 `dsh-plugin-user-commands` 从 `~/.dsh/commands/` 现读，调用参数以 `$ARGUMENTS` 全文代入。`/spec-flow` 遇新需求时委托 spec-plan 完成阶段 1→2（转发 `--parallel` 与规划键 `--model`，已预置不重问），落档提交后由 spec-workflow **衔接（模式/引擎/执行环境）**并委托 spec-apply 执行，全部完成后自动委托 spec-done 收口归档链——全流程体验不变；`/spec-plan` 落档提交即收尾，告知 `/spec-flow continue <变更名>` 接续。

`/spec-flow` 参数：`<需求描述>`｜`continue <变更名>`（接续，跳过已完成规划与落档）｜`--parallel`（转发）｜`--auto`/`--step-task`/`--step-group`｜`--engine team`｜`--model <阶段>=<provider>/<模型>`（执行键 apply/verify 本地消费；规划键转发）。`/spec-plan` 参数为其规划子集（`<需求描述>`、`--parallel`、规划键 `--model`）。

### 规划半程（spec-plan 承载）

1 独立双线规划（**两条方向不同、各自完整的独立规划线，不是分工**：A 线 = 需求与价值、范围与边界；B 线 = 实现与约束、反例与风险；各自产出**同一套 7 字段完整轻量草案**——目标与非目标、范围与边界、方案与取舍、任务拆分草案、验证思路、风险与未知项、假设清单；**互不读取对方产物、不共享中间结论**；待决问题经中转协议上浮）→ 1.5 差异收敛与分歧复算（**共识 / 分歧 / 单边遗漏**三分类，单边项逐项核验不丢弃；可查证分歧自行裁定不问用户；影响走向且无法查证的分歧派第三条独立子代理复算（键 `panel`，不以既有草案为输入）；决策项按 **`grill-me` 设计树/前沿法**提问——只问前沿、≤5 问/轮附推荐、答完重算前沿，前沿为空或用户确认共识才收敛）→ 1.7 代码设计（**恒派 fresh 子代理**（键 `design`），不随阶段 1 编排模式变化；派发前主会话做栈识别（`pom.xml`/`build.gradle*` 含 `spring-boot` 判 Spring、`nuxt.config.*` 或 package.json 依赖含 `nuxt` 判 Nuxt，monorepo 子包一并探测，双命中全加载），设计子代理**先加载栈对应 writer skill**（纯文档/技能类默认 `writing-skills`；Spring/Nuxt 按判据点名），未命中问用户三选一；产出 `/tmp/spec-flow/<change>/code-design.md` 深度契约六字段（触达面清单 / file:line 证据锚 / 接口与数据形状 / 决策记录附被否反例 / 逐任务组实现要点 / 假设与未决项）+ 二行为约束；**栈识别结论写入落档 design.md 决策记录**——执行侧从工件读取，接续恢复不丢失）→ 1.72 方案质疑（fresh 具名子代理按 `challenge` 键攻击已定型方案；结论附录入 `code-design.md`；翻案级上浮用户；三档分降同 1.7）→ 2 落档（`openspec-propose` 产四件套、`openspec validate --strict` 零告警、工件单独提交；**tasks 分组 = 执行审核批次**，组内单任务合法、分组兼顾审核节奏；落档即停，不涉及执行模式，告知 `/spec-flow continue` 接续）。

**代码设计三档分降**（阶段 1.7 派发前判定）：**L2 全深度**（默认）六字段与二行为约束全部执行；**L1**（触达面 ≤2 文件且无新接口）字段 ③④⑤ 与验证映射单行简述，①⑥ 与二行为约束恒成立；**L0**（trivial：单文件 + 无接口变更 + 无逻辑分支变化）豁免 fresh 派遣，主会话 inline 一行断言落档并标注「未触 writer 约束」，涉分层/拆分/接口即升档；`code-design.md` 产物 schema 恒在。

### 执行半程（spec-apply 承载）

执行双引擎：`subagent`（默认）每任务具名 fresh 子代理（`subagent(name="apply-<组>-<任务>")`——即返名、完成通知自动递送；提示自包含：任务原文、design 该组实现要点**逐字引用**、验证句、写范围、**栈对应 writer skill 加载指令**——从落档 design.md 决策记录点名，无从取得则重识别一次），auto 写范围就绪窗口跨组并发、波次收口（每波全回执→轻核对→干净窗口逐任务验证句+diff 通过才勾选）；step 保持组序；主会话按验证句 + diff 核对通过才勾选任务；`team`（可选，需根会话开启 Team 模式）Lead 用 `team_task_create` 发布任务板（`blocked_by`/`write_scopes`），具名 implementer CAS 认领（**任务卡含同款加载指令**），审核反馈走消息保留上下文；**无成员上限概念**（并发受 `maxActiveSubagents`/映射 `parallelism` 约束）；**未开启或创建失败回退 subagent 并留痕**；**引擎允许批次间切换（含 team↔subagent），切换与原因留痕**。

**执行纪律（component:ai 实证沉淀）**：①**审核点与提交点分离**——任何模式完成后不自动提交，停留呈证（批次号/任务号/改动文件/验证输出摘要/diff stat）等用户审核确认，确认后才提交（用户明确豁免审核时除外；主会话核对通过 ≠ 审核通过）；②**干净窗口验收两步法**——确认无并发构建进程 + 验证任务无 SKIPPED 且真实 executed（如 gradle 口径 `N actionable tasks: N executed`），不以 BUILD SUCCESSFUL 字样判定通过；③**分仓提交**——嵌套独立 git 子仓的代码改动与根仓工件改动分别提交、不跨仓混提；④**真实凭据只经参数/环境变量传入进程**，绝不写入入库文件/日志/提交信息，凭据缺失以明确报错失败；⑤**执行期留痕与工件维护**——组收尾把 `code-design.md` 对应组段更新为终形态、运行规则以 R<n> 编号条目留痕（tasks.md 附录或 diff-matrix 执行期章）、证据落 `/tmp/<项目>-evidence/` 易失目录不入库。

三模式与提交节奏：`auto` 批次间不打断（硬停四条件除外：不可逆/安全敏感/工作区外副作用/计划彻底失效）、**全部完成后停留呈证**；`step-task` 每任务、`step-group` 每批次停留审核——**提交都在用户确认后**（step 每批次一次，auto 收尾一次）。另两次固定提交：落档工件在落档完成时单独提交、归档在验证通过后单独提交——互不混提。**中途恢复（auto 尤甚）**：勾选任务的改动尚未提交属预期——先对现存 diff 跑该任务验证句，通过即保持勾选、不重派子代理，不通过才回退该勾选并报告。

### 子代理 ↔ 用户交互（中转协议）

平台约束：子代理（含 Team 模式成员）**都不能直接向用户提问**——其调用提问工具会被 `DELEGATED_CALLER` 拒绝（官方文档要求「在最终结果中包含尚未解决的决定」）。**中转**是让子代理**事实上能与用户交互**的官方可行路径：子代理把需用户拍板的决策（问题 + 选项 + 推荐 + 影响面）写入产物「待决问题」节并在回执中**上浮**，不自行假设 → 主会话收到后**立即代问用户**（≤5 问/轮，每题附推荐答案）→ 按引擎**两档回送**：

| 引擎 | 回送路径 | 子代理上下文 |
| --- | --- | --- |
| `team` | 经 `send_message(agent="<name>")` 把答复回送**同一成员**（同实例续话） | 保留，可多轮往返 |
| `subagent` | `send_message(agent="<name>")` **同实例续话**（保留上下文），实例不可恢复才冷兜底重派 `-r2` | 保留；不可恢复时重建 |

上浮时机按半程分流：规划线上浮**并入阶段 1.5 统一提问**、设计线上浮**并入落档分歧点提问**（spec-plan 承载）；执行期上浮**当批次即时代问**（spec-apply 承载）。用户明确授权「按假设清单推进」时跳过代问，并在产物中标注已授权假设。

### 阶段模型路由（`dsh/spec-workflow.yaml`）

映射文件是**唯一真源**：本节只描述键的语义、优先级与失败处置，`provider` / `model` / `fallback` 的实际值见 `dsh/spec-workflow.yaml`——换模型或换通道只改映射文件，不需要改本文。映射文件另有两个非路由键：`engine`（执行引擎，默认 `subagent`）与 `parallelism`（同组并行上限），默认值同样以文件为准。

**分档策略（按角色，不绑型号）**：规划/设计 = **质量锚点**（错误会级联且无法自动发现，不降档）；执行 = **套餐主力**（调用量最大，四道兜底 + 三步回退）；验证/视觉 = **套餐内最低成本通道**。每个规划键的兜底方向以映射文件为准（异家兜底，避免同通道同时不可用）。**进一步多用套餐的开关**：把 `lineB` 主路由也换成套餐通道（异构第二线，代价是 B 线质量下降、收敛仍由质量锚点主导），改一行即可。

**通道定位**：`zcode-plan` = 套餐 PAT 折扣通道（主力）；`zai` / `zai-coding-cn` = 直连通道（备用/异构）；`deepseek-official` = 质量锚点通道；`opencode-go` = 执行主力通道。换通道同样只改映射文件。

优先级 `--model` 参数 > 映射文件 > 继承会话模型（`--model` 只覆盖主路由，`fallback` 只写在文件里）；各键应用点：

| 键 | 应用点 | 消费方 |
| --- | --- | --- |
| `lineA` / `lineB` | 阶段 1 两条独立规划线的子代理（仅并行编排派子代理时适用，串行由主会话自身依次完成） | spec-plan |
| `panel` | 阶段 1.5 的**分歧复算线**：仅在出现无法查证且影响方案走向的分歧时派第三条独立子代理 | spec-plan |
| `design` | 阶段 1.7 **代码设计子代理**：恒派 fresh，派发前栈识别、先加载栈对应 writer skill，未命中问用户三选一 | spec-plan |
| `apply` | 阶段 3 执行任务子代理（**两引擎均适用**：team 成员即具名子代理，按本键路由选模型，不受 Lead 模型锁定）；映射值支持扁平单路由或 `pool` 池形态（固定档名 `light`/`standard`/`heavy`，允许子集、每档独立 fallback，`pool` 仅允许用于本键），池形态由主会话**逐任务判档**后以 `--tier <档>` 取该档路由（判档判据表唯一权威源在 `spec-apply` 的 `refs/routing.md`，此处只指路不复述） | spec-apply |
| `verify` | 阶段 4 归档前验证子代理 | spec-done |
| `vision` | **读图覆盖路由**（能力键，不改变阶段划分）：子代理需图片输入而该阶段路由不支持图片时忽略阶段路由、改用它 | spec-plan/spec-apply 共用 |

**图片输入能力**：路由是否支持读图由 dsh 内置 pi-ai provider 数据的 `input` 字段决定（`vision` 键就是为此准备的能力键）。规划/设计主路由原生支持读图，无需改道；执行期子任务需读图（截图、设计稿、渲染结果）时改走 `vision`；落到不支持图片的路由遇读图会报 `does not declare image input`（能力事实非故障，不重试、改路由）。**换模型或换通道后需复核该能力**（provider 目录的 `input` 字段是唯一依据）。

落档与归档在主会话进行，模型由用户自行切换。**主会话分段切换建议**：规划段保持质量锚点通道（默认串行规划、1.5 收敛、落档判断都在主会话）；到衔接点提示「如需切换主会话模型请现在切换」时切到套餐主力通道跑执行半程与收尾（team 成员即具名子代理，`apply` 键两引擎均适用——成员按映射路由选模型，不受 Lead 模型锁定）。

**执行质量升级开关**：某批次反复验证失败/返工时，本轮用 `--model apply=<provider>/<model>` 覆盖为质量锚点（整轮生效；映射 `apply` 为池形态时**整池扁平**回单路由——写扁平快照、派发无需 `--tier`）；或临时改映射文件后重派。

**reasoning effort**：subagent 路由不携带 effort、取 provider 默认。profile 已显式配置 `llm-deepseek.reasoningEffort: max` 与 pi-ai `providers.{zai,zai-coding-cn,zcode-plan,opencode-go}.reasoning: max`（**pi-ai 的字段名是 `reasoning`**，此前误写为 `reasoningEffort` 不生效，已修正）——**profile 改动需重启 dsh 生效**；映射文件（本 YAML）改动在下一次派发即生效。

**压缩后的路由持久性（执行/验证，实测沉淀）**：`/compact` 后若下一轮由子代理消息或用户「继续」触发，skill 不会重载、compact 摘要又可能把派发示形压成**无路由的简写**——而 `subagent` 省略 `provider`/`model` 时会**静默继承主会话模型**（白名单只校验显式路由，不拦继承）。工作流因此把路由持久化：

- **路由快照**：spec-apply 开工用 `preflight-apply --write-snapshot` 把已解析路由写入 `/tmp/spec-flow/<change>/routing.md`（`apply` 键两种形态二选一——扁平 `apply`/`apply_fallback`，池 `apply_<档>`/`apply_<档>_fallback`（`<档>` ∈ `light`/`standard`/`heavy`）；另有 `vision`/`verify`（两形态通用）/`engine`/`parallelism` + 来源）；映射文件仍是唯一权威，快照只是本次运行的已解析副本，**不是第二真源**。
- **派发必填**：每次派发显式传 `provider`/`model`（池形态快照还须传 `--tier <档>` 取 `apply_<档>`，提示路由键为 `apply/<档>`），提示含路由键与快照路径；仅映射为空/回退②才按 `inherit` 派发并在登记行留痕。
- **子代理自证**：子代理开工读快照本键、比对系统提示 `powered by <model> model`：池形态按**池成员判定**——本键（`apply_<档>`）为 `inherit` 时回执 `ROUTE-ACK`；否则实际模型 ∈ 池成员集（快照内各档主路由 ∪ 各档 fallback）即回执 `ROUTE-ACK`（池内非本档仅留痕 `POOL-MEMBER`，不重派），池外停手（`ROUTE-MISMATCH`）而不是错模型跑完；单路由键（扁平 `apply`/`vision`/`verify`、`--model apply=` 整池扁平）须与本键路由一致或 `inherit`（`inherit` 也 ACK）；v3/无快照走 `ROUTE-LEGACY` 放行（不阻断在途变更）。
- **漂移留痕**：登记簿 v4 逐行记 `route=`；已漂移但验证合格的任务不重跑，`reason=ROUTE-DRIFT actual=…` 留痕并在呈证报告。
- 实证锚：benchmark T7.3 一个变更内 47 次派发中 **30 次**因压缩丢路由（2026-11-24T17:10+08:00 复算）、子会话实际跑在主会话模型上（`apply-6-2` 起连续缺失）——该机制即为此而设。

> **白名单一致性**：显式路由（含 `fallback`）必须已在 web profile `cordis.patch.yml` 的 `subagent-model-selection-settings.allowedModels` 内，映射文件键值须始终是其子集——`apply` 为池形态时**覆盖全池**（各档主路由 ∪ 各档 fallback 均须白名单命中）；不在白名单时调用报 `child LLM route "…" is not allowed for this Session`。按**三步回退**处置：`fallback` 重派一次 → 回退继承会话模型 → 报告并暂停（不反复重试）。启用只需覆盖 `subagent-model-selection-settings` 一条（`enabled: true` + `allowedModels`）；`tool-subagent` 的 `modelSelectionSettings` 由各 agent 预设层自带 `true`，profile 补丁再覆盖只会落到被禁用的宿主行、无实际效果。**注意：省略 `provider`/`model` 的派发不走这份校验**（直接继承父路由）——白名单只约束显式路由，工作流侧必须显式传并由子代理自证（见上段「压缩后的路由持久性」）。
>
> **出处（这是 DSH 的会话级授权，不是本工作流自设的约束）**：机制在 `@deepseek-ai/dsh-tool-subagent` 的 Host 设置 `subagent-model-selection-settings`——会话创建时把 `allowedModels` 写成 `subagent/model-selection-policy` 投影事件，派发时 `assertAllowedModelSelection` 逐一比对精确路由。只有两态：名单启用 = 只允许精确列表；名单关闭或未挂载 = **只允许父会话当前 provider/model**（无 allow-all 形态，核查至上游 0.2.3-alpha.2 仍如此）。因此删掉名单不会解除限制、只会退化成仅父路由——保留名单并手工维护是当前唯一合理形态；把新模型加进 profile 路由后要被子代理显式选中，仍需同步加进 `allowedModels`（会话创建时读取，新会话生效）。
>
> **生效时机**：开关与白名单在**会话创建时**读取——改完配置**新建会话**即生效（实测无需重启 dsh）；**既有会话不会中途获得该能力**（旧会话里派发报 `child model selection is disabled for this tool instance`，换新会话即可）。映射路由 ⊆ 白名单与授权面的自检命令：`node tools/spec-check/bin/route-check.mjs`（见上节「自检脚本（分步）」）。

### 宿主操作（新增命令 / skill 后各一次）

```bash
# 1. 命令薄壳：源本在仓库，容器 ~/.dsh/commands/ 放 symlink（落盘宿主 /data/dsh/commands/）
mkdir -p ~/.dsh/commands
ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/spec-flow.md ~/.dsh/commands/spec-flow.md
ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/spec-plan.md ~/.dsh/commands/spec-plan.md
ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/spec-apply.md ~/.dsh/commands/spec-apply.md
ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/spec-done.md ~/.dsh/commands/spec-done.md
# /code-review：通用代码评审（自 opencode agents/code-reviewer.md 迁移，源文件保留）
ln -sfn /home/xuqinqin/develop/dotfiles/dsh/commands/code-review.md ~/.dsh/commands/code-review.md

# 2. skill 登记进 skctl 聚合层（机制见下节「skill 复用」）
node ~/develop/dotfiles/tools/skctl/src/cli.ts install ~/develop/dotfiles/agent/skills/spec-workflow
node ~/develop/dotfiles/tools/skctl/src/cli.ts install ~/develop/dotfiles/agent/skills/spec-plan
node ~/develop/dotfiles/tools/skctl/src/cli.ts install ~/develop/dotfiles/agent/skills/spec-apply
node ~/develop/dotfiles/tools/skctl/src/cli.ts install ~/develop/dotfiles/agent/skills/spec-done

# 3. 无需重启：symlink 建好、skctl 登记后即时可用（已实测，通常无需重启 dsh）
#    命令面板未出现时，先在当前会话执行内置 /commands-reload 手动重扫（插件热加载，见下节）
#    仍不可见再兜底重启容器：
cd ~/develop/docker && docker compose restart dsh
```

校验：命令面板出现 `/spec-flow`、`/spec-plan`、`/spec-apply`、`/spec-done`，skill 列表出现 `spec-workflow`、`spec-plan`、`spec-apply`、`spec-done`（已实测，运行中的 dsh 即时可见）；`subagent` 工具的模型字段需新会话/重启后才出现。

## skill 复用（与 opencode 同源，经 skctl 聚合）

dsh 原生支持 Agent Skills 标准（`<dir>/<name>/SKILL.md` + `name`/`description` frontmatter）。
三个 profile 均已启用 skill 工具链（`skill-filesystem` + `tool-skill`），扫描根为容器内
`~/.agents/skills`——由 compose 把 skctl 聚合层只读挂载进来（`.env` 的 `SKCTL_STORE_PATH`）：

- **单一聚合层**：`~/.local/share/agent-skills/skills`（skctl 维护）。自写 skill 实体在
  `dotfiles/agent/skills/`（symlink 登记），外部 skill 为 git 源拷贝（记录 commit，可 update）；
  opencode 经 `~/.agents/skills` 读同一层
- **增删/更新 skill**：一律用 skctl（命令见 `agent/skills/README.md`）。该挂载是宿主聚合层的
  只读 bind mount **实时视图**（`findmnt` + md5 实测），宿主变更**即时可见**，运行中的 dsh
  **即可加载新 skill，通常无需重启**；命令插件亦带热加载（`watchTargets()` 防抖重扫 + 重新 arm），
  新命令同样即时注册——命令面板未出现时先执行内置 `/commands-reload` 手动重扫，
  仍不可见再兜底 `docker compose restart dsh`
- **MCP 依赖型 skill**（`codebase-memory`、`analyzing-elastic-logs`、`context7-mcp`）：
  描述可见但对应 `mcp__*` 工具未接入，模型自行降级；后续按「MCP 接入」一节各加一条
  insert patch 即可启用（dbx 已接，现为 opc 项目级，见下节）
- skill 的 `name`/`description` 常驻 system prompt，正文由模型按需通过 skill 工具加载

### openspec skills

`openspec-*` 共 7 个（core 6 + verify，选 verify 作交付前校验关口），经 skctl 从
[Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) 的 `skills/<name>` 安装，
升级 `skctl update`。正文驱动 `openspec` CLI：容器内已随镜像预装
（`containers/tools/dsh/Dockerfile`，`ARG OPENSPEC_VERSION` 可 pin）；**宿主机未装**，
opencode 侧触发时 CLI 缺失会降级，需要时 `npm i -g @fission-ai/openspec`。
剩余 5 个扩展 skill（`new`/`continue`/`ff`/`bulk-archive`/`onboard`）需要时用 skctl 补装。

> **环境层边界**：dsh 启动时会读取 cwd 的 `.env` 作为环境层，并禁止其中出现 `DSH_*` 变量
> （只允许来自启动环境）。因此不要在含 `DSH_*` 的 `.env` 目录（如 `~/develop/docker`）下
> 启动应用；`dsh plugin` 管理命令、web 服务（容器 ENTRYPOINT 启动）不受影响。
> `docker exec dsh dsh <app>` 的默认工作目录是 `${HOST_PROJECT_PATH}`（无 `.env`），
> 需要换目录时用 `docker exec -w <dir> dsh dsh <app>`。

## MCP 接入（dbx：opc 项目级）

dbx MCP 已从**用户级**（三个 profile 的 `cordis.patch.yml` 各一条 `mcp-dbx` insert，对所有
工作区可见）迁到 **opc 项目级**配置 `~/develop/company/opc/.dsh/mcp/dbx.yaml`（opc 仓
`.gitignore` 忽略 `.dsh`，属机器本地配置、不入库）：由 `dsh-plugin-project-mcp` 扫描并按
工作区隔离，**只有 opc 工作区**（主根，或以 opc 为附加根）的会话可见 `mcp__dbx__*`。
三个 profile 均已安装该插件（web 原有；acp/headless 随本次迁移补装）。原 insert 已从三个
profile 删除，并在原位以注释保留——确需恢复全局 dbx 时取消注释即可，但**勿与项目级同名
配置并存**（profile 行先占住 serverName，项目侧那台会被记 error 跳过）。

- **项目级 MCP 机制**：`dsh-plugin-project-mcp` 扫描每个工作区根（含附加根）的 `.dsh/mcp/`，
  每文件一台服务器、`serverName` 默认取文件名，支持 `${VAR}` 环境展开、文件热重载与
  `/mcp-reload` 兜底；隔离为 fail-closed（无归属会话看不到任何项目 MCP 工具）。该插件是
  纯宿主面，web/acp/headless 均可安装。现成参考：`opc/.dsh/mcp/figma.yaml`
- **给其他项目接 dbx**：在该项目根建 `.dsh/mcp/dbx.yaml`（结构同 opc），工具名同为
  `mcp__dbx__<tool>`；同一 `serverName` 全局只有一处胜出，跨项目并存需改名
- **patch 语法要点**：覆盖已有 loader（如翻转 `disabled`）直接写 `- id: ...` 条目；
  插入全新 loader 必须用 `- insert: [条目]` 包装，裸写新 id 会被静默忽略
- MCP server 包已烘进镜像（`ARG DBX_MCP_VERSION`），`npx` 启动秒起、无网络下载；
  初始连接失败不阻断 dsh 启动（该 server 的工具不出现，日志有错误）
- opencode 侧的同名 MCP 在 `~/.config/opencode/opencode.jsonc`（`DBX_WEB_URL` 为
  `localhost:4224`，走宿主端口映射），两端各自独立配置，不受本次迁移影响

## 升级注意

dsh 处于 developer preview，官方声明存在破坏性变更。升级 `DSH_VERSION` 前：

1. 提交本仓库改动（`git status` / `git diff`）
2. 备份 `/data/dsh`（credentials、sessions）
3. 升级后执行 `--dump-config`（exit 0）与 `--dump-config-schema`（按条目核对；全局 exit 1 的 4 条官方 preset 载体 error 为 0.2.2-rc.1 既有豁免）检查 patch 兼容性
4. 同步 profile 的官方可选插件版本到 `DSH_VERSION`：`@deepseek-ai/dsh-browser-use` 与
   `@deepseek-ai/dsh-experimental-browser-use-chrome-devtools-mcp` 在 profile 里是精确 pin，
   且 npm 上 `latest` 仍停在 `0.1.6-alpha.1`（0.2.x 预发布只挂 `next` tag），
   `pnpm update` 不会自动跟进。升级后执行（`DSH_VERSION` 取镜像构建用的同一版本）：

   ```bash
   docker exec dsh dsh plugin --profile web add -w \
     "@deepseek-ai/dsh-browser-use@${DSH_VERSION}" \
     "@deepseek-ai/dsh-experimental-browser-use-chrome-devtools-mcp@${DSH_VERSION}"
   ```

   然后重启 dsh。漏做时启动日志会报 `disabling profile plugin row "browser-use"`（peer 版本
   精确不匹配）。注意镜像 Dockerfile **不再**全局安装这两个包——DSH profile 按 profile 目录
   解析插件行，镜像全局 node_modules 里的副本不会被用到。
5. `chrome-devtools-mcp` 经 profile `package.json` 的 `pnpm.overrides` 提升到 `1.12.0`：
   官方插件全版本（≤0.2.1-rc.3）都把该依赖精确 pin 在 `1.9.0`，而该版本进程用后不退出，
   在容器内累积（每个 ~150MB）曾于 2026-10-24 撑满 4G 上限触发 OOM 重启。注意
   `dsh plugin add` 重写 `package.json` 时可能丢失 `pnpm.overrides` 字段——插件操作后需
   复查该字段，必要时重跑 `docker exec dsh bash -lc 'cd /home/docker/.dsh/profiles/web
   && pnpm install'`。官方插件跟进新版本后可移除此 override。
