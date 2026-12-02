> 本文件为 spec-apply SKILL.md 第五节（模型路由·执行侧）的展开正文；**两引擎**（subagent / team）**阶段开工首读；失配、回退、压缩、换会话等异常再读**。

## 五、模型路由（执行侧）

映射文件：**`/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml`**（**绝对**路径；dsh 容器内 `~` = `/home/docker`，不写 `~/develop/...`）。**各键用什么模型，一律以该文件当前内容为唯一来源**——本文件不例举、不复述任何具体模型、fallback 组合与套餐策略（分档口径见文件头注释），防双源漂移。schema（只约定键与结构，值以文件为准）：`models.<键> = { provider, model, fallback?: { provider, model } }`（`apply` 执行键、`verify` 供 spec-done、`vision` 能力键单行）；顶层 `engine: subagent|team`、`parallelism: <n>`。

**优先级：命令行 `--model <阶段>=<provider>/<模型>` > 映射文件 `models` > 继承会话模型。** `--model` 只覆盖主路由，`fallback` 只能写在文件里。

| 键 | 应用点 |
| --- | --- |
| `apply` | 阶段 3 执行任务子代理（**两引擎均适用**；fresh 子代理才支持模型选择） |
| `verify` | 阶段 4 归档前验证子代理；由 spec-done 复用，本文件仅注记执行侧视角 |
| `vision` | **读图覆盖（能力键）**：某阶段需图片输入而阶段路由不支持图片 → 改走本键；支持则保持阶段路由 |

> **规划键归属**：`lineA`/`lineB`/`panel`/`design`/`challenge` 由 spec-plan 消费（其 refs/routing.md 为该侧唯一权威源）；`--model` 规划键由 spec-workflow 原样转发；四段共用同一映射文件与白名单。

### 路由快照与压缩恢复（执行侧唯一派发源）

阶段开工解析后 SHALL 写 `/tmp/spec-flow/<change>/routing.md`（与登记簿同目录、易失不入库；映射仍唯一权威，快照只是本次运行副本）：

```markdown
# 路由快照（<change>；唯一权威=映射文件；本文件=已解析副本）
- written=<ISO8601+08:00> stage=<apply|done> source=<mapping|--model|fallback①|fallback②>
- apply=<provider>/<model> | apply_fallback=<provider>/<model> | vision=<provider>/<model>
- verify=<provider>/<model> | engine=<subagent|team> | parallelism=<n>
- 派发参数只从 dispatch.mjs 输出复制（provider/model 成对；省略=静默继承父会话，禁止）；改路由先改本文件并记 history
```

- **派发必填（唯一取参方式）**：每批先跑 `node $BIN/dispatch.mjs --change <change> --key apply`（`$BIN` 定义见本节末「路由自检」；读图 `vision`），把输出 `args=` **原样**作为 `subagent` 参数（`provider`/`model` 成对；省略=静默继承父会话，禁止手抄/凭记忆）；提示只写 `路由键=apply` 与快照路径，**不写期望模型**；快照值 `inherit` 时按继承派发并在登记行留痕（`route=inherit` + reason）。
- **主会话核对**：派发后回看本轮工具调用——`provider`/`model` 任一缺失或与本文件不符 → 本轮派发立即作废（不认任何 ACK），从 `dispatch` 重取参数重派，登记行记 `ROUTE-DRIFT`。
- **子代理自证**：开工读本文件任务键得 R，与系统提示 `powered by <模型> model` 比对——一致/`inherit` → 回执首行 `ROUTE-ACK model=<其系统提示实际模型>`（lead 不得预填期望值）；不符 → 停手 + 上行 + `ROUTE-MISMATCH`；缺快照 → `ROUTE-LEGACY`；缺键 → `ROUTE-MISSING`。注入段见 [coordination.md](coordination.md) §4，**逐字**粘贴。
- **回退与读图**：三档回退以本文件为记录点——① 把 `apply` 更新为 fallback 并记 source；② `apply=inherit` 记原因；读图改道只走 `vision`，不动 `apply`。
- **压缩之后**：压缩**属异常**——首轮必须重读本文件并重跑 `dispatch` 再派发；不凭会话记忆或压缩摘要里的路由值。

