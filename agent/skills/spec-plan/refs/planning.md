> 本文件为 SKILL.md §二（前置检查展开）、§六（代码设计环节 + 阶段 1.75 界面演示 gate）与 §七（落档细节）的外移正文，回入口引用写『SKILL.md 第 X 节』。阶段 1 编排手册已按编排拆分至 [../mode/parallel.md](../mode/parallel.md) 与 [../mode/serial.md](../mode/serial.md)，本文件不再承载。
> 本文件所有向用户的提问，一律按 SKILL.md 第十节『追问契约』发起。

## 附：前置检查展开（自 SKILL.md §二 外移；仅展开 ①④⑤，编号与入口 §二 一一对应）

**②参数** 与 **③工作目录事实** 的正文留在入口 §二，此处不重复（防双源漂移）；**②是对话事实，脚本不覆盖**。

**①OpenSpec 根**（脚本第一步）：`preflight-plan.mjs --change <变更名>` 的 `openspec=` 行直接给结论。`VERDICT openspec-uninitialized` 等价 `root=null`——**绝不副作用创建** `openspec/`，向用户给三选一并等答复：①`openspec init`；②指定已注册 store（`openspec store list --json` 取 id，后续命令带 `--store <id>`）；③放弃，按普通对话处理。`store-unresolved` = 项目经 store 接入但本机无法解析——停下展示 `message`/`fix`，不当未初始化。**脚本缺失或 exit 2 → 人工兜底**：`openspec list --json` 读 `root`（对象=已接入；`null`=未接入，非 0 退出是答案不是故障）；报错以 `Declared in` / `Invalid store declaration in` 开头并指向本项目 `openspec/config.yaml` = store 无法解析，展示 `message`/`fix`。

**④能力自检**：脚本 `capability=` 行给 `openspec-propose`、`openspec-explore`、`grill-me` 可用性。**前两者必须级**（`explore` 用于串行阶段 1 与并行 1.5 第 4 步审视）——缺失 → `VERDICT skills-missing`，按 [failure-modes.md](failure-modes.md) 修复，仍失败**问用户三选一**（裸调研/改并行/终止），**不静默降级**。**`grill-me` 缺失 → 降级为普通按轮提问并告知**（仍守「只问前置已定项、≤5 问/轮、附推荐、事实自查」）。脚本不可用时按同款人工加载核对。

**⑤路由自检**（阶段开工首跑）：按 [routing.md](routing.md) **混合授权**三步——`route-check --print-providers` → 逐 provider `list_subagent_models` → `--authorized-stdin`；确认读图任务 `vision` 可用。`mismatch` 或派发报路由错误按三档回退处置；`ok-static`（授权面未核对）留痕并依赖派发错误。

## 附：代码设计环节（阶段 1.7）

**消费时机**：阶段 1.5 收敛结束之后、阶段 2 落档之前。**恒派 fresh 子代理**（按 SKILL.md 第八节应用 `design` 路由，默认与规划三线同级强模型），**不随阶段 1 的编排模式变化**（串行下主会话自做=自查自纠）。

**输入材料按编排**（提示内逐字读全）：并行 = 需求原文 + `/tmp/spec-flow/<change>/line-a.md` + `line-b.md` + `diff-matrix.md`；串行 = 需求原文 + `/tmp/spec-flow/<change>/explore.md` + `decisions.md`。

**栈识别与 writer skill 接线（派发前，主会话）**：只读探测目标项目（含 monorepo 子包）——`pom.xml`/`build.gradle(.kts)` 含 `spring-boot` 判 **Spring**；`nuxt.config.{ts,js,mjs}` 存在或 package.json 依赖含 `nuxt` 判 **Nuxt**；**双命中则两者都加载**。**纯文档/技能类**（触达面全为 markdown 文档/技能、零应用代码）→ 默认命中 `writing-skills`，不问三选一；命中后核对聚合层 `~/.agents/skills/<name>/` 存在，不可加载按 [failure-modes.md](failure-modes.md) 处置顺序修复，仍失败**报告问用户**（**不允许静默降级**，区别于 `grill-me` 缺失降级）。**皆未命中 → 问用户三选一**：①指认现有 skill（可点名任一聚合层 skill）／②明确豁免本次加载并如实标注（仅本次有效）／③终止流程——**不静默跳过**。结论与证据记入阶段摘要，**并写入落档 `design.md` 决策记录**——spec-apply 执行侧与接续恢复从工件读取该结论，不再依赖本会话记忆；**阶段 3 沿用同一结论**（spec-apply 侧无从取得时重识别一次）。提示必须**自包含**，模板如下：

