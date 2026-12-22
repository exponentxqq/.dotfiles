> 本文件为 spec-apply SKILL.md 第五节（模型路由·执行侧）的展开正文；**两引擎**（subagent / team）**阶段开工首读；失配、回退、压缩、换会话等异常再读**。

## 五、模型路由（执行侧）

映射文件：**`/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml`**（**绝对**路径；dsh 容器内 `~` = `/home/docker`，不写 `~/develop/...`）。**各键用什么模型，一律以该文件当前内容为唯一来源**——本文件不例举、不复述任何具体模型、fallback 组合与套餐策略（分档口径见文件头注释），防双源漂移。schema（只约定键与结构，值以文件为准）；`apply` 两形态二选一，其余键恒扁平：

- **扁平**：`models.<键> = { provider, model, fallback?: { provider, model } }`（`apply` 执行键、`verify` 供 spec-done、`vision` 能力键单行）；顶层 `engine: subagent|team`、`parallelism: <n>`。
- **池（仅 `apply`）**：`models.apply.pool.{light?, standard?, heavy?}`，每档为独立 Route（档级 `fallback` 可选）。档名固定集合、允许非空子集；`pool` 与 `provider`/`model`/`fallback` 互斥；`pool` 出现在其他键、未知档名、空 pool、档内嵌套 pool → `ParseError`（带 `file:line`）。

**优先级：命令行 `--model <阶段>=<provider>/<模型>` > 映射文件 `models` > 继承会话模型。** `--model` 只覆盖主路由，`fallback` 只能写在文件里；**`--model apply=<p/m>` 作用在池映射上 = 整池扁平**（写扁平快照、dispatch 不传 `--tier`）。

| 键 | 应用点 |
| --- | --- |
| `apply` | 阶段 3 执行任务子代理（**两引擎均适用**；fresh 子代理才支持模型选择）；池形态按档取路由，取档见下方判据表 |
| `verify` | 阶段 4 归档前验证子代理；由 spec-done 复用，本文件仅注记执行侧视角 |
| `vision` | **读图覆盖（能力键）**：某阶段需图片输入而阶段路由不支持图片 → 改走本键；支持则保持阶段路由 |

> **规划键归属**：`lineA`/`lineB`/`panel`/`design`/`challenge` 由 spec-plan 消费（其 refs/routing.md 为该侧唯一权威源）；`--model` 规划键由 spec-workflow 原样转发；四段共用同一映射文件与白名单。

### 复杂度判档判据表（唯一权威源；其他文档只指路，不复制）

**判档输入（缺一不可）**：任务原文 + design 组实现要点 + 触达面（文件数/模块/仓）+ 验证句。**判定顺序：先 heavy（任一命中即 heavy）→ 再 light（全部满足才 light）→ 其余 standard。**

| 档 | 可观察谓词 | 判定规则 |
| --- | --- | --- |
| `light` | ① 触达 ≤1 文件或纯配置/文案/文档；② 任务要点不含新增条件分支/接口/数据形状；③ 验证句为静态检查（grep/长度断言/既有单测） | **全部**满足才判 light |
| `standard`（默认档） | 组段给出清晰实现契约、验证句机械可执行、触达 2–5 文件且在同一模块 | 不满足 light 且未命中 heavy 任一条 → standard |
| `heavy` | 任一命中：触达 >5 文件；跨模块/跨仓；任务要点含新增接口/数据形状/CLI 参数/配置键字样；触达 migration/删除/发布/推送/凭据/白名单文件；design 组段含多方案取舍；验证句含集成/E2E/真机/并发 | **任一**命中即判 heavy |

- **口径澄清**：heavy 谓词「新增接口/数据形状/CLI 参数/配置键」限定为**跨模块可见契约或子系统级接口**——单文件内新增导出符号/函数签名不命中该条（此时 light 谓词②也不满足）→ 落 standard。
- **「拿不准」= 判档输入缺失，或 heavy/light 谓词同时命中** → **拿不准升一档**（相邻档取更重者，heavy 封顶）。
- **池缺档规则**：目标档未配置时按候选序列取首个已配置档——`light` 缺取 [standard, heavy]；`standard` 缺取 [heavy, light]；`heavy` 缺取 [standard, light]；默认档 standard。**dispatch 始终要求显式 `--tier`，不替主会话猜默认档。**

### 路由快照与压缩恢复（执行侧唯一派发源）

阶段开工解析后 SHALL 写 `/tmp/spec-flow/<change>/routing.md`（与登记簿同目录、易失不入库；映射仍唯一权威，快照只是本次运行副本）。快照键两形态**不并存**（写侧拒绝混合；读侧遇混合/未知 `apply_*` 键记 problems）：

