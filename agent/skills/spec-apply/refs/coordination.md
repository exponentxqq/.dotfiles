# coordination.md · 协调协议

> `spec-apply/SKILL.md` §三外移至此（唯一权威源），消费方只指路。登记簿 v4.1 与路由快照（`/tmp/spec-flow/<change>/routing.md`）为执行期唯一派发凭据。

## §1 平台事实（不得违反）

**基线**（rc.5，2026-11-23）：
- **上下行+名寻址**：`send_message` 达树内任意成员，`lead`=根；运行中 steer、闲置起轮、冷目标恢复；未命中报 `AGENT_NAME_NOT_FOUND`。
- **sibling 可达但禁私商**：跨分支技术可达，写冲突归主会话。
- **无硬中断**：`interrupt_agent` 未挂载；按工具面自检，不写「平台不可用」。
- **委派即返名**：完成通知自动递送、结束后可续话。
- **省略路由=继承父会话**：`subagent` 未传 `provider`/`model` 即继承；白名单只校验显式路由、**不拦继承**——须显式传路由并自证。

## §2 登记簿 schema 与状态机

登记簿=`/tmp/spec-flow/<change>/progress.md`（**v4.1**）；路由快照=同目录 `routing.md`（**唯一派发源**，解析见 refs/routing.md）。字段必填；`reason` 记依据或留痕。

| 字段 | 取值 | 语义与约束 |
|---|---|---|
| `T<n.m>` | 行首 token | 任务号；重派加 `@r2` |
| `scope` | 仓内相对路径，逗号分隔，目录尾 `/` | 写范围；来源=tasks.md `范围：`（`;` 段内、`；验证：` 前、`范围：无`=零写仓、非法→`!SCOPE invalid`）；前缀判据见下（`scopesOverlap`，唯一实现 lib/artifacts.mjs） |
| `agent` | `<name>` / `pending` | **v3：记派发返回的 name**；`pending`=未派发；回执 `started subagent <name>` 后回填 |
| `state` | `active\|done\|void\|stalled` | 状态机见下 |
| `at` | ISO8601 带时区 | 最后状态变更 |
| `src` | `dispatch\|receipt\|void\|recover` | 状态来源；`active+src=receipt`=回执已收、待波次收口验证（非终态） |
| `route` | `<provider>/<model>` / `inherit` | 本次实际路由（驱动=`routing.md`）；`inherit` 仅映射为空或三步回退②，须在 `reason` 记原因 |
| `tier` | `light\|standard\|heavy` | 池形态派发必填、与 `route=` 并列；扁平不要求；旧行缺=legacy 放行 |
| `reason` | 自由文本 | `void`/`stalled` 依据；留痕 `ROUTE-DRIFT actual=<模型>` / `POOL-MEMBER actual=<模型>` / `ACK-ADJUDICATED`；依赖延后 `DEPENDENCY-NOT-READY missing=<缺的产出> count=<第几次依赖阻塞>` |

**状态机**：`active` --回执+轻核对通过--> `active+src=receipt` --波次收口干净窗口验证通过+勾选 tasks.md--> `done`｜`active` --叫停/放弃--> `void`（软废止令）｜`active` --依赖未就绪--> `void`（`src=receipt`、`reason=DEPENDENCY-NOT-READY`；未勾选、**不耗重试名额**；下波自动入窗新行 `@r<n+1>`；`count` 仅留痕；仅当上一波报缺的产出所属任务已勾选、本波仍报缺才转真实失败纪律（DQ3=d：fresh 重试一次→仍失败暂停当前波））｜`active` --零落盘+无上行+无回执--> `stalled`｜`stalled` --重派--> 新行 `@r2`。不增字段、不改 schema、不动 `tier`。

**v3→v4 兼容**：v3 不强制升级；v4 新行必带 `route`；终态行不改写。仅 `routing.md` 存在时强制自证，否则 `ROUTE-LEGACY` 放行。

**命名规约（v3）**：`<角色>-<序号>`（`plan-a`/`plan-b`/`panel-<n>`/`design`/`apply-<组>-<任务>`/`verify-<n>`）；重派追 `-r<n>`。全名 **≤32 字符、小写 kebab、字母开头、非保留名 `lead`**。重名被拒→追加 `-<变更名首段截6字符><变更名长度十进制>`重试一次，再拒上行 `异`。