```
你的角色：**代码设计线（阶段 1.7）**——产出**代码级蓝图**（触达哪些文件、怎么改、接口与数据形状、为什么这么定）；双线=需求级轻重与风险（串行单线=需求级调研），设计线=代码级蓝图，**不要把上游结论复读一遍**
项目根（绝对路径）：<project root>
需求原文：<用户需求，逐字>
输入材料（逐字读全）：<按上方「输入材料按编排」逐字列出实际存在的文件路径>
你的产物路径：/tmp/spec-flow/<change>/code-design.md
产出要求（深度契约，内容六字段，字段名照抄、不得缺项、不得合并）：
  ① 触达面清单：逐文件路径（**注明所属仓**——根仓/子仓名）+ 改动意图 + 关键改动点
  ② 证据锚：每个触达模块 ≥1 条 file:line 代码事实；新建文件标「新建」
  ③ 接口与数据形状：函数签名 / 类型 / 配置键
  ④ 决策记录：每个决策附**被否方案与理由**，≥1 条反例
  ⑤ 逐任务组实现要点：与 tasks 的任务分组一一对齐
  ⑥ 设计假设与未决项
行为约束（二条，恒成立）：
  - 验证映射落**具体命令或断言**，禁止「已实现」「工作正常」这类空话
  - **不推翻**收敛留痕（diff-matrix.md / decisions.md）的已定结论；发现矛盾**上浮待决，不重开收敛**
先加载 skill：<按栈识别点名；本仓纯文档/技能类为 writing-skills，其他栈按上文栈识别判据或用户指认>，其规范（分层方向、复用优先、任务拆分粒度等）是本次设计的**硬约束**；加载失败按待决问题上浮，**不静默跳过**。
设计线上行精简段（仅决/异两类，节奏不变）：send_message(agent="lead") 直报根会话，单发不候复、不在此等待答复；失败降级为回执上浮；上浮项并入落档分歧点提问。格式见 spec-apply 的 refs/coordination.md §7：决/异：[上行][<change>][设计][决|异] 问题=<…> / 选项=<a|b> / 推荐=<a>。
另立「待决问题」节（在六字段之外）：每条含 问题 / 选项 / 你的推荐 / 影响面；无待决项时写「无」。
硬约束：只允许写你自己的那一份产物；不得写项目文件、不得改 openspec/；不得读取、引用或等待其他子代理。
```

**回执核对清单**（主会话逐条做，顺序固定）：①产物**存在且非空** → ②六字段**齐备** → ③触达面**逐路径点名**（每条含路径与关键改动点，不空泛）→ ④逐组要点**覆盖全部任务组** → ⑤待决项**上浮**（并入落档提问）→ ⑥**writer 加载回执**：注明已加载的 writer skill 名（或豁免依据）。任一条不过 → **重派一次**；仍失败按 [failure-modes.md](failure-modes.md) 同构处置并**如实报告**，不得静默降级。

**上浮接线**：阶段 1.7 的待决问题**并入「落档细节」第 3 步「分歧点提问」**一次问清——不新开通道、不积压到落档之后。

**三档分降**（主会话在派发前判定，档位记入阶段摘要）：
- **L2 全深度**（默认）：六字段与二行为约束全部执行。
- **L1**（触达面 ≤2 文件**且**无新接口）：字段 ③④⑤ 与验证映射允许**单行简述**；①⑥ 与二行为约束**恒成立**。
- **L0**（trivial：单文件 + 无接口变更 + 无逻辑分支变化）：**豁免 fresh 派遣**，主会话 **inline 一行断言**落档；**产物 schema 恒在**（`code-design.md` 必须存在，内容即该一行断言）；该断言标注「**未触 writer 约束**」，发现涉分层/拆分/接口即升 L1/L2 并照常加载 writer skill。