```markdown
# 路由快照（<change>；唯一权威=映射文件；本文件=已解析副本）
- written=<ISO8601+08:00> stage=<apply|done> source=<mapping|--model|fallback①|fallback②>
- 扁平形态：apply=<p/m>｜apply_fallback=<p/m>|none
- 池形态：apply_<档>=<p/m>｜apply_<档>_fallback=<p/m>|none（档 ∈ light|standard|heavy，按序逐档成对）
- vision=<p/m>|inherit｜verify=<p/m>|inherit｜engine=<subagent|team>｜parallelism=<n>
- history=<stamp> <key> <before> -> <after> 逐键；形态切换追加 form pool -> flat（或反向）
- 派发参数只从 dispatch.mjs 输出复制（provider/model 成对；省略=静默继承父会话，禁止）；改路由先改本文件并记 history
```

扁平形态快照正文与 footer 逐字保持现状不变；池形态快照另写一行自证契约（池成员判定，措辞见下「子代理自证」）。

- **派发必填（唯一取参方式）**：每批先按判据表判档，再跑 `node $BIN/dispatch.mjs --change <change> --key apply --tier <档>`（`$BIN` 定义见「路由自检」；读图 `vision`），把输出 `args=` **原样**作为 `subagent` 参数（`provider`/`model` 成对；省略=静默继承父会话，禁止手抄/凭记忆）；提示只写 dispatch 输出的 `路由键=apply/<档>`（扁平形态为 `路由键=apply`）与快照路径，**不写期望模型**。池快照缺 `--tier`、值域外、扁平快照传 `--tier`、直接 `--key apply_<档>` → `!ARGS` exit 2；池快照该档键缺失 → `!KEY` exit 1。快照值 `inherit`/`none` 时按继承派发并在登记行留痕（`route=inherit` + reason）。
- **主会话核对**：派发后回看本轮工具调用——`provider`/`model` 任一缺失或与 dispatch `args=` 不符 → 本轮派发立即作废（不认任何 ACK），从 `dispatch` 重取参数重派，登记行记 `ROUTE-DRIFT`。
- **子代理自证（池形态）**：开工读本文件任务键（提示 `apply/<档>` → 快照键 `apply_<档>`）得 R，与系统提示 `powered by <模型> model` 比对实际模型。**池成员集 = 本快照所有 `apply_<档>` 与 `apply_<档>_fallback` 的非 inherit/none 路由。** 实际模型 ∈ 池成员集 → 回执首行 `ROUTE-ACK model=<实际模型>`（lead 不得预填期望值）；其中实际 ≠ 本档路由 → 仅登记 `POOL-MEMBER actual=<实际模型>` 留痕，**不重派**；本键 `apply_<档>=inherit` → `ROUTE-ACK model=<实际模型>` 并登记 `route=inherit` + reason；实际模型 ∉ 池 → 停手 + 上行 + `ROUTE-MISMATCH`。**非池键**（扁平 apply、`--model` 扁平 apply、vision、verify）：与快照本键一致（或 `inherit`）→ ACK；不符 → `ROUTE-MISMATCH`。缺快照 → `ROUTE-LEGACY`；缺键 → `ROUTE-MISSING`。注入段见 [coordination.md](coordination.md) §4，**逐字**粘贴。
- **兼容矩阵（映射 × 快照 × `--model`）**：扁平映射 → 行为逐字不变（仅 `source=mapping` 逐键比对）；池映射 + 池快照（无论 `source`，含 `--model`/fallback①/②）→ 按池成员集判过期（上条）：路由 ∉ 池 → `!STALE mapping=pool route=<值> not-in-pool`，映射改单路由 → `!STALE mapping=single-route`；池映射 + 旧扁平快照 → 仅 `source=--model` 且 meta `overrides` 含 `apply`（整池扁平）豁免池形态判定，仅其他键（如 `vision`）`--model` 覆盖仍报 `!STALE mapping=pool`；池映射 + `--model apply=` → 写扁平快照、按单路由派发；过期一律重跑 `preflight-apply --write-snapshot` 后再派。
- **回退（逐档，记录点=本文件）**：某档主路由失败 → 该档 `apply_<档>` 改为其 `apply_<档>_fallback`，记 `source=fallback①` + history → 仍失败该档改 `inherit`，记原因 → 仍失败暂停；**其他档不受影响**。`--model apply=` 整池扁平后按单路由旧三步回退。读图改道只走 `vision`，不动 `apply`。
- **压缩之后**：压缩**属异常**——首轮必须重读本文件并重跑 `dispatch` 再派发；不凭会话记忆或压缩摘要里的路由值。

**图片输入能力**（判定方法，**能力表不维护**——模型迭代即漂移，以映射文件 + 内置数据为准）：取映射文件该键当前路由（池形态逐档判定，`--image-key apply.<档>`；池形态裸 `--image-key apply` → ArgsError exit 2 并列出可用档），查 dsh 内置 pi-ai `…/pi-ai/dist/providers/data/{zai,opencode-go,deepseek}.json` 的 `input` 是否含 `image`；支持则直读，不支持改走 `vision`。报 `does not declare image input` 是**能力事实不是工具故障**：不重试，改走 `vision`。

