> 本文件为 SKILL.md §八「模型路由」的外移正文；**阶段开工首读，失配/回退/压缩/换会话等异常再读**。回入口引用写「SKILL.md 第八节」。

## 八、模型路由（规划键）

映射文件：**`/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml`**（**绝对**路径；dsh 容器内 `~` = `/home/docker`，不写 `~/develop/...`）。**各键用什么模型，一律以该文件当前内容为唯一来源**——本文件不例举、不复述任何具体模型、fallback 组合与套餐策略（分档口径见文件头注释），防双源漂移。schema（只约定键与结构，值以文件为准）：`models.<键> = { provider, model, fallback?: { provider, model } }`（规划键 `lineA`/`lineB`/`panel`/`design`/`challenge`；能力键 `vision` 单行）；顶层 `parallelism` 为落档分组上限。

**优先级：命令行 `--model <阶段>=<provider>/<模型>` > 映射文件 `models` > 继承会话模型。** `--model` 只覆盖主路由，`fallback` 只能写在文件里。

| 键 | 应用点 |
| --- | --- |
| `lineA` / `lineB` | 阶段 1 A/B 线规划派发——`plan-a`/`plan-b` 具名 fresh 子代理，**恒适用**（串行单线无派发、不消费） |
| `panel` | 阶段 1.5 分歧复算子代理（仅存在需复算的分歧时派发；恒 fresh 具名） |
| `design` | 阶段 1.7 代码设计子代理（恒 fresh 具名，深度契约见 [planning.md](planning.md)） |
| `challenge` | 阶段 1.72 方案质疑子代理（1.7 后、1.75 前；恒 fresh 具名；三档分降同 1.7；模板与核对见 [challenge.md](challenge.md)） |
| `vision` | **读图覆盖（能力键）**：某阶段需图片输入而阶段路由不支持图片 → 改走本键；支持则保持阶段路由 |

**编排适用性**：规划键恒适用——规划线、复算线、设计线、质疑线即具名 fresh 子代理（与执行侧同一 `subagent` 机制）；串行单线不消费；显式 `--model` 覆盖照常生效（不静默丢弃）。执行键 `apply`、`engine`/`parallelism` 由 spec-apply 消费，`verify` 由 spec-done 复用；四段共用同一映射文件与白名单。

### 派发显式化与压缩恢复（规划侧）

- **派发必带路由**：任何规划子代理 SHALL 显式传 `provider=<provider>, model=<model>`（`--model` 覆盖 > 映射文件）；提示首行写 `路由键=<lineA|lineB|panel|design|challenge>` + 路由值与映射文件路径。省略 = 继承主会话模型（平台静默语义），属违规。
- **子代理自证**：开工取系统提示 `powered by <模型> model` 与提示路由行比对；不一致 → 停手上行 `[上行][<change>][<线>][异] 路由漂移 expected=… actual=… / 阻塞：是`，回执首行 `ROUTE-MISMATCH`；提示缺路由行 → 按路由键读映射文件该键值再比对，仍无法判定则报告，不静默执行。
- **压缩后重进**：先重读映射文件与 `--model` 覆盖再派发，不凭会话记忆。规划期不建路由快照（无派发台账、变更名可能未定）；权威仍是映射文件。

**图片输入能力**（判定方法，**能力表不维护**——模型迭代即漂移，以映射文件 + 内置数据为准）：取映射文件该键当前路由，查 dsh 内置 pi-ai `…/pi-ai/dist/providers/data/{zai,opencode-go,deepseek}.json` 的 `input` 是否含 `image`；支持则直读，不支持改走 `vision`。报 `does not declare image input` 是**能力事实不是工具故障**：不重试，改走 `vision`。

> **版本口径/套餐策略**单一来源 = 映射文件**头部注释**；衔接点主会话模型切换建议见 `dsh/README.md`。

**路由自检**（阶段开工首跑、异常重跑；**混合授权**，唯一入口 = 脚本）：

```bash
BIN=/home/xuqinqin/develop/dotfiles/tools/spec-check/bin
node $BIN/route-check.mjs --print-providers      # 1. 列出映射（含 fallback、--model）涉及的 provider
# 2. 逐 provider 调 list_subagent_models(provider=<id>)，整理成 provider=<id> model=<id> 行
node $BIN/route-check.mjs --authorized-stdin <<'EOF'
provider=<provider> model=<model>
EOF
```

1. **取授权面**：`--print-providers` 给出涉及的 provider；逐 provider 调 `list_subagent_models`，按 `provider=<id> model=<id>` 逐行粘贴。
2. **两道比对**：脚本核对映射 ⊆ 会话授权面 ∧ profile `allowedModels`；`VERDICT ok` 才可派发，逐键行给 `static=`/`auth=`。
3. **降级**：工具不可用或本轮不查 → 显式 `--no-authorized`：只做白名单静态核对，输出 `ok-static` + `!AUTH unchecked`——**留痕**并依赖派发错误 + 三档回退；**不得当成 `ok`**。
4. **失配**：`VERDICT mismatch` → 三档回退，或先改映射/白名单再重跑；`--model` 键非法、路由缺 `provider/model` → exit 2，按 SKILL.md 第十节更正后重发，不猜。

> 脚本默认读仓库内映射与 profile；换路径用 `--mapping` / `--profile`。脚本不打印模型值，值仍以映射文件为唯一来源。

硬约束：

- **白名单**：显式路由（含 `fallback`）必须已在 profile 的 `subagent-model-selection-settings`（`dsh/profiles/web/cordis.patch.yml` 的 `allowedModels`）内，映射键值恒为其子集（DSH **会话级授权**，机制见 `dsh/README.md`「白名单一致性」段）。
- **三档回退（顺序固定，不反复重试同一路由）**：① 有 `fallback` → 用**备用路由重派一次**；② 无或备用也失败 → **回退继承会话模型**派发一次；③ 仍失败 → 报告该路由与错误原文并暂停。触发：`child LLM route "<provider>/<model>" is not allowed for this Session`（不在白名单）、provider 报错、模型不可用或限流。提示用户改映射文件或加白名单（后者属宿主操作）。
- **只有 fresh 子代理支持模型选择**（`subagent` 的 `provider`/`model`）；`subagent_fork` 不支持（保持与父会话一致以复用 KV cache）——需要阶段路由时**不要用 fork**（规划线一律 fresh 具名）。
- **开关与白名单在会话创建时读取**：改 profile 后**新建会话**生效；**既有会话不会中途获得**（报 `child model selection is disabled for this tool instance` = 该会话未生效，换新会话即可）。
- **主会话阶段（落档）的模型由用户自行切换**，本 skill 只提示；本 skill 无法修改主会话模型。
- 映射文件缺失、读不到或 YAML 非法 → 视为空映射（全部继承），报告一次后继续。
- 参数语法错误（阶段名非法、缺 `provider/model`）→ 按 SKILL.md 第十节『追问契约』发起更正问询：报告错误并列出合法键（含 `vision`），要求更正后重发，不猜。

> 注：入口 SKILL.md 第八节保留摘要段（规划键 + 三档回退顺序 + vision 要点）；展开细节以本文件为唯一权威源（防双源漂移）。