## 附：阶段 1.75 界面演示 gate（自 SKILL.md §六 外移）

**消费时机**：阶段 1.72 方案质疑回执核对通过之后、阶段 2 落档之前（1.72 见 [challenge.md](challenge.md)）；**由主会话 inline 执行**（不派子代理——本环节要逐轮看图确认，子代理无法直问用户；映射文件不设 `demo` 键）。判定标准、排除表、L1/L2/L3、产物规范与自检序列的**唯一权威源是 skill `ui-demo`**——本文件不复述判据，只写落点、留痕与落档接线。

1. **判定与留痕**：加载 `ui-demo` 按其判定表判 C1∧C2∧C3 与排除表。命中 → 在 `/tmp/spec-flow/<change>/code-design.md` 末尾追加 `## 附：阶段 1.75 界面演示（判定与确认）`，逐行记 C1/C2/C3 事实依据、分档与理由、产物路径、确认结论（确认／改稿轮次／豁免依据）。未命中 → 同处记一行 `1.75 未触发：<哪条不成立或命中哪行排除表>`——**一行也必须有**，供执行侧与接续恢复审计。
2. **产出与预览**：先落 `/tmp/spec-flow/<change>/demos/<slug>.html`（容器内路径），**宿主等价路径 = `/data/tmp/spec-flow/<change>/demos/<slug>.html`**（容器 `/tmp` 即宿主 `/data/tmp`，身份挂载三端同见）。自检按 `ui-demo` 的 chrome-shared 序列对 `file:///tmp/...` 截图并核对控制台；MCP 不可用按该 skill 的降级路径如实标注证据缺口。
3. **确认问法（一次问清；按 SKILL.md 第十节『追问契约』发起）**：`①确认，转入落档　②要改：<具体点>　③降档/豁免（写明依据）`——**三选项语义不变，只换承载**。**未取得确认不得落档**；否决则改稿重出，不进入落档。
4. **落档接线**：复制清单与机械断言分别见『附：落档细节』第 1 步与第 4 步新增的两句（本文件不另立第三处）。

## 附：落档细节（自 SKILL.md §七 外移）

加载 `openspec-propose` skill，按其规程生成工件；输入 = 需求原文 + 并行（`line-a.md`+`line-b.md`+`diff-matrix.md`）/ 串行（`explore.md`+`decisions.md`）+ `code-design.md`（**第 5 材料**，阶段 1.7 产物；缺收敛留痕说明阶段 1.5 未做完、缺 `code-design.md` 说明阶段 1.7 未做完——先补做再落档）。