> **版本口径/套餐策略**单一来源 = 映射文件**头部注释**；批次反复失败时整轮用 `--model apply=<provider>/<model>` 覆盖为白名单内更强模型（池映射即整池扁平）。

**路由自检**（阶段开工首跑、异常重跑；**混合授权**，唯一入口 = 脚本）：

```bash
BIN=/home/xuqinqin/develop/dotfiles/tools/spec-check/bin
node $BIN/route-check.mjs --print-providers      # 映射（含池档各档主/备路由、--model）涉及的 provider
# 逐 provider 调 list_subagent_models(provider=<id>)，整理成 provider=<id> model=<id> 行
node $BIN/route-check.mjs --authorized-stdin <<'EOF'
provider=<provider> model=<model>
EOF
```

- **阶段开工**：核对映射全部显式路由——池形态即**全池**（各档主路由 ∪ 各档 fallback，报告逐档 `key=apply.<档>` 一行）——⊆ 会话授权面 ∧ profile `allowedModels`；`VERDICT ok` 才派发。工具不可用 → 显式 `--no-authorized`（只做静态白名单核对）得 `ok-static` + `!AUTH unchecked`：**留痕**并依赖派发错误 + 逐档回退；**不得把 `ok-static` 当 `ok`**。
- **每批次**：只跑 `node $BIN/dispatch.mjs --change <change> --key apply --tier <档>`（同一行拿到快照路由与可复制参数，不重取授权面）；`ready` 才派发，`mismatch`/`unchecked` → 停派，按本文件重建快照。
- **快照生成/刷新**：`node $BIN/preflight-apply.mjs --change <change> --write-snapshot`（`recover --write-snapshot` 仅执行段）；池映射逐档写 `apply_<档>`/`apply_<档>_fallback`（light→standard→heavy 序），原子写、只允许 `/tmp/spec-flow/<change>/routing.md`（越界 exit 2）、重写保留并追加 `history`（形态切换记 `form`）；写后必须 `dispatch` 校验（池快照无论 `source` 均按池成员判过期；扁平快照仅 `--model apply=` 整池扁平豁免池形态判定，仅他键 `--model` 覆盖不豁免；扁平+扁平仅 `source=mapping` 逐键比对）。
- **失配**：`mismatch` → 逐档回退，或先改映射/白名单再重跑；`--model` 键非法、`--tier` 值域外、路由缺 `provider/model` → exit 2，按 SKILL.md「追问契约」更正后重发，不猜。

硬约束：

- **白名单**：显式路由（含 `fallback`）必须已在 profile 的 `subagent-model-selection-settings`（`dsh/profiles/web/cordis.patch.yml` 的 `allowedModels`）内，映射键值恒为其子集；**池形态白名单覆盖全池**（各档主路由 ∪ 各档 fallback 逐条核对）（DSH **会话级授权**，机制见 `dsh/README.md`「白名单一致性」段）。
- **回退顺序固定，不反复重试同一路由**：池形态逐档三步（本档 fallback → 本档 inherit → 暂停）；扁平/整池扁平走旧三档：① 有 `fallback` → 用备用路由重派一次；② 无 `fallback` 或备用也失败 → 回退继承会话模型派发一次；③ 仍失败 → 报告该路由与错误原文并暂停。触发：`child LLM route "<provider>/<model>" is not allowed for this Session`（不在白名单）、provider 报错、模型不可用或限流。提示用户改映射文件或加白名单（后者属宿主操作）。
- **只有 fresh 子代理支持模型选择**（`subagent` 的 `provider`/`model`）；`subagent_fork` 不支持（保持与父会话一致以复用 KV cache）——需要阶段路由时**不要用 fork**。
- **开关与白名单在会话创建时读取**：改 profile 后**新建会话**生效；**既有会话不会中途获得**（旧会话报 `child model selection is disabled…` = 该会话未生效，换新会话）。
- **两引擎均应用 `apply` 键**（`team` 成员即具名 fresh 子代理），池形态 `--tier` 判档同规则；路由字段随 preset 启用；未启用报错不硬闯，按回退处置。
- **主会话阶段模型由用户自行切换**；衔接提示由 spec-workflow、终末提示由 spec-done 承载；本 skill 无法修改主会话模型。
- 映射文件缺失、读不到或 YAML 非法 → 视为空映射（全部继承），快照 `apply=inherit`，报告一次后继续。
- 参数语法错误（阶段名非法、缺 `provider/model`、`--tier` 值域外）→ 报错并列出合法键与合法档（`light|standard|heavy`），要求更正后重发，不猜。

> 注：入口 SKILL.md 第五节保留摘要段；展开细节与判档判据表以本文件为唯一权威源（防双源漂移）。
