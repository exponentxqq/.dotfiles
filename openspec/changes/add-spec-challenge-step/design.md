# Design

## Context

spec-plan 规划流水线现为 `阶段1 → 1.5 收敛 → 1.7 代码设计 → 1.75 界面演示（条件） → 2 落档`；方案定型后无对抗性审查环节（proposal.md Why 已论证增量价值与五项生效条件）。约束事实：

- **码点硬约束**：「单次加载完整交付」要求入口与每个 refs 文件各自 ≤8192 码点——`spec-plan/SKILL.md` 7774、`refs/planning.md` 7666、`refs/routing.md` 3752、`spec-workflow/SKILL.md` 7211、`spec-apply/refs/routing.md` 4836。
- **在途变更**：`harden-spec-dispatch-routing` 未提交（18 处脏改动）；本变更触达面与其零交集，**唯二例外**为 `dsh/README.md` 与 `agent/skills/spec-apply/refs/routing.md`（用户裁决 DQ2=c 授权触碰、接受同文件冲突）。
- **路由事实**：`zcode-plan/glm-5.4` 与 `deepseek-official/deepseek-flash` 均已在 profile `allowedModels`（零 profile 改动）；`route-check.mjs:116` 按 yaml 键自动枚举（bin/lib 脚本零改动），硬编码键集只在两个测试文件。
- **栈识别结论**：触达面零应用代码（全 markdown 技能 + YAML 配置）→ writer skill = **`writing-skills`**（纯文档/技能类分支默认命中，不问三选一；识别证据：触达面 11 文件中 9 个为 markdown、2 个为 YAML/测试期望，无任何应用代码）。其「重参考外置、recipe 而非禁令、Iron Law（先失败测试后写技能）」为本设计硬约束（落点见逐任务组要点 5.0）。

## Goals / Non-Goals

**Goals:**

- 阶段 1.72 方案质疑线成为 spec-plan 固定环节（1.7 回执核对后、1.75 前），核心提示词按用户给定思路逐字展开。
- 五项生效条件（独立 fresh 视角/证据门槛/严重度分级/覆盖核对/翻案只上浮）全部落为可机械核对的产物契约。
- 全部触达文本与 spec delta 同步，`challenge` 键成为共用映射文件第五个规划键。

**Non-Goals:**

- 不改执行半程行为（spec-apply/spec-done 无新环节；T13 仅同步其 refs 键表文字）。
- 不重排既有阶段编号（1.5/1.7/1.75/2 原位）。
- 不改 grill-me 方法论与追问契约；不动 profile 白名单与 tools/spec-check bin/lib 脚本。
- 不新增持久状态与第三入库材料（challenge.md 落 /tmp，结论附录随 code-design.md 入库）。

## Decisions

> 完整论证（被否方案/理由/反例）见 [code-design.md](code-design.md) ④ D1–D10；此处逐条结论化。