**图片输入能力**（判定方法，**能力表不维护**——模型迭代即漂移，以映射文件 + 内置数据为准）：取映射文件该键当前路由，查 dsh 内置 pi-ai `…/pi-ai/dist/providers/data/{zai,opencode-go,deepseek}.json` 的 `input` 是否含 `image`；支持则直读，不支持改走 `vision`。报 `does not declare image input` 是**能力事实不是工具故障**：不重试，改走 `vision`。

> **版本口径/套餐策略**单一来源 = 映射文件**头部注释**；批次反复失败时整轮用 `--model apply=<provider>/<model>` 覆盖为白名单内更强模型。

**路由自检**（阶段开工首跑、异常重跑；**混合授权**，唯一入口 = 脚本）：

```bash
BIN=/home/xuqinqin/develop/dotfiles/tools/spec-check/bin
node $BIN/route-check.mjs --print-providers      # 映射（含 fallback、--model）涉及的 provider
# 逐 provider 调 list_subagent_models(provider=<id>)，整理成 provider=<id> model=<id> 行
node $BIN/route-check.mjs --authorized-stdin <<'EOF'
provider=<provider> model=<model>
EOF
```

- **阶段开工**：核对映射（`apply`/`apply_fallback`/`vision`/`verify` 与各 fallback）⊆ 会话授权面 ∧ profile `allowedModels`；`VERDICT ok` 才派发。工具不可用 → 显式 `--no-authorized`（只做静态白名单核对）得 `ok-static` + `!AUTH unchecked`：**留痕**并依赖派发错误 + 三档回退；**不得把 `ok-static` 当 `ok`**。
- **每批次**：只跑 `node $BIN/dispatch.mjs --change <change> --key apply`（同一行拿到快照路由与可复制参数，不重取授权面）；`ready` 才派发，`mismatch`/`unchecked` → 停派，按本文件重建快照。
- **快照生成/刷新**：`node $BIN/preflight-apply.mjs --change <change> --write-snapshot`（`recover --write-snapshot` 仅执行段）；由映射 + `--model` 派生，原子写、只允许 `/tmp/spec-flow/<change>/routing.md`（越界 exit 2）、重写保留并追加 `history`；写后必须 `dispatch --change <change> --key apply` 校验（替代 `route-check --snapshot`；`source=--model` 时不做映射过期判定）。
- **失配**：`mismatch` → 三档回退，或先改映射/白名单再重跑；`--model` 键非法、路由缺 `provider/model` → exit 2，按 SKILL.md「追问契约」更正后重发，不猜。

硬约束：

- **白名单**：显式路由（含 `fallback`）必须已在 profile 的 `subagent-model-selection-settings`（`dsh/profiles/web/cordis.patch.yml` 的 `allowedModels`）内，映射键值恒为其子集（DSH **会话级授权**，机制见 `dsh/README.md`「白名单一致性」段）。
- **三档回退（顺序固定，不反复重试同一路由）**：① 有 `fallback` → 用**备用路由重派一次**；② 无 `fallback` 或备用也失败 → **回退继承会话模型**派发一次；③ 仍失败 → 报告该路由与错误原文并暂停。触发：`child LLM route "<provider>/<model>" is not allowed for this Session`（不在白名单）、provider 报错、模型不可用或限流。提示用户改映射文件或加白名单（后者属宿主操作）。
- **只有 fresh 子代理支持模型选择**（`subagent` 的 `provider`/`model`）；`subagent_fork` 不支持（保持与父会话一致以复用 KV cache）——需要阶段路由时**不要用 fork**。
- **开关与白名单在会话创建时读取**：改 profile 后**新建会话**生效；**既有会话不会中途获得**（旧会话报 `child model selection is disabled…` = 该会话未生效，换新会话）。
- **两引擎均应用 `apply` 键**（`team` 成员即具名 fresh 子代理），路由字段随 preset 启用；未启用报错不硬闯，按三档回退处置。
- **主会话阶段模型由用户自行切换**；衔接提示由 spec-workflow、终末提示由 spec-done 承载；本 skill 无法修改主会话模型。
- 映射文件缺失、读不到或 YAML 非法 → 视为空映射（全部继承），快照 `apply=inherit`，报告一次后继续。
- 参数语法错误（阶段名非法、缺 `provider/model`）→ 报错并列出合法键（含 `vision`），要求更正后重发，不猜。

> 注：入口 SKILL.md 第五节保留摘要段；展开细节以本文件为唯一权威源（防双源漂移）。