1. **生成四件套 + 复制两份规划材料**：生成 `proposal.md`、`specs/<capability>/spec.md`（delta，保持既有 capability 路径）、`design.md`、`tasks.md`。`design.md` **逐断言承载 `code-design.md` 的深度契约**（①触达面 ②证据锚 ③接口与数据形状 ④决策 ⑤逐组要点 ⑥假设与未决项），落档时**逐条核对**通过后再继续；**决策记录须含栈识别结论**（writer skill 名与证据，SKILL.md 第六节）。**随后把 `/tmp/spec-flow/<change>/code-design.md` 与 `diff-matrix.md`（串行 `decisions.md`）复制入 `openspec/changes/<change>/`**——**落档副本自此为权威**（执行期组段终形态化、R<n> 留痕与接续恢复读它；`/tmp` 侧原件不再维护；`explore.md`/`line-a.md`/`line-b.md` 不入库）。**界面演示已触发时**（`code-design.md` 含「阶段 1.75 界面演示」附录），把 `/tmp/spec-flow/<change>/demos/` **整目录**复制入 `openspec/changes/<change>/demos/`（保留文件名，空目录视为缺失）；未触发则不建 `demos/`。
2. **`tasks.md` 必须满足执行批次契约**（硬约束，后续执行直接依赖）：
   - 以 `## N. 组名` 编号分组表达**执行批次**；`N` 递增；**组=审核/提交批次，不限定执行顺序**（step 按组序；auto 按就绪窗口跨组并发）。
   - **组即审核/提交批次**：组内单任务是合法常态（单任务因依赖或写冲突单独成组时不强行拆并）；分组粒度**兼顾用户审核节奏**。
   - **组内任务互不依赖、可并行**：组内写范围不相交（且 `范围：` 不相交）；不得含互为前置或写同一文件的多个任务；有此情况必须拆到不同组。
   - 已加载 writer skill 时，任务拆分粒度**同时满足该 skill 的拆分规定**（**引名不复述数值**，防双源漂移）。
   - 每任务一行 `- [ ] N.M <一句可执行描述>；范围：<仓内相对路径>；验证：<验证句>`；描述须**引用该任务触达文件在 `code-design.md` 触达面清单中的条目编号**（T 编号与 `范围：` 字段并存，硬契约）；**`范围：` 是就绪窗口唯一机械输入**：位于 `；` 段内、`；验证：` 前，多路径逗号分隔、目录以 `/` 结尾，禁 brace/glob/绝对路径/`..`，零写仓写 `范围：无`，**精确到文件粒度**（防同目录假冲突损失并发）。就绪窗口 = 各任务 `范围：` 无重叠才同窗、冲突自动延后；全无 `范围：` 的旧变更回退组序（legacy）；step-task/step-group 保持组序与停留语义。
   - **验证句**必须是第三方可核对的（具体命令、文件路径+断言、可观察输出），禁止「已实现」「工作正常」这类空话。例：`验证：python3 -c "import yaml;d=yaml.safe_load(open('x.yaml'));assert 'models' in d"` 退出码 0；或 `验证：grep -n 'spec-plan' agent/skills/README.md 命中且表格行存在`。
   - **单组任务数 ≤ 映射文件 `parallelism`（缺键按 3）**（step 模式并发上限），超出则拆组；**auto 并发上限由映射 `parallelism` 与在线上限共同约束**。
3. **分歧点提问**：工件之间存在取舍、design 有多种方案、需求有歧义时，一次问清；不自行拍板。**阶段 1.7 设计线与 1.72 质疑线上浮的待决项并入此处**（见「附：代码设计环节（阶段 1.7）」与 [challenge.md](challenge.md) 的上浮接线），不新开通道。
4. **校验（两段式）**：先机械断言两份落档材料已在变更目录——`test -f openspec/changes/<change>/code-design.md` 与 `test -f openspec/changes/<change>/diff-matrix.md`（串行 `decisions.md`），任一缺失回到第 1 步补复制（`openspec validate` 只认工件结构，不覆盖附加文件）；再跑 `openspec validate <change> --strict`，必须退出码 0 且无 error/warning。任一不通过则修工件重跑，**不得带病落档**。
   - **界面演示产物断言（条件项）**：`code-design.md` 含「阶段 1.75 界面演示」附录时，`test -d openspec/changes/<change>/demos && test -n "$(ls -A openspec/changes/<change>/demos/)"` 退出码 0，且该目录随第 7 步一并 `git add`；未触发则跳过本行并在 `design.md` 决策记录留未触发判定；若 `demos/` 下存在子目录（页套），则 `test -f <子目录>/index.html` 退出码 0。
5. **落档即停（规划边界）**：本阶段只产出规划工件，**不写项目代码、不在同一轮继续执行**。
6. **展示摘要**：变更名、四件套与两份材料路径（`code-design.md`、`diff-matrix.md`/`decisions.md`）、**触达仓清单**（根仓工件/各代码子仓——执行侧执行环境决策与多仓分立提交的输入）、任务组数与条数、每组并行度、验证句样例、风险与未决项（含阶段 1.5 收敛中未答的决策项）。
7. **落档工件单独提交一次**：只 `git add` 该变更目录 `openspec/changes/<change>`（含新建的 spec delta 与两份材料副本），提交信息 `docs(openspec): 落档 <change>`；目标仓库既有中文惯例时从惯例。
8. **固定收尾**：告知用户 `/spec-flow continue <change>` 随时接续执行——本流程不涉及执行模式、不派执行子代理（被 spec-workflow 委托时由其衔接后委托 spec-apply 继续（模式/引擎由其承接））。