- **D1 位置 = 阶段 1.72**（1.7 后、1.75 前）：攻击材料最全（设计含 file:line 证据锚）、修正成本最低（落档前 /tmp 可改）、翻案不废演示。被否：1.6（方案未具体化、与 B 线/审视重叠）、落档后（改已提交工件）、并入 1.7 提示（作者自查自纠）。
- **D2 执行者 = fresh 具名子代理 + 新增 `challenge` 键**（用户收敛 Q2 定案）：语义清晰、可独立调档；键值 `zcode-plan/glm-5.4` + fallback `deepseek-official/deepseek-flash`（均已在白名单）。被否：复用 panel 键（`--model panel` 会同时改复算与质疑、无法分别审计）、主会话 inline（独立性弱，仅作 L0 形态）。
- **D3 留痕 = challenge.md 落 /tmp + 结论附录入 code-design.md**（同 1.75 附录模式）：零落档断言改动，执行侧可从第 5 材料审计。被否：第三入库材料（断言/复制契约/恢复协议全要扩）。
- **D4 翻案处置 = 上浮用户、并入落档分歧点**（用户收敛 Q3 定案）：与「矛盾上浮不重开收敛」纪律同构；用户三选一（回 1.5 / 回 1.7 / 带已知缺陷落档）。被否：自动回 1.5（误判引发 churn 失控）。
- **D5 降档 = 沿 1.7 三档同构**（用户收敛 Q5 定案）：判据复用（L0 单文件+无接口+无分支豁免派遣；L1 ≤2 文件且无新接口精简；L2 全深度）；默认同 1.7 档位、只允许上调。
- **D6 增量价值 = 值得加（条件成立）**：既有 7 类机制无环节以「推翻已定整体方案」为显式目标；本环节把方案级错误的修正点前移到修正成本最低点。五项生效条件弱化任一项则增量转负（详见 proposal Why）。
- **D7 delta 范围 = 最小 delta**（用户裁决 DQ3=a）：spec-plan 2 条（ADDED 质疑线 + MODIFIED 路由）、spec-workflow 2 条（MODIFIED 入口 + MODIFIED 路由）；不增补「规划派发的路由显式化与压缩恢复」条（其「任何 fresh 子代理」语义已覆盖，键表权威在路由条）。
- **D8 提示词形态 = recipe + 行为约束**：产物字段顺序固定（摘要/覆盖核对/攻击点/重评估/处置建议）可机械核对；writer 约束一行（不把合规设计判为缺陷），不强制质疑者加载 writer 全文（防站到作者规范一侧弱化反对者立场）。
- **D9 附录作者 = 主会话**：质疑子代理只写 challenge.md，主会话串行追加附录（1.72 → 1.75 顺序），避免并发写 code-design.md。
- **D10 同文件冲突 = 用户授权触碰**（用户裁决 DQ2=c）：T12/T13 触碰两处含在途变更未提交 diff 的文件；提交方式不在设计内决定——执行期组收尾呈证混合 diff、由用户裁决整文件提交（在途先行）或选择性暂存，不得静默吞并；其余 16 处脏改动仍不触碰。
- **分歧点裁决汇总**：DQ1=a（T8 测试同步 8 键，bin/lib 脚本零改动）；DQ2=c（T12/T13 一并改，接受冲突）；DQ3=a（最小 delta）。
- **阶段 1.75 界面演示：未触发**——C1 不成立（触达面为 markdown 技能文档、YAML 路由配置与测试期望，零界面产出，命中排除表「纯后端 / CLI / 数据迁移 / 配置 / 脚本」行）；判定留痕见 [code-design.md](code-design.md) 末「附：阶段 1.75 界面演示（判定与确认）」。
- 执行环境：直用主工作区（衔接点用户选定 2026-12-02；判据命中「无关脏改动存在」——18 处属在途变更 harden-spec-dispatch-routing，但触达面 11 文件全部位于根仓（工件仓不建 worktree）→ 隔离无对象；脏改动风险由 D10 混合 diff 组收尾呈证 + 任务 6.4 工作区纪律管控；其中 dsh/README.md 与 agent/skills/spec-apply/refs/routing.md 为 T12/T13 授权触碰同文件）。创建于 2026-12-02

## 深度契约承接（自 code-design.md 逐项断言）

### 触达面清单（T1–T13，全部 dotfiles 根仓）

| ID | 文件 | 意图 | 码点（现→设计后/上限） |
| --- | --- | --- | --- |
| T1 | `agent/skills/spec-plan/SKILL.md` | 入口骨架：流水线行（`:15`）、`--model` 键列（`:32`）、消费时机表行（`:41` 后）、§六 1.72 骨架段（`:96` 后、`:98` 前，不改 §六标题）、§八键表（`:110`） | 7774→8128（内控 8140/硬限 8192） |
| T2 | `agent/skills/spec-plan/refs/challenge.md` | **新建**：1.72 展开正文 8 节（消费时机/档位与派发前准备/派发模板/回执核对/翻案与修正处置/留痕与落档接线/失败处置/维护与验证） | 0→≤6000（硬限 8192） |
| T3 | `agent/skills/spec-plan/refs/planning.md` | 接线：1.75 消费时机改 1.72 之后（`:55`）；落档分歧点承接 1.72 上浮项（`:75`） | 7666→7749（内控 7780） |
| T4 | `agent/skills/spec-plan/refs/routing.md` | 键表与派发规约加 `challenge`（`:5`/`:13`/`:16`/`:20`） | 3752→≤4002（内控 4200） |
| T5 | `agent/skills/spec-workflow/SKILL.md` | 总览流水线行同步（`:15`） | 7211→7225（内控 7300） |
| T6 | `dsh/spec-workflow.yaml` | 新增 `challenge` 键（design 块后）+ 头注释三处（键列/「五条规划键」/「规划三线与质疑线」） | 1618→~1780（无码点约束） |
| T7 | `dsh/commands/spec-plan.md` | 薄壳 description 加「方案质疑」（`:2`） | 331→336 |
| T8 | `tools/spec-check/test/mapping.test.mjs` + `test/cli.route-check.test.mjs` | 硬编码键集 7→8（mapping `:27` 测试名、`:29` 排序数组；cli `:21` `/mapping=8/`）；bin/lib 脚本零改动 | 3 行期望 |
| T9 | 本变更 `specs/spec-plan/spec.md` | ADDED「阶段 1.72 方案质疑线」（正文 420 字符+5 场景）+ MODIFIED「阶段级模型路由（规划键·恒适用）」（380 字符+5 场景） | 已生成（落档产物） |
| T10 | 本变更 `specs/spec-workflow/spec.md` | MODIFIED「固定工作流入口」（482 字符+5 场景）+ MODIFIED「阶段级模型路由」（340 字符+4 场景） | 已生成（落档产物） |
| T12 | `dsh/README.md` | `:132` 阶段序列加 1.72、`:135` 键表加 challenge、`:184` 阶段描述加「1.72 方案质疑」（DQ2=c 授权触碰；含在途变更未提交 diff） | 23809→23911（无 8192 约束） |
| T13 | `agent/skills/spec-apply/refs/routing.md` | `:15` 规划键归属加 `/challenge`（DQ2=c 授权触碰；含在途变更未提交 diff） | 4836→4846（内控 4900/硬限 8192） |