**写者**：仅主会话；子代理只读；`Edit` 定点改，禁 `Write` 覆盖；终态行不改写、不删除。

**重叠判据**：归一化（去空白、尾 `/`）后，相等或一方为另一方 + `/` 前缀即重叠。自查：`grep -n 'state=active' /tmp/spec-flow/<change>/progress.md`。

## §3 派发前登记序（lead 操作序）

1. **先读快照**：读 `/tmp/spec-flow/<change>/routing.md` 取本批路由键值（缺失先按 refs/routing.md 重建，重建前不派发）。
2. **先脚本取就绪窗口→登记全窗口→派发**：跑 `preflight-apply`/`recover` 取 `WINDOW` 输出；登记全窗口（跨组，§2）：`agent=pending`、`route=<快照值>`、`tier=<判档档>`（池逐任务判档，扁平禁传，见 refs/routing.md）；`scope` 抄 tasks.md `范围：`。登记后并发派发。
3. 派发返回 `started subagent <name>` 后回填 `agent=<name>`；回执到达且轻核对通过 → 行仍 `state=active`、更新 `at`/`src=receipt`（未到按 §8）。
4. **波次收口**：每波全回执→轻核对→干净窗口收口验证→勾选 tasks.md→`state=done`→下一波。
5. 注入段（§4 全文连标记）粘进每个 fresh 子代理；team 不注入。派发参数按 `dispatch --change <change> --key apply --tier <档>`（池必填）输出 `args=` 原样传（缺参=静默继承父会话）；提示**不写期望模型**。

## §4 协调协议注入段模板

连标记粘：

```
<!-- coord-inject:start -->
【协调协议·本任务强制】
0. 路由自证（开工第一动作）：读 /tmp/spec-flow/<change>/routing.md 本任务键（apply/<档>→apply_<档>；读图任务 vision）得 R；与系统提示「powered by <模型> model」比对：实际模型 ∈ 快照池成员集 → 开工，池内非本档回执记 POOL-MEMBER actual=<实际模型>（不重派）；一致或 R=inherit → 开工；均回执首行 ROUTE-ACK model=<你系统提示里读到的实际模型>（勿抄提示或摘要里的期望模型名）；池外或不一致 → 停手（不写文件、不 git），send_message(agent="lead") 报 [上行][<change>][T<n.m>][异] 路由漂移 expected=<R> actual=<模型> / 阻塞：是，回执首行 ROUTE-MISMATCH；routing.md 缺失 → 开工并回执首行 ROUTE-LEGACY；键缺失 → 停手，回执首行 ROUTE-MISSING。
1. 登记簿（唯一协调源）：/tmp/spec-flow/<change>/progress.md。开工第一动作读全表，记下他人 state=active 的 scope。
2. 让路：窗口内已预判无冲突，让路保留兜底：他人 scope 与你的写范围前缀相交 → 交集不写；整任务无法避让 → 按第 4 条上行为「决」。
3. 检查点（读 `agent=<你的 name>` 的条目，共三处）：①动任何文件前 ②每次写文件前 ③跑验证句前。条目 state=void|stalled 或 agent 非你的 name → 停手：不再改动、不 git 操作，回执首行写 VOIDED；下行废止通知也以登记簿为准。
4. 上行发送：send_message(agent="lead")（根名寻址；失败即降级，不重试、不阻塞，改写进回执）。
5. 上行格式（单发不候复，只陈述结论与需要，不提问）：[上行][<change>][T<n.m>][决|异] 结论一句 / 需要：代问|裁决|无需 / 依据：<file:line> / 阻塞：是|否
6. 必报两类：决=需用户拍板；异=无法继续（验证失败/缺依赖/工具故障）。
7. 兄弟子代理技术上互可达，但本工作流禁止私商写冲突：一切冲突经主会话裁决，禁止互相等待或自行协商。
<!-- coord-inject:end -->
```

配方非禁令：正向加槽（④D12）。

## §5 上行格式与示例

同 §4 第 5 条：

| 类型 | 触发 | lead 动作 | 阻塞 |
|---|---|---|---|
| `决` | 需用户拍板 | 代问→同实例续话回送 | 否（可继续） |
| `异` | 无法继续 | failure-modes 处置/改派 | 是（等重派，不轮询） |

例：`[上行][<change>][T<n.m>][异] 结论 / 需要：裁决 / 依据：<file:line> / 阻塞：是`。失败降级：报错或未命中根名 → 不重试、不阻塞，改写回执。