不触达：profile 白名单、`tools/spec-check/bin|lib`、主规格 `openspec/specs/`、`agent/skills/README.md`、`mode/parallel.md|serial.md`、ui-demo/spec-apply/spec-done 行为、其余 16 处脏改动（逐条理由见 code-design.md 1.3）。

### 证据锚（逐模块 file:line，摘全表见 code-design.md ②）

spec-plan 流水线 `SKILL.md:15`｜参数键 `:32`｜消费时机 `:41`｜§六插入点 `:94–100`｜§八键表 `:110`｜1.75 消费时机 `refs/planning.md:55`｜落档分歧点 `:75`｜落档复制契约 `:64,66`｜路由 schema `refs/routing.md:5`｜键表 `:11–14`｜派发路由行 `:20`｜三档回退 `:49`｜spec-workflow 总览 `SKILL.md:15`｜状态载体 `:19`｜命令薄壳 `dsh/commands/spec-plan.md:2`｜yaml 头注释与 design 块 `dsh/spec-workflow.yaml:2,7,14,27–30`｜白名单 `dsh/profiles/web/cordis.patch.yml:277–286`｜route-check 键枚举 `tools/spec-check/bin/route-check.mjs:116`｜映射解析 `lib/mapping.mjs:227`｜测试硬编码 `test/mapping.test.mjs:27,29`、`test/cli.route-check.test.mjs:21`｜主规格锚 `openspec/specs/spec-plan/spec.md:368–390`、`openspec/specs/spec-workflow/spec.md:9–31,76–93`｜dsh README `:132,135,184`（脏工作区行号）｜spec-apply refs `routing.md:15`。

### 接口与数据形状

- **`challenge` 键**（唯一新机器可读形状）：`models.challenge = { provider: zcode-plan, model: glm-5.4, fallback: { provider: deepseek-official, model: deepseek-flash } }`；`--model challenge=<provider>/<model>` 可覆盖主路由；键值以 yaml 为唯一来源，`refs/challenge.md` 与模板不写具体模型值（`<provider>/<model>` 占位，防双源漂移）。
- **质疑派发模板**：全文见 [code-design.md](code-design.md) §3.2（唯一权威稿；执行期 `refs/challenge.md`「三、派发模板」逐字照抄）——路由行+ROUTE-ACK 自证、最强反对者角色、输入=decisions.md（并行 diff-matrix.md）+code-design.md（**不传 explore.md/line-*.md**，防重复上游）、核心指令（用户思路逐字）、工作顺序五步（覆盖→构造→分级→重评估→结论）、产物契约、行为约束（只读/证据门槛/翻案权在用户/先攻击后重评估/不重复上游）、上行段、回执 ≤8 行。
- **challenge.md 产物 schema**：`## 摘要`（路由/覆盖/攻击点计数/结论三选一）、`## 覆盖核对`（触达面逐项表）、`## 攻击点`（论点/证据 file:line/严重度三档/结论三态）、`## 重评估`（逐条回应翻案级+更优解代价对比）、`## 处置建议`；无证据不得翻案级/修正级。
- **code-design.md 质疑结论附录**：`## 附：阶段 1.72 方案质疑（结论与处置）`，字段含产物路径/路由与自证/档位与判据/覆盖/攻击点计数/关键证据/结论/处置/未触发降档依据；随第 5 材料入库。
- **档位**：判据完全复用 1.7（L0 单文件+无接口+无分支不派发；L1 ≤2 文件且无新接口；L2 默认）；只允许上调；1.7 为 L0 时 1.72 必为 L0；翻案后重做 1.7 不自动复跑 1.72（防循环，附录记「翻案后未复跑」）。