## §6 检查点与软废止

令 = 条目 `state=void` + `reason`，**无第二份令文件**（§2）。检查点见 §4 第 3 条。

| 阶段 | 子代理行为 | 主会话行为 |
|---|---|---|
| 令写入时 | — | `Edit` 改 `state=void`、刷新 `at`、`reason`；另发 `send_message(agent="<name>")`（仅加速） |
| 下一个检查点 | 停手：不再改动、不 `git`；`git status --porcelain` 只读核对；回执首行 `VOIDED` 并列已改文件 | — |
| 两次检查点之间已跑完 | 回执照常，**不含** `VOIDED` | 产出照常核对；**用户裁决去留，lead 不 revert** |
| 硬控制诉求 | — | 派发前按 §9 切 `--engine team`；已派发中无硬中断 |

## §7 spec-plan 精简段（仅待决+异常）

```
【上行·本任务（仅决/异，不改提问节奏）】
- 发送：send_message(agent="lead")（根名寻址；失败降级为回执上浮，不重试、不阻塞）。
- 决：[上行][<change>][<A线|B线|复算|设计>][决] 问题=<一句> / 选项=<a|b> / 推荐=<a> / 影响面=<…> —— 仍写待决问题节+回执 TOP，节奏不变。
- 异：[上行][<change>][<同上>][异] 阻塞点=<…> / 依据=<…> / 阻塞：是 —— 不重试不空转，照常收尾回执。
- 无租约、无检查点（规划期无共享写面，独立性铁律防写冲突）。
```

权威源=本文件 §7；`spec-plan` 只指路；A/B 两线除占位外等形。

## §8 冲突处置矩阵

| # | 冲突 | 机械判据 | 处置 |
|---|---|---|---|
| 1 | 同一任务被双登记 | 同 `T<n.m>` 两行均 `active` | lead 保留 `at` 较早行，后行置 `void`（`duplicate claim`）；已派发则检查点自停手 |
| 2 | 写范围重叠 | §2 前缀判据命中 | **后登记方让路**：交集不写；不可避让 → 上行 `决` → lead 裁决 |
| 3 | 停滞 | 零落盘+无上行+无回执 | lead 置 `stalled` → 跑验证句：过则补勾 `done`，否则重派（`@r2`）。**不轮询**（④D5） |
| 4 | 跨批残留 | 恢复后仍有 `active`（含 `src=receipt`） | 按第 2/3/7 行处理；**不新建重复行**，禁止盲目重派 |
| 5 | 子代理互商诉求 | 请求「等我兄弟的结果」 | 禁止私商：一律上行 lead；提示「冲突经主会话裁决」 |
| 6 | 窗口预判冲突 | 就绪窗口扫描 scope 重叠 | 延后不入窗（不上行），下波重算 |
| 7 | 回执已收待收口 | `state=active`+`src=receipt` | 恢复先核对回填再收口，不重派不轮询 |
| 8 | 依赖未就绪 | `void`+`DEPENDENCY-NOT-READY` | 不耗重试名额，下波自动入窗（`@r<n+1>`）；DQ3=d（上一波报缺的产出所属任务已勾选+本波仍报缺）才转真实失败 |
| 9 | 波次在途恢复 | `mode=active` | 不算下一窗口，等回执收口 |

## §9 升级判据（只提示，不自动切）

> 本波任务存在 `blocked_by` 依赖图、需动态认领或写范围重叠告警 → 建议 `--engine team`（Team 需根会话菜单先开启）；用户拒绝或不可用 → 维持 subagent 并留痕；并发量不构成理由（两引擎同受 8 在线上限）。

落点：`agent/skills/spec-apply/SKILL.md:37` 后「协调纪律」行（**只在 §三 写一份**；④D11）。

## §10 长度与维护

- 硬界：`len()` 3800–**6400** cp；注入段 7–15 行。
- 单一权威源：变更只改本文件；消费方只指路。
- 消费方 grep 常量：`active→done|void|stalled`、`VOIDED`、`coord-inject`、`send_message(agent="lead")`、`route=`、`tier=`、`apply/`、`ROUTE-ACK`、`ROUTE-MISMATCH`、`ROUTE-LEGACY`、`routing.md`。
- 措辞遵循 writing-skills：配方加槽（U3，④D12）。