### 逐任务组实现要点（组间串行、组内无写冲突、单组 ≤6 ≤ parallelism 8）

- **组 1 RED 基线与模板草案**（只读仓 + /tmp）：1.1 RED 基线（裸审阅提示派 fresh 子代理审 code-design.md，回执落 /tmp；保存 18 处脏改动 git status 基线）；1.2 模板草案（3.2/3.3/3.4 抽取落 /tmp）。
- **组 2 新建 refs/challenge.md**（T2）：8 节结构，模板照抄 3.2，不写具体模型值。
- **组 3 入口骨架**：3.1 T1（SKILL.md E1–E5）；3.2 T3（planning.md E1/E2）。
- **组 4 总览/配置/键表/薄壳/文档**：4.1 T5；4.2 T6+T8（yaml 键与两测试一体）；4.3 T4；4.4 T7；4.5 T12（dsh/README.md，组收尾呈证混合 diff）；4.6 T13（spec-apply refs，同呈证）。
- **组 5 spec delta 形状与严格校验**（只读）：5.1 assert-delta.py 逐字断言（Requirement 正文 ≤500 字符、MODIFIED 标题与正文对主规格逐字一致、场景集合 ⊇ 主规格）；5.2 `openspec validate --strict`。
- **组 6 校验与回归**：6.1 全量码点断言（五文件内控上限一揽子）+ 白名单路径空白检查；6.2 `node --test tools/spec-check/test` 全绿 + route-check `key=challenge` + 授权面三步核对；6.3 GREEN dry-run（用最终模板真派质疑子代理攻 code-design.md，check-challenge.py 结构断言，status before/after diff 证只写 /tmp）；6.4 工作区纪律（新增条目路径 ⊆ 11 触达路径 ∪ 变更目录；stash list 不变）。

### 设计假设与未决项

假设 A1–A12 全文见 [code-design.md](code-design.md) ⑥（零 profile 改动/脚本零改动/challenge 为合法键名/栈识别/脏改动清单/在途交集仅 T12T13/challenge.md 不入库/附录顺序/档位默认/delta 长度口径 ≤500/主规格不改/1.72 只属规划半程）。**未决项已全部裁决**（Q1=a 测试同步、Q2=c 一并改、DQ3=a 最小 delta），无遗留待决。

## Risks / Trade-offs

- [码点溢出：入口余量仅 418（内控 8140）] → 入口只加骨架、模板全文外移 T2；超限回退顺序「删 §六骨架括注 → 删 E5 映射说明」，不得动模板。
- [MODIFIED 逐字偏差：标题/正文与主规格不一致即 `--strict` 红] → 组 5 assert-delta.py 逐字断言 + 失败即停上浮，不自行改 delta。
- [同文件冲突：T12/T13 含在途变更未提交 diff，整文件 git add 会吞并在途改动] → D10 处置：组收尾呈证混合 diff、用户裁决提交方式（在途先行提交或选择性暂存），不静默吞并（用户已授权接受冲突）。
- [质疑形式化：退化为盖章] → 五项生效条件全部落产物契约（覆盖核对逐项/证据门槛/严重度分级/翻案只上浮）+ RED/GREEN dry-run 验证模板有效性。
- [质疑 churn：翻案误判引发重开] → 翻案级只上浮用户裁决；翻案后重做 1.7 不自动复跑 1.72。
- [每变更多一轮子代理成本] → 三档分降（L0 豁免、L1 精简），判据复用 1.7 无新标准。
- [两处键表文档短暂与其他文档不一致（若在途变更先行合并）] → 权威源 `spec-plan/refs/routing.md` 已同步；skill 文本是执行依据。

## Migration Plan

纯文档/技能类变更，无运行时迁移：执行批次提交后即生效（下个 `/spec-plan` 或 `/spec-flow` 会话加载新 SKILL.md 与 refs）。回滚 = revert 对应提交（单仓线性提交链）。

## Open Questions

无（五项收敛决议 + 三项分歧点裁决均已定案并留痕）。
