# add-spec-challenge-step 代码设计（阶段 1.7）

> **设计线自证**：路由键=design 路由值=deepseek-official/deepseek-flash；系统提示实际模型=deepseek-flash；ROUTE-ACK model=deepseek-flash。
> **栈识别**：纯文档/技能类（触达面零应用代码，全部 markdown 技能 + YAML 配置）→ writer skill = `writing-skills`（已加载，其「技能文档结构 / 拆分粒度 / 产物用 recipe 而非禁令 / Iron Law」为本设计硬约束）。
> **输入**：需求原文、`/tmp/spec-flow/add-spec-challenge-step/explore.md`、`decisions.md`（逐字读全）。
> **边界**：不推翻 `decisions.md` 五项收敛结论；发现矛盾上浮待决，不重开收敛。全部触达文件属于 **dotfiles 根仓**（`/home/xuqinqin/develop/dotfiles`）。

---

## ① 触达面清单

> 条目编号 T1–T13 供 ⑤ 任务引用。T1–T8 与 T12–T13 为执行期写入；T9–T11 在落档阶段生成，执行期只校验/维护，见 1.3。

| ID | 文件（所属仓） | 改动意图 | 关键改动点 | 码点预算 |
| --- | --- | --- | --- | --- |
| T1 | `agent/skills/spec-plan/SKILL.md`（dotfiles 根仓） | 入口骨架：让 1.72 在流水线、消费时机、§六、§八可见，展开全部外移 T2 | **E1** `:15` 流水线行插 `阶段1.72 方案质疑 → `（+14）｜**E2** `:32` `--model` 键清单加 `challenge`（+10）｜**E3** `:41` 消费时机表加一行（+71）｜**E4** `:96` 后 §六在 1.7 段后、1.75 子节前加 `### 阶段 1.72 方案质疑` 骨架（+240；**不改 §六标题**，省 11 cp）｜**E5** `:110` §八键表加 `challenge` 与「1.72 质疑线」（+19；**不改「规划三线」**，理由见 1.1） | 7774 → 8128（+354）；内控 ≤8140，硬限 8192，余 64（内控 8140 时余 12） |
| T2 | `agent/skills/spec-plan/refs/challenge.md`（dotfiles 根仓） | **新建**：1.72 展开正文——派发模板、回执核对、档位、翻案/修正处置、留痕与落档接线、失败处置 | 8 节：`## 一、消费时机与触发` / `## 二、档位与派发前准备` / `## 三、派发模板`（3.2 全文）/ `## 四、回执核对清单` / `## 五、翻案与修正的处置` / `## 六、留痕与落档接线` / `## 七、失败处置` / `## 八、维护与验证` | 0 → ≤6000；硬限 8192，余 ≥2192 |
| T3 | `agent/skills/spec-plan/refs/planning.md`（dotfiles 根仓） | 接线：1.75 消费时机改为 1.72 之后；落档分歧点承接 1.72 上浮项 | **E1** `:55` `阶段 1.7 回执核对通过之后` → `阶段 1.72 方案质疑回执核对通过之后…（1.72 见 [challenge.md](challenge.md)）`（+42）｜**E2** `:75` `阶段 1.7 设计线上浮的待决项` → `阶段 1.7 设计线与 1.72 质疑线上浮的待决项`，并补 challenge.md 链接（+41） | 7666 → 7749（+83）；内控 ≤7780，硬限 8192，余 443（内控 7780 时余 31） |
| T4 | `agent/skills/spec-plan/refs/routing.md`（dotfiles 根仓） | 键表与派发规约加 `challenge` | `:5` schema 键列加 `challenge`｜`:12–13` 键表 `design` 行后加 `challenge` 行（应用点=1.72 质疑线，恒 fresh 具名，模板见 T2）｜`:16` 「规划线、复算线、设计线」→ 加「质疑线」｜`:20` 路由键枚举 `<lineA\|lineB\|panel\|design>` → 加 `challenge` | 3752 → ≤4002；内控 ≤4200，余 ≥4190 |
| T5 | `agent/skills/spec-workflow/SKILL.md`（dotfiles 根仓） | 总览流水线同步 1.72 | `:15` `阶段1.7 代码设计 →` 后插 `阶段1.72 方案质疑 → `（+14）；其余不动 | 7211 → 7225；内控 ≤7300，余 ≥967 |
| T6 | `dsh/spec-workflow.yaml`（dotfiles 根仓） | 新增 `challenge` 路由键（高/旗舰档） | 在 `design` 块（`:27–30`）后插 3.1 的 `challenge` 块；头注释 `:2` 键列、`:7` 「四条规划键」→「五条规划键」、「规划三线」→「规划三线与质疑线」、`:14` 分组注释同步 | 1618 → ~1780；无 8192 约束，YAML 解析 + 键断言为准 |
| T7 | `dsh/commands/spec-plan.md`（dotfiles 根仓） | 命令薄壳 description 同步阶段名 | `:2` `…→代码设计→落档提交…` → `…→代码设计→方案质疑→落档提交…`（+5） | 331 → 336；无 8192 约束 |
| T8 | `tools/spec-check/test/mapping.test.mjs` + `tools/spec-check/test/cli.route-check.test.mjs`（dotfiles 根仓） | **同步两处硬编码键集**：7 键 → 8 键（新增 challenge） | `mapping.test.mjs:27` 测试名「7 个键」→「8 个键」｜`:29` 排序数组插 `'challenge'`（`apply` 后）｜`cli.route-check.test.mjs:21` `/mapping=7/` → `/mapping=8/`；**不改 `bin/`、`lib/` 脚本** | 两测试共 3 行期望（mapping 2 行 + cli.route-check 1 行）；`node --test tools/spec-check/test` 为准 |
| T9 | `openspec/changes/add-spec-challenge-step/specs/spec-plan/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-plan delta | `## ADDED Requirements`：`### Requirement: 阶段 1.72 方案质疑线`（正文见 1.4，420 字符）+ 5 场景；`## MODIFIED Requirements`：`### Requirement: 阶段级模型路由（规划键·恒适用）`（主规格 `:368` 正文逐字 + 键列插 `challenge`/「质疑线」，380 字符，见 1.4）+ 原 4 场景 + 新场景 | 新建；Requirement 正文 ≤500 字符（openspec 2.1.1 口径） |
| T10 | `openspec/changes/add-spec-challenge-step/specs/spec-workflow/spec.md`（dotfiles 根仓） | **新建（落档生成）**：spec-workflow delta | `## MODIFIED Requirements`：`### Requirement: 固定工作流入口`（主规格 `:11` 正文逐字 + 尾句，482 字符）+ 原 4 场景 + 新场景；`### Requirement: 阶段级模型路由`（主规格 `:76` 正文逐字，键消费分工加 `challenge`，340 字符）+ 原 3 场景 + 新场景 | 新建；Requirement 正文 ≤500 字符 |
| T11 | `openspec/changes/add-spec-challenge-step/{proposal.md,design.md,tasks.md}`（dotfiles 根仓） | **落档生成，不在执行期写白名单** | proposal 的 Why 承载 D6 增量价值结论；design 决策记录承载本设计 ④ + 栈识别结论；tasks 分组对齐 ⑤（组间串行、组内无写冲突、单组 ≤8） | 无码点硬约束；`openspec validate --strict` 为准 |
| T12 | `dsh/README.md`（dotfiles 根仓） | 用户裁决 DQ2=c 扩触达：文档键表与阶段描述同步 challenge/1.72；**同文件含在途变更未提交 diff，接受冲突** | `:132` 阶段序列加 `1.72`｜`:135` 键表加 `challenge`｜`:184` 阶段描述在 1.7 后插 `1.72 方案质疑（…）`（逐字见 1.1）；执行侧提交处置见 1.1「T12/T13 同文件冲突处置」 | 23809 → 23911（+102）；**无 8192 约束**，以 grep 断言为准 |
| T13 | `agent/skills/spec-apply/refs/routing.md`（dotfiles 根仓） | 用户裁决 DQ2=c 扩触达：执行侧 refs 的规划键归属加 `challenge`；**同文件含在途变更未提交 diff，接受冲突** | `:15` `规划键归属` 的 `lineA`/`lineB`/`panel`/`design` 加 `/challenge`（逐字见 1.1）；提交处置同 T12 | 4836 → 4846（+10）；内控 ≤4900（余 54），硬限 8192，余 3346 |

### 1.1 关键改动的逐字落点（执行期照抄）

**T1 / SKILL.md**

- E1（`:15`）：
  - 原：`阶段1.7 代码设计 → 阶段1.75 界面演示（条件）`
  - 新：`阶段1.7 代码设计 → 阶段1.72 方案质疑 → 阶段1.75 界面演示（条件）`
- E2（`:32`）：`规划键（lineA/lineB/panel/design）` → `规划键（lineA/lineB/panel/design/challenge）`
- E3（`:41` 之后新增一行）：
  - `| 阶段 1.72 质疑 | [challenge.md](refs/challenge.md) —— 模板、核对、上浮、降档与落档接线 |`
- E4（`:96` 之后、`:98` 之前新增）：
  - 标题：`### 阶段 1.72 方案质疑（1.7 后、1.75 前）`
  - 正文：1.7 回执核对通过后，按 `challenge` 路由派 fresh 子代理（三档分降同 1.7，L0 豁免）对**已定型方案**做最强反对者攻击。产物 `challenge.md`（攻击点：论点/证据/严重度/结论），结论由主会话追加进 `code-design.md` 附录；翻案级上浮用户、并入落档分歧点，**不自行改方案**。细则见 [challenge.md](refs/challenge.md)。
- E5（`:110`）：
  - 规划键 `lineA`/`lineB`/`panel`/`design` → 规划键 `lineA`/`lineB`/`panel`/`design`/`challenge`
  - 阶段 1 A/B 线、1.5 复算线、1.7 设计线 → 阶段 1 A/B 线、1.5 复算线、1.7 设计线、1.72 质疑线
  - **不改**「规划三线恒为具名 fresh 子代理」：它指阶段 1 的 A/B/复算三线；design/challenge 的恒 fresh 由 §六 骨架承载。改成「规划线」会与同句「串行单线无派发、不消费」冲突（1.7/1.72 在串行下仍派发）。

**T3 / planning.md**

- E1（`:55`）：
  - 原：`**消费时机**：阶段 1.7 回执核对通过之后、阶段 2 落档之前；`
  - 新：`**消费时机**：阶段 1.72 方案质疑回执核对通过之后、阶段 2 落档之前（1.72 见 [challenge.md](challenge.md)）；`
- E2（`:75`）：
  - 原：`**阶段 1.7 设计线上浮的待决项并入此处**（见「附：代码设计环节（阶段 1.7）」的上浮接线），不新开通道。`
  - 新：`**阶段 1.7 设计线与 1.72 质疑线上浮的待决项并入此处**（见「附：代码设计环节（阶段 1.7）」与 [challenge.md](challenge.md) 的上浮接线），不新开通道。`

**T4 / routing.md**

- `:5`：`（规划键 \`lineA\`/\`lineB\`/\`panel\`/\`design\`；能力键 \`vision\` 单行）` → 键列加 `/\`challenge\``。
- `:13` `design` 行后新增：`| \`challenge\` | 阶段 1.72 方案质疑子代理（1.7 后、1.75 前；恒 fresh 具名；三档分降同 1.7；模板与核对见 [challenge.md](challenge.md)） |`
- `:16`：`规划键恒适用——规划线、复算线、设计线即具名 fresh 子代理` → `…设计线、质疑线即具名 fresh 子代理`。
- `:20`：`路由键=<lineA|lineB|panel|design>` → `路由键=<lineA|lineB|panel|design|challenge>`。

**T6 / yaml**（`design` 块后插入；头注释同步见 3.1）

```yaml
  challenge:
    provider: zcode-plan
    model: glm-5.4
    fallback: { provider: deepseek-official, model: deepseek-flash } # 异家兜底
```

**T8 / 两个测试文件**

- `tools/spec-check/test/mapping.test.mjs:27`：`'真实映射文件守卫：7 个键、路由形态与顶层键'` → `'真实映射文件守卫：8 个键、路由形态与顶层键'`
- `tools/spec-check/test/mapping.test.mjs:29`：数组改为 `['apply', 'challenge', 'design', 'lineA', 'lineB', 'panel', 'verify', 'vision']`
- `tools/spec-check/test/cli.route-check.test.mjs:21`：`assert.match(result.stdout, /mapping=7/);` → `/mapping=8/`（`allowedModels=8` 不动）

**T12 / dsh/README.md（当前脏工作区行号）**

- `:132`：
  - 旧（字面）：`阶段 1→1.5→1.7→2，落档提交即收尾`
  - 新（字面）：`阶段 1→1.5→1.7→1.72→2，落档提交即收尾`
- `:135`：
  - 旧（字面）：`规划键（lineA/lineB/panel/design/vision）`
  - 新（字面）：`规划键（lineA/lineB/panel/design/challenge/vision）`
- `:184`（长行，仅插一句；锚点如下）：

```text
旧（锚点）：→ 2 落档（
新（锚点）：→ 1.72 方案质疑（fresh 具名子代理按 `challenge` 键攻击已定型方案；结论附录入 `code-design.md`；翻案级上浮用户；三档分降同 1.7）→ 2 落档（
```

- 说明：`:132` 是同一文件内的阶段序列一致性（非用户点名的 `:135/:184`，但与它们同源，纳入 T12）；不改该文件其他段落。

**T13 / agent/skills/spec-apply/refs/routing.md（当前脏工作区行号）**

- `:15`：

```text
旧（字面）：**规划键归属**：`lineA`/`lineB`/`panel`/`design` 由 spec-plan 消费
新（字面）：**规划键归属**：`lineA`/`lineB`/`panel`/`design`/`challenge` 由 spec-plan 消费
```

- 说明：该文件为 spec-apply 的 refs，受单次加载 8192 码点硬限；当前 4836，+10，内控 ≤4900。

**T12/T13 同文件冲突处置（执行侧，必写进组收尾呈证）**

两文件与在途变更 `harden-spec-dispatch-routing` **同文件**（其未提交 diff 已在工作区）。执行期批次提交只 `git add` 本变更触达文件时，会把在途改动一并带入暂存；处置：

1. 组收尾审核呈证时**显式向用户指出**「该文件含在途变更未提交改动」，并贴 `git diff -- <file>` 的混合 diff（本变更新增行 + 在途改动）。
2. 由用户裁决提交方式：**整文件提交需在途变更先行提交**，或**选择性暂存**（只 stage 本变更行）；**不得静默吞并**。
3. 本设计不要求 stash/commit/revert 在途改动；裁决原文「本变更一并改（接受冲突）」留痕于 ⑥ A5 与 Q2。

### 1.2 码点预算表（逐文件）

| 文件 | 当前 cp | 计划增量 | 设计后 | 内控上限 | 硬上限 | 余量（对 8192） | 验证 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `agent/skills/spec-plan/SKILL.md` | 7774 | +354 | 8128 | 8140 | 8192 | 64 | `python3 -c "assert len(open('agent/skills/spec-plan/SKILL.md',encoding='utf-8').read())<=8140"` |
| `agent/skills/spec-plan/refs/challenge.md` | 0（新建） | ≤6000 | ≤6000 | 6000 | 8192 | ≥2192 | 同式，`<=6000` |
| `agent/skills/spec-plan/refs/planning.md` | 7666 | +83 | 7749 | 7780 | 8192 | 443 | 同式，`<=7780` |
| `agent/skills/spec-plan/refs/routing.md` | 3752 | ≤250 | ≤4002 | 4200 | 8192 | ≥4190 | 同式，`<=4200` |
| `agent/skills/spec-workflow/SKILL.md` | 7211 | +14 | 7225 | 7300 | 8192 | ≥967 | 同式，`<=7300` |
| `dsh/spec-workflow.yaml` | 1618 | ~+160 | ~1780 | — | — | — | YAML 解析 + 3.1 键断言 |
| `dsh/commands/spec-plan.md` | 331 | +5 | 336 | — | — | — | `grep -c '方案质疑'` = 1 |
| `dsh/README.md`（T12） | 23809 | +102 | 23911 | — | — | — | **无 8192 约束**；`grep -c '1.72 方案质疑'` = 1 且键表含 `design/challenge/vision` |
| `agent/skills/spec-apply/refs/routing.md`（T13） | 4836 | +10 | 4846 | 4900 | 8192 | 3346 | `python3 -c "assert len(open('agent/skills/spec-apply/refs/routing.md',encoding='utf-8').read())<=4900"` |
| `tools/spec-check/test/mapping.test.mjs` | 2899 | ~+20 | ~2920 | — | — | — | `node --test tools/spec-check/test/mapping.test.mjs` |
| `tools/spec-check/test/cli.route-check.test.mjs` | 3885 | ~+1 | ~3886 | — | — | — | `node --test tools/spec-check/test/cli.route-check.test.mjs` |
| T9/T10 delta | 0（新建） | — | — | — | — | — | Requirement 正文 ≤500 字符；`openspec validate --strict` |

> 入口增量 354 ≤ 任务给定的 418 上限；**入口只加骨架，模板与展开全部在 T2**。若实际写入超出 8140，按「删 §六骨架的括注 → 删 E5 的映射说明」顺序回退，不得动 T2 模板。

### 1.3 明确不触达（含理由）

| 文件 | 理由 |
| --- | --- |
| `openspec/specs/spec-plan/spec.md`（主规格） | 主规格只在归档时由 `spec-done` 同步；本变更只写 delta（T9/T10） |
| `dsh/profiles/web/cordis.patch.yml` | 零 profile 改动：`zcode-plan/glm-5.4`（`:277–278`）与 `deepseek-official/deepseek-flash`（`:285–286`）均已在 `allowedModels` |
| `tools/spec-check/bin/route-check.mjs`、`lib/mapping.mjs` | 脚本零改动：`route-check` 在 `:116` 按 `mapping.models.keys()` 自动枚举；`mapping.mjs:227` 解析任意键；只有 T8 的两个测试文件硬编码键集 |
| `agent/skills/README.md` | 没有新增 skill，只是既有 spec-plan 新增 refs 文件；登记表不列 refs |
| `agent/skills/ui-demo/`、`agent/skills/spec-apply/`、`agent/skills/spec-done/` | 1.72 是规划线，不改执行半程行为与 1.75 判定（T13 仅同步 spec-apply refs 的规划键归属，不改执行流程） |
| `agent/skills/spec-plan/mode/parallel.md` / `serial.md` | 只承载阶段 1 编排，1.72 不属于阶段 1 |
| `.gitignore`、`zsh/.zshenv`、`dsh/profiles/web/*`、`opencode/opencode.jsonc`、`tools/spec-check/lib/snapshot.mjs` 等 | **其余 16 处**脏改动，不触碰、不 stash、不 commit、不 revert |

> **原不触达项已被用户裁决撤销**：`dsh/README.md` 与 `agent/skills/spec-apply/refs/routing.md` 原列本表；用户 DQ2=c「本变更一并改（接受冲突）」将其转为 T12/T13（见 1.1 与 ⑥ A5/A6）。除这两处外，其余 16 处脏改动仍严格不触碰。

### 1.4 spec delta 逐字稿（落档生成 T9/T10 的验收基准）

> 路径：T9 `openspec/changes/add-spec-challenge-step/specs/spec-plan/spec.md`；T10 `.../specs/spec-workflow/spec.md`。两文件均以 `# Spec Delta` 开头，按 `## ADDED Requirements` / `## MODIFIED Requirements` 分节。**MODIFIED 的既有 scenario 正文逐字照抄主规格**，只追加下述新 scenario。

**T9 · ADDED（正文 420 字符，硬上限 500）**

```text
阶段 1.7 回执核对通过后、阶段 1.75 之前，spec-plan SHALL 沿 1.7 三档分降执行方案质疑：L2/L1 SHALL 按 `challenge` 路由派 fresh 具名子代理，以最强反对者视角攻击已定型方案，产出 `challenge.md`——攻击点 SHALL 含论点、证据（file:line 或可复现命令）、严重度（翻案级/修正级/记录级）与结论，无证据 SHALL NOT 列为翻案级/修正级；结论附录 SHALL 由主会话追加进 `code-design.md`。翻案级 SHALL 上浮用户、并入落档分歧点提问，修正级 SHALL 并入落档工件，SHALL NOT 自行改方案或重开收敛；L0 SHALL 豁免派遣并留一行断言，未触发或降档 SHALL 留痕。质疑只读，SHALL NOT 修改规划材料、项目文件或 openspec 工件；派发失败 SHALL 重派一次，仍失败如实报告，不静默跳过。
```

场景（名称 + WHEN/THEN）：

1. `独立派发与路由自证` — WHEN 阶段 1.7 回执核对通过且档位为 L2/L1；THEN 主会话按 `challenge` 路由派 fresh 具名子代理，提示含路由键与映射文件路径，子代理回执首行 ROUTE-ACK（或失配时 ROUTE-MISMATCH 并停手上行）。
2. `翻案级上浮用户裁决` — WHEN 质疑报告存在翻案级攻击点；THEN 主会话把问题、选项、推荐与影响面并入落档分歧点提问，用户裁决前不自行改方案、不重开收敛。
3. `修正级并入落档` — WHEN 质疑报告存在成立的修正级攻击点；THEN 主会话在 code-design.md 附录记录，并在落档 design.md、tasks.md 与相关 spec delta 逐条并入。
4. `L0 豁免 inline 断言` — WHEN 触达面命中 L0（单文件、无接口变更、无逻辑分支变化）；THEN 不派发质疑子代理，code-design.md 追加一行「1.72 L0 豁免：<判据事实>」；发现涉接口或多文件时升 L1/L2。
5. `未触发或降档留痕` — WHEN 质疑命中 L0、降档或用户书面豁免；THEN 附录记录档位、判据事实、路由与回退（如有），供执行侧与接续恢复审计。

**T9 · MODIFIED `阶段级模型路由（规划键·恒适用）`（正文 380 字符）**

- 取主规格 `openspec/specs/spec-plan/spec.md:370` 正文，执行一次精确替换：
  - 旧（字面）：（`lineA`、`lineB`、`panel`、`design` 依次对应 A 线、B 线、复算线、设计线）
  - 新（字面）：（`lineA`、`lineB`、`panel`、`design`、`challenge` 依次对应 A 线、B 线、复算线、设计线、质疑线）
- 结果正文 380 字符（≤500）。原 4 场景（`映射指定规划阶段模型` / `映射为空` / `显式覆盖不丢弃` / `规划键无编排例外`）逐字保留；追加：
  - `质疑线按 challenge 键派发` — WHEN 进入阶段 1.72 且档位为 L2/L1；THEN 质疑子代理按映射文件 `challenge` 键派发；未被 `--model challenge` 覆盖时使用该键主路由与 fallback。

**T10 · MODIFIED `固定工作流入口`（正文 482 字符）**

- 取主规格 `openspec/specs/spec-workflow/spec.md:11` 正文，逐字复制后**仅在末尾追加**：`规划半程 SHALL 于 1.7 后、1.75 前含阶段 1.72 方案质疑线,翻案级结论上浮用户裁决。`
- 结果正文 482 字符（430 + 52，≤500）。原 4 场景（`以需求描述新建流程` / `未预置执行模式` / `规划参数转发` / `阶段 1.75 条件触发`）逐字保留；追加：
  - `阶段 1.72 方案质疑` — WHEN 规划半程进入阶段 1.7 回执核对之后；THEN spec-plan 按档位派发阶段 1.72 方案质疑线，翻案级结论上浮用户裁决，结论附录随 code-design.md 落档。

**T10 · MODIFIED `阶段级模型路由`（正文 340 字符）**

- 取主规格 `openspec/specs/spec-workflow/spec.md:78` 正文，执行一次精确替换：
  - 旧（字面）：规划键(`lineA`、`lineB`、`panel`、`design`)
  - 新（字面）：规划键(`lineA`、`lineB`、`panel`、`design`、`challenge`)
- 结果正文 340 字符（≤500）。原 3 场景（`映射指定阶段模型` / `规划键覆盖被转发` / `映射为空`）逐字保留；追加：
  - `challenge 键由 spec-plan 消费` — WHEN 映射文件为 `challenge` 指定路由；THEN spec-plan 在阶段 1.72 派发质疑子代理时应用该路由，且该路由必须已在允许列表中。

> 5.1 的 `assert-delta.py` 按本节逐字断言；正文长度以 Python `len()`（Unicode 码点）计，与 openspec 2.1.1 的 JS 字符长度在纯 BMP 中文下一致（沿 add-ui-demo-gate 归档 R6 实测）。

---

## ② 证据锚

| 模块 | file:line | 代码事实 |
| --- | --- | --- |
| spec-plan 流水线 | `agent/skills/spec-plan/SKILL.md:15` | 当前流水线为 `阶段1 规划编排 → 阶段1.5 收敛 → 阶段1.7 代码设计 → 阶段1.75 界面演示（条件） → 阶段2 落档`，1.7 与 1.75 之间无环节 |
| spec-plan 参数键 | `agent/skills/spec-plan/SKILL.md:32` | `--model` 当前只列 `lineA/lineB/panel/design`，未含 `challenge` |
| spec-plan 消费时机 | `agent/skills/spec-plan/SKILL.md:41` | `阶段 1.7 / 1.75 / 落档` 只读 `planning.md`，无 1.72 的读取行 |
| spec-plan §六 | `agent/skills/spec-plan/SKILL.md:94–100` | §六 标题只含 1.7 与 1.75；`:98` 的 1.75 子节紧随 1.7 段，1.72 插入点在此之间 |
| spec-plan §八 | `agent/skills/spec-plan/SKILL.md:110` | 规划键 `lineA/lineB/panel/design`，映射到 A/B、1.5、1.7；写「规划三线恒为 fresh」 |
| 1.7 设计线契约 | `agent/skills/spec-plan/SKILL.md:96` | 1.7 已定义「六字段 + 二行为约束 + 三档分降 + 栈识别 + writer skill」，1.72 复用其档位与派发纪律 |
| 1.75 消费时机 | `agent/skills/spec-plan/refs/planning.md:55` | 1.75 当前写「阶段 1.7 回执核对通过之后、阶段 2 落档之前」；1.72 必须插在此断言之前 |
| 落档分歧点 | `agent/skills/spec-plan/refs/planning.md:75` | 当前只写「阶段 1.7 设计线上浮的待决项并入此处」，是 1.72 翻案级的上浮落点 |
| 落档输入 | `agent/skills/spec-plan/refs/planning.md:64,66` | `code-design.md` 为第 5 材料并整份复制入变更目录；1.72 附录随它入库，**零新增材料/断言** |
| 路由 schema | `agent/skills/spec-plan/refs/routing.md:5` | `models.<键> = { provider, model, fallback? }`，规划键当前列 `lineA/lineB/panel/design` |
| 路由键表 | `agent/skills/spec-plan/refs/routing.md:11–14` | `lineA/lineB`、`panel`、`design`、`vision` 四行；无 `challenge` |
| 规划键适用性 | `agent/skills/spec-plan/refs/routing.md:16` | 「规划键恒适用——规划线、复算线、设计线即具名 fresh 子代理」；无质疑线 |
| 派发路由行 | `agent/skills/spec-plan/refs/routing.md:20` | `路由键=<lineA\|lineB\|panel\|design>`；`challenge` 需加入枚举 |
| 三档回退 | `agent/skills/spec-plan/refs/routing.md:49` | fallback 重派一次 → 继承会话模型一次 → 报告暂停；1.72 复用、不新增规则 |
| spec-workflow 总览 | `agent/skills/spec-workflow/SKILL.md:15` | 流水线 `阶段1.7 代码设计 → 阶段1.75 界面演示（条件）`，需插 1.72 |
| spec-workflow 状态载体 | `agent/skills/spec-workflow/SKILL.md:19` | `code-design.md` / `diff-matrix.md`（串行 `decisions.md`）随落档提交；1.72 附录在 code-design.md 内，无新状态载体 |
| spec-plan 命令薄壳 | `dsh/commands/spec-plan.md:2` | description 当前为「独立双线规划→差异收敛→代码设计→落档提交，到落档即止」，无「方案质疑」 |
| dsh README 键表/阶段 | `dsh/README.md:132,135,184` | `:132` 阶段序列「1→1.5→1.7→2」；`:135` 键表「lineA/lineB/panel/design/vision」；`:184` 阶段描述从 1.7 直接到 2，无 1.72；当前全文 23809 cp |
| spec-apply 路由 refs | `agent/skills/spec-apply/refs/routing.md:15` | 「规划键归属：lineA/lineB/panel/design 由 spec-plan 消费」，无 challenge；当前全文 4836 cp（8192 硬限） |
| yaml 规划键 | `dsh/spec-workflow.yaml:2,7,14,27–30` | 头注释「规划键 lineA/lineB/panel/design」「四条规划键」；`design` 块在 `:27–30`，之后是 `apply` |
| 白名单 | `dsh/profiles/web/cordis.patch.yml:277–286` | `zcode-plan/glm-5.4` 与 `deepseek-official/deepseek-flash` 已在 `allowedModels`（零 profile 改动） |
| 路由自检脚本 | `tools/spec-check/bin/route-check.mjs:116` | 按 `mapping.models.keys()` 逐键输出，自动覆盖新键；无需改脚本 |
| 映射解析器 | `tools/spec-check/lib/mapping.mjs:227,264,268` | `parseMapping` 接受任意 `models.<键>`，无键白名单 |
| 测试硬编码键集 | `tools/spec-check/test/mapping.test.mjs:27,29`；`tools/spec-check/test/cli.route-check.test.mjs:21` | 两个文件、三处断言：测试名「7 个键」+ 排序数组；`/mapping=7/`。加 `challenge` 后必红（`mapping=8`） |
| 主规格 · 1.7 | `openspec/specs/spec-plan/spec.md:73–100` | 「阶段 1.7 代码设计线」Requirement；1.72 是其后的新 Requirement，不改 1.7 正文 |
| 主规格 · 路由 | `openspec/specs/spec-plan/spec.md:368–390` | 「阶段级模型路由（规划键·恒适用）」正文 364 字符；MODIFIED 时逐字复制 + 键列插 `challenge` |
| 主规格 · 派发 | `openspec/specs/spec-plan/spec.md:421–438` | 「规划派发的路由显式化与压缩恢复」正文 315 字符；**本设计不改**（见 D7） |
| 主规格 · 入口 | `openspec/specs/spec-workflow/spec.md:9–31` | 「固定工作流入口」正文 430 字符；MODIFIED = 逐字复制 + 尾句（+52） |
| 主规格 · 路由 | `openspec/specs/spec-workflow/spec.md:76–93` | 「阶段级模型路由」正文 328 字符；MODIFIED = 逐字复制 + 键消费分工插 `challenge` |
| 新建 ref 文件 | `agent/skills/spec-plan/refs/challenge.md` | **新建**；模板来源=SKILL.md:110 的键表 + yaml:23–30 的键结构 + 本设计 3.2 |
| 新建 delta ×2 | `openspec/changes/add-spec-challenge-step/specs/{spec-plan,spec-workflow}/spec.md` | **新建（落档生成）**；Requirement 标题/正文锚定上述主规格行号 |
| 落档工件（T11） | `openspec/changes/add-spec-challenge-step/{proposal,design,tasks}.md` | **新建（落档生成）**；proposal Why 锚本设计 D6，design 决策记录锚 `planning.md:66`，tasks 分组契约锚 `planning.md:67–74`；执行期只维护 tasks 勾选态 |

---

## ③ 接口与数据形状

本变更是 markdown 技能 + YAML 配置，**无函数签名/类型/应用代码 API**；新增的机器可读形状只有 yaml 的 `challenge` 键，其余是文本契约。

### 3.1 `challenge` 键（`dsh/spec-workflow.yaml`）

插入位置：`design` 块（`:27–30`）之后、`apply`（`:31`）之前。

```yaml
  # 高：质疑线（质量锚点，独立视角；与规划三线同档，不降档）
  challenge:
    provider: zcode-plan
    model: glm-5.4
    fallback: { provider: deepseek-official, model: deepseek-flash } # 异家兜底
```

头注释同步（逐字）：

- `:2`：`#   规划键 lineA/lineB/panel/design → spec-plan 消费` → `#   规划键 lineA/lineB/panel/design/challenge → spec-plan 消费`
- `:7`：`#     规划三线走套餐最新旗舰，设计线走其异家等价；四条规划键均配异家兜底` → `#     规划三线与质疑线走套餐最新旗舰，设计线走其异家等价；五条规划键均配异家兜底`
- `:14`：`# 高：规划三线走套餐最新旗舰（质量锚点；原生支持读图，无需改道 vision）；设计线走其异家等价` → `# 高：规划三线与质疑线走套餐最新旗舰（质量锚点；原生支持读图，无需改道 vision）；设计线走其异家等价`

形状约束：

- `models.challenge = { provider: string, model: string, fallback?: { provider, model } }`；`parseMapping` 已支持（`lib/mapping.mjs:227`），无新 schema。
- 值以 yaml 为唯一来源；`refs/challenge.md` 与模板**不得**出现 `glm-5.4` / `deepseek-flash` 等具体值（用 `<provider>/<model>` 占位），防双源漂移。
- 白名单：`zcode-plan/glm-5.4`、`deepseek-official/deepseek-flash` 均在 `allowedModels`（`cordis.patch.yml:277–286`），零 profile 改动。
- `--model challenge=<provider>/<model>` 覆盖主路由；`route-check` 的 `--model` 键校验会接受 `challenge`（键存在即可）。

### 3.2 质疑派发提示词模板（全文，唯一权威稿）

> 使用方式：主会话替换 `<...>` 占位；`refs/challenge.md` 的 `## 三、派发模板` **逐字照抄本节**。模板不写具体模型值，只写 `<provider>/<model>`。L0 不派发，不填本模板。**不传 `explore.md`/`line-*.md`**：质疑对象是收敛结论 + 代码设计，不是重新探索（避免重复上游与扩大攻击面）。provider 一致性由主会话派发参数回看核对（子代理系统提示仅含模型名——GREEN dry-run 实证，R6）。

````text
路由键=challenge 路由值=<provider>/<model> 映射文件=/home/xuqinqin/develop/dotfiles/dsh/spec-workflow.yaml（开工自证：读你系统提示中的 "powered by <模型> model" 行，按模型名（路由值 `/` 后段）比对；不一致则停手，以 send_message(agent="lead") 上行「[上行][<change>][质疑][异] 路由漂移 expected=<路由值> actual=<实际> / 阻塞：是」，并在最终回执首行写 ROUTE-MISMATCH；一致则在回执首行写 ROUTE-ACK model=<实际模型>，不得抄路由行的期望值）。

你的角色：**方案质疑线（阶段 1.72）**——最强反对者。你攻击的是已经收敛的决策与已定型的代码设计；不要复述它们，也不要替它们辩护。

项目根（绝对路径）：<project root>
变更名：<change>
档位：<L2|L1>（L1 时攻击点可单行，覆盖核对、重评估与摘要不可省；L0 不派发，见规程）
需求原文（逐字）：
<用户需求，逐字>
输入材料（逐字读全）：
- <收敛材料绝对路径（串行编排 = /tmp/spec-flow/<change>/decisions.md；并行编排 = /tmp/spec-flow/<change>/diff-matrix.md）>
- /tmp/spec-flow/<change>/code-design.md
方案受 writer skill `<writer skill 名>` 规范约束（栈识别结论见 code-design.md 决策记录）；不把符合该规范的设计判为缺陷，拿不准时降为记录级。
你的产物路径：/tmp/spec-flow/<change>/challenge.md（只写这一份，不写其他文件）

核心指令（逐字执行，不得省略步骤）：
先假设你当前认为最合理的方案是错误的。站在最强反对者的角度，寻找能够推翻它的证据、反例和边界情况。然后重新评估方案，看看有没有更好的解法。

工作顺序：
1. 攻击面覆盖：对 code-design.md ① 触达面的每一项、③ 的接口/数据形状、④ 的关键决策逐项尝试攻击；无法攻击的项也要在「覆盖核对」写一句「攻击后未找到可推翻证据」及理由。
2. 构造攻击：每个攻击点给出论点 + 证据（file:line 或可复现命令）+ 严重度 + 结论；证据必须落在仓库真实文件上，不得用主观偏好代替。
3. 分级：翻案级 = 方案整体走错或存在明显更优解（须回 1.5/1.7 才能修）；修正级 = 局部设计需改但不推翻方向；记录级 = 风险成立但本次不修，仅留痕。
4. 重评估：攻击完成后回到整体——原方案为什么幸存，或更优解是什么、代价对比如何；必须逐个回应翻案级攻击点。
5. 结论：方案幸存 / 部分修正 / 翻案，三选一。

产物契约（challenge.md，字段名照抄）：
## 摘要
- 路由：challenge=<provider>/<model>（自证 ROUTE-ACK；回退时写实际路由与原因）
- 覆盖：触达面 N 项，攻击覆盖 M 项
- 攻击点：N 条（翻案级 a / 修正级 b / 记录级 c）
- 结论：方案幸存 / 部分修正 / 翻案
## 覆盖核对
| code-design.md ① 条目 | 攻击结论 | 说明 |
| --- | --- | --- |
（逐行：触达面条目编号或路径 / 攻击过-未找到可推翻证据 / 一句理由）
## 攻击点
### A<n> <一句话论点>
- 论点：<主张原方案哪一点错误或不足>
- 证据：<file:line 或可复现命令；至少 1 条>
- 严重度：翻案级 / 修正级 / 记录级
- 结论：成立 / 驳倒 / 存疑
## 重评估
<攻击后的整体判断：更优解、代价对比、原方案幸存或应翻案的理由；逐条回应翻案级>
## 处置建议
<修正级：最小改动面（文件/决策/任务组）；翻案级：建议上浮的选项 a/b/c 与推荐；记录级：留给落档的风险条目>

行为约束（恒成立）：
- 只读攻击：只写 challenge.md；不得修改 code-design.md、decisions.md、任何项目文件或 openspec 工件；不得为验证攻击点改代码或派生子代理。取证可只读检索仓库与 openspec/specs。
- 证据门槛：翻案级与修正级必须附 file:line 或可复现命令；无证据的直觉降为记录级或不写。
- 翻案权在用户：翻案级只写进报告并上浮主会话（由主会话并入落档分歧点提问）；不得自行改方案、不得重开 1.5 收敛。
- 先攻击后重评估：不得先下结论再补攻击点；不得用「整体合理」跳过攻击面覆盖。
- 不重复上游：不复述 code-design.md 的结论；不读取、不引用、不等待其他子代理。
- 收尾只写回执，不写实现计划。

上行段（仅决/异两类，单发不候复）：
- 需用户裁决的翻案级结论，或无法继续的异常：send_message(agent="lead") 直报根会话，格式 `[上行][<change>][质疑][决|异] 问题=<…> / 选项=<a|b> / 推荐=<a>`；发送失败降级为最终回执的「待决问题」段，不阻塞、不轮询。
- 路由漂移按首行处理；不得为等答复阻塞、空转、轮询。

回执要求（最终回答，≤8 行）：
首行 ROUTE-ACK model=<实际模型>（或 ROUTE-MISMATCH）；随后给：产物路径、攻击点数（翻案/修正/记录）、结论、需上浮项。不复述报告全文。
````

### 3.3 `challenge.md` 产物 schema（字段/枚举）

| 节 | 字段 | 类型/枚举 | 约束 |
| --- | --- | --- | --- |
| `## 摘要` | 路由 | `challenge=<provider>/<model>` | 必须与自证一致；回退时写实际路由与原因 |
| | 覆盖 | `触达面 N 项，攻击覆盖 M 项` | M ≤ N；N 取自 code-design.md ① 的条目数 |
| | 攻击点 | `N 条（翻案级 a / 修正级 b / 记录级 c）` | a+b+c=N，且与 `## 攻击点` 实际条目一致 |
| | 结论 | `方案幸存` / `部分修正` / `翻案` | 三选一；与 `## 重评估` 一致 |
| `## 覆盖核对` | 行 | `\| 条目 \| 攻击结论 \| 说明 \|` | 覆盖 code-design.md ① 每一项；不得空表 |
| `## 攻击点` | 论点 | string | 一句话，指向具体设计点 |
| | 证据 | `file:line` 或可复现命令 | 翻案级/修正级 ≥1 条；记录级也应给证据 |
| | 严重度 | `翻案级` / `修正级` / `记录级` | 无证据不得翻案级/修正级 |
| | 结论 | `成立` / `驳倒` / `存疑` | 攻击者对本点的最终判定 |
| `## 重评估` | 段 | string | 逐个回应翻案级；含更优解与代价对比 |
| `## 处置建议` | 段 | string | 修正级最小改动面；翻案级上浮选项；记录级风险条目 |

> 完整性不依赖自然语言自由发挥：主会话按 3.3 的枚举逐项核对（④ 回执核对清单）。

### 3.4 `code-design.md` 质疑结论附录（标题与字段）

在 `/tmp/spec-flow/<change>/code-design.md` 的 1.75 附录之前追加（无 1.75 附录时追加于文件末尾）；标题逐字：

```markdown
## 附：阶段 1.72 方案质疑（结论与处置）
```

字段（逐行，缺项即回执核对不过）：

```markdown
- 产物：/tmp/spec-flow/<change>/challenge.md（易失；本附录为入库权威）
- 路由：challenge=<provider>/<model>；自证：ROUTE-ACK model=<实际>；回退：<无 / fallback=<...> / 继承会话模型>
- 档位：L2 / L1 / L0（判据：<触达面 N 文件 / 新接口 有|无 / 分支 有|无>）
- 覆盖：触达面 N 项，攻击覆盖 M 项
- 攻击点：合计 N（翻案级 a / 修正级 b / 记录级 c）
- 关键证据：<翻案级/修正级各条的 A<n>=file:line；记录级可略>
- 结论：方案幸存 / 部分修正 / 翻案
- 处置：修正级 <已并入 design.md/tasks.md 的条目>；翻案级 <上浮选项与用户裁决摘要>；记录级 <遗留风险条目>
- 未触发/降档依据：<L0 判据 / 用户书面豁免原文摘要 / 同 1.7 档位说明>
```

落档接线：该附录随 `code-design.md` 整份复制入变更目录（`planning.md:66` 的既有复制契约），**不新增第三材料**；落档 `design.md` 的决策记录须含本附录结论（幸存/修正/翻案 + 计数 + 关键证据 + 处置），执行侧从工件审计。

### 3.5 路由、回退与档位的数据形状

**路由与回退**（复用 `refs/routing.md:49`，不新增规则）：

1. 主路由：`challenge` 键（yaml）；`--model challenge=<provider>/<model>` 覆盖。
2. 失败顺序：有 `fallback` → 备用重派一次 → 无或备用也失败 → 继承会话模型一次 → 仍失败报告并暂停。
3. 子代理自证：`ROUTE-ACK model=<实际>` / `ROUTE-MISMATCH` 停手上行；主会话收到 mismatch 先修正映射/覆盖再重派一次，仍失配报告暂停。

**档位**（判据完全复用 1.7，不新增标准）：

| 档位 | 判据（同 1.7） | 派发 | 产物下限 | 留痕 |
| --- | --- | --- | --- | --- |
| L2 | 默认 | fresh 具名 `challenge` 子代理 | 3.3 全字段；覆盖核对逐项；重评估必做；攻击点可为 0（须逐项说明未找到可推翻证据） | 3.4 全字段 |
| L1 | 触达面 ≤2 文件且无新接口 | 同上，提示 `档位=L1` | 覆盖核对 + 摘要 + 重评估不可省；攻击点可单行；如有翻案/修正级，各 ≥1 条证据 | 3.4 全字段 |
| L0 | 单文件 + 无接口变更 + 无逻辑分支变化 | **不派发** | 主会话 inline 一行断言 | `1.72 L0 豁免：<判据事实>；未获独立视角` |
| 未触发 | 用户书面豁免（非 L0） | 不派发 | 无 | `1.72 未触发：用户书面豁免 <原文摘要>` |

- 档位默认与 1.7 相同（同一判据）；**只允许上调一档**（风险更高时），下调必须用户书面豁免并留痕。
- 1.7 为 L0 时，1.72 必为 L0（同一触达面），追加一行断言即可。
- 翻案后重做 1.7 的修订版**不自动复跑 1.72**（防循环）；附录记「翻案后未复跑」，用户可在落档分歧点显式要求复跑。

### 3.6 无应用代码接口

- 无函数/类型/模块 API 变更；`tools/spec-check` 的 `bin/`、`lib/` 零改动（T8 只是两个测试文件的期望行）。
- 唯一的机器可读契约是 yaml 的 `challenge` 键；其余全部是技能文本与 delta 文本，验证以码点、grep、YAML 解析、`node --test`、`openspec validate` 为准。

---

## ④ 决策记录

### D1 位置：阶段 1.72（1.7 后、1.75 前）

**决定**：插在 1.7 回执核对通过之后、1.75 之前，编号 1.72。

**被否方案与理由**：

- **1.6（1.5 后、1.7 前）**：只有方向级/收敛结论，没有 code-design.md 的 file:line 证据锚；攻击点只能停在偏好层面，修正反而要重开 1.5/1.7；且与 B 线反例/探索审视功能重叠（并行时尤其明显）。
- **落档后（交接段）**：改已提交工件 = 重开规划 + 二次提交；交接段职责是模式/引擎/执行环境，混入质疑语义会污染编排。
- **并入 1.7 设计提示**：作者自查自纠，恰是 1.7 恒派 fresh 要避免的；1.7 的产出承诺是蓝图，不是证伪。
- **1.75 之后**：翻案会废掉已确认的演示；1.75 是 UI 形态 gate，不覆盖方案级错误。

**反例**：本变更自身——若在 1.6 质疑「新增 challenge 键 vs 复用 panel」，质疑者只有 explore.md 的候选表，无法对 `dsh/spec-workflow.yaml:23–30`、`refs/routing.md:11–14` 的具体键值做证据攻击；在 1.72 才能拿到 code-design.md 的接口/文件行，攻击点才可核。

### D2 执行者与路由：fresh 具名子代理 + 新增 `challenge` 键

**决定**：fresh 具名子代理（`subagent(name="challenge")`），新增 `challenge` 键，值 `zcode-plan/glm-5.4` + `deepseek-official/deepseek-flash` fallback；零 profile 改动。

**被否方案与理由**：

- **复用 `panel` 键**（用户未选）：panel 语义是「1.5 分歧复算」，与「1.72 方案质疑」不同族；`--model panel=...` 会同时改复算与质疑，无法独立调档；将来给 panel 降成本会静默削弱质量锚点。
- **主会话 inline 自查**：独立性弱（作者/同会话），只保留为 L0 降档形态。
- **新增 provider/profile 路由**：两条路由都已在 `allowedModels`，新增 profile 是多余触达，违反「零 profile 改动」。

**收益/代价**：收益=语义清晰、可独立调档、可独立回退/自证；代价=yaml + routing.md + SKILL §八 + 两份 spec 路由 Requirement + T8 两个测试文件共 3 行 + dsh/README.md 与 spec-apply/refs/routing.md 两处键表（T12/T13，用户 DQ2=c 授权）。

**反例**：若复用 panel，未来把 panel 调成低成本档时，质疑线会一起降档；一次调档同时改变 1.5 复算与 1.72 质量锚点，无法分别审计。

### D3 留痕：`challenge.md` 落 /tmp + 附录入 `code-design.md`

**决定**：质疑报告写 `/tmp/spec-flow/<change>/challenge.md`（易失，不入库）；主会话把结论/计数/处置追加为 `code-design.md` 的 `## 附：阶段 1.72 方案质疑（结论与处置）`；随第 5 材料入库，零新断言。

**被否方案与理由**：

- **challenge.md 作第三入库材料**：要改 `planning.md:66` 复制清单、`:76` 机械断言、`落档工件与执行批次契约` Requirement（再 MODIFIED），触达面变大；收益只是保留完整报告，而执行侧真正需要的是结论与证据锚。
- **不留痕**：执行侧与接续恢复无法审计「什么被攻击、什么幸存」，形式化风险最高。
- **只留全文不写附录**：/tmp 易失，落档后审计断链。

**反例**：第三材料方案会让本变更多一个 spec MODIFIED 与两处断言；而 appendix 已保留每条翻案/修正的 file:line 证据锚，执行侧可复核，不需要全文。

**代价（接受）**：/tmp 清理后原始报告丢失；附录保留结论与证据锚，不保留攻击者全文论证。

### D4 翻案处置：上浮用户即时代问、裁决后才进 1.75，不自动重开

**决定**：翻案级只写报告 + 上浮主会话；主会话把「问题/选项/推荐/影响面」**即时代问用户**（翻案级上浮即暂停推进，用户裁决后才进 1.75；GREEN dry-run DQ 实测修正 2026-12-02——原「并入落档分歧点」延后语义与 Q1「翻案不废演示」冲突）。用户三选一：a) 回 1.5 重收敛；b) 回 1.7 改设计；c) 带已知缺陷落档（降为记录级）。不自动回炉、不自行改方案。

**被否方案与理由**：

- **自动回 1.5 重收敛**：一次误判会推翻已收敛的五项决议，churn 失控；翻案权属于用户。
- **质疑子代理自行改方案**：越权且与「只读攻击」冲突；作者/攻击者角色混淆。
- **忽略翻案级**：等于把方案级错误留到执行期，违背本环节的增量价值。
- **并入落档分歧点延后问**（GREEN dry-run 实测否决）：翻案废已确认演示（1.75 已跑），Q1「先于演示、翻案不废演示」依据落空；返工成本最高。

**反例**：若质疑者把「1.72 位置」误判为「应回 1.6」，自动回炉会重开 decisions.md 的 Q1（用户已定 1.72），并可能连带推翻 Q2–Q5；上浮用户则可在一次提问中裁决，成本可控。

### D5 降档：沿 1.7 三档同构

**决定**：判据、档位、L0/L1/L2 语义完全复用 1.7；默认同 1.7 档位，只允许上调，下调需用户书面豁免；L0 不派发、inline 一行断言；L1 保留覆盖核对/重评估/摘要，攻击点可单行。

**被否方案与理由**：

- **恒 L2 全深度**：trivial 变更多一轮子代理，成本/延迟不划算。
- **恒不降档**：与 1.7 的既有成本控制冲突，用户会绕过流程。
- **新造一套判据**：双源漂移，维护成本高；1.7 判据已足够。

**反例**：单文件、无接口、无分支的文案修正若跑 L2，质疑者只能对一行断言做「覆盖核对」，纯属形式化；L0 一行断言即可。反之，多文件接口变更若被下调到 L1，会漏掉整体方案攻击，所以只允许上调。

### D6 增量价值评估：**值得加（条件成立）**

**结论**：值得加，但价值是**有条件的**——必须保留「独立 fresh 视角 + 证据门槛 + 严重度分级 + 覆盖核对 + 翻案只上浮」五项；若弱化任一项，本环节退化为多一轮盖章，增量价值为负。

**被否方案与理由**：

- **不做**：既有机制已覆盖「未决/合并/局部反例/实现一致性」的大部分场景；但方案级整体错误只能等执行期暴露，返工成本最高，本环节的增量正是把修正点前移。
- **只在 L2 做、L1/L0 全跳过**：成本控制过度；L1 仍可能含多文件接口风险，故保留 L1 精简形态。
- **并入 1.7 设计提示**：作者自查，独立性弱（见 D1），等于没有独立视角。

对照 `explore.md` §三 既有机制（只列与「已定整体方案」相关的差异）：

| 既有机制 | 覆盖什么 | 为何不覆盖「已收敛的整体方案」 |
| --- | --- | --- |
| B 线（反例与风险） | 收敛**前**的探索方向 | 串行无此线；产出进草案参与收敛，不攻击已收敛方案 |
| 1.5 分歧复算（panel） | 两线**分歧点** | 无分歧不触发；范围=单点，不做系统级审查 |
| 1.5 探索审视 | 补双边盲区 | 明文「不推翻已收敛共识」；仅并行编排 |
| grill-me 提问 | **未决**项 | 只问未决，不问已定；不攻击已定方案 |
| 1.7 设计契约 | 局部决策的反例 | 构造性、局部；作者自查；不覆盖整体位置/取舍 |
| 1.75 演示确认 | UI 形态 | 仅 UI 触达面 |
| 执行核对 / 硬停 | 实现 vs 计划一致性 | 事后、被动；不质疑计划本身 |

**增量**：在方案定型（1.7 完成）后、固化（落档提交）前这个**修正成本最低点**，用独立视角主动暴露方案级错误（走错路 / 漏更优解 / 边界使方案失效）。这是既有机制的空集：没有一环以「推翻已定整体方案」为显式目标。

**代价**：每个 L2/L1 变更多一轮子代理（延迟与 token）；翻案可能 churn；形式化风险。
**控制**：三档分降（L0 豁免、L1 精简）+ 证据门槛 + 严重度分级 + 覆盖核对 + 翻案上浮用户 + 不自动重开。

**不值得加的情形**（明确边界）：L0 trivial；纯 UI 形态（1.75 已覆盖）；执行期计划失效（已有硬停）；团队明确选择「本轮不做独立攻击」时按用户书面豁免留痕，不静默跳过。

**反例**：一个方案在 1.7 的每个决策都附了「被否方案 + 反例」，局部全部成立，但整体把质疑插在 1.6——每个局部决策（模板、路由、留痕）都合理，整体位置却错；1.7 的局部反例无法发现「位置」这一整体选择，只有系统级攻击能发现。这正是本环节的不可替代性。

### D7 spec delta 范围：不增补第三条 MODIFIED

**决定**：spec-plan delta 只含 ADDED「阶段 1.72 方案质疑线」+ MODIFIED「阶段级模型路由（规划键·恒适用）」；spec-workflow delta 含 MODIFIED「固定工作流入口」+ MODIFIED「阶段级模型路由」。**不**再 MODIFIED「规划派发的路由显式化与压缩恢复」。

**用户裁决（DQ3）**：a. 不增补第三条 MODIFIED——维持本决定（裁决原文「a. 不增补第三条 MODIFIED」）。

**被否方案与理由**：

- **增补第三条 MODIFIED**（`openspec/specs/spec-plan/spec.md:421`）：规格穷举更一致，但多一块 315 字符正文 + 3 场景的逐字复制，delta 体积与抄错风险上升；且该 Requirement 已写「派发**任何** fresh 子代理」，语义上覆盖 challenge，键表权威在「阶段级模型路由」条。
- **只改 ADDED、不改任何路由 Requirement**：与 challenge 键的实际消费不符，规格落后于实现。

**反例**：若未来执行者只读 421 而不读 368，可能漏配 challenge 路由键；但 3.2 模板首行强制包含路由行与自证，派发仍显式，风险仅限文档一致性。若 lead 要求穷举，可把 421 的键列与「设计线」后补「质疑线」作为一次独立小修（非本变更阻塞项）。

### D8 提示词形态：recipe + 行为约束；writer 约束一行、不加载全文

**决定**：产物用「摘要/覆盖核对/攻击点/重评估/处置建议」的 recipe（字段顺序固定），不用「不要走过场」这类禁令；行为约束单列（只读、证据、翻案权、先攻击后重评估、不重复上游）；writer skill 只给一行约束（方案受其规范约束，不把合规设计判为缺陷），**不强制加载全文**。

**被否方案与理由**：

- **纯禁令式提示**（「不要泛泛而谈」「不要走过场」）：writing-skills 的 shaping 结论——禁令对输出形状无效甚至反效果；recipe 让输出可机械核对。
- **强制加载 writer skill 全文**：增加 token 与上下文负担，且可能让质疑者站到「作者规范」一侧，弱化反对者立场；一行约束足以防误判。
- **完全不给 writer 约束**：质疑者可能把符合 `writing-skills` 的拆分/结构判为缺陷，产生假阳性。

**反例**：只写「请质疑方案，不要走过场」时，子代理常输出「整体合理，建议补充边界」这类无证据评论；3.2 的产物契约强制每条攻击带 file:line 与严重度，才能把「走过场」变成可审计的覆盖核对。

### D9 附录作者与落档接线：主会话写、落档并入

**决定**：质疑子代理只写 `challenge.md`；主会话按 3.4 写 code-design.md 附录；1.72 在 1.75 之前；落档 `design.md` 决策记录承载 1.72 结论，`tasks.md`/spec delta 按修正级并入；**不新增第三材料、不改落档断言**。

**被否方案与理由**：

- **质疑子代理直接改 code-design.md**：违反「只写自己的产物」；与 1.75 的追加可能并发写同一文件。
- **1.75 之后再写附录**：顺序混乱，且 1.75 的判定可能受未处置的翻案影响。
- **第三材料**：见 D3。

**反例**：若质疑子代理与 1.75 的 inline 追加同时写 code-design.md，后写者可能覆盖前者；主会话串行追加（1.72 附录 → 1.75 附录）不会。

### D10 用户裁决 DQ2=c：授权触碰在途同文件（T12/T13）

**决定**：接受用户裁决「本变更一并改（接受冲突）」——本次落档与执行同步 `dsh/README.md`（T12）与 `agent/skills/spec-apply/refs/routing.md`（T13），尽管两文件含 `harden-spec-dispatch-routing` 的未提交 diff；其余 16 处脏改动仍不触碰。提交方式不在本设计内决定：组收尾审核呈证时向用户指出混合 diff，由用户裁决整文件提交（在途先行提交）或选择性暂存；**不得静默吞并**。

**被否方案与理由**：

- **维持不触碰（原推荐 a）**：文档会短暂缺 `challenge`/1.72，执行侧 refs 的规划键归属不一致；用户已明示接受冲突，故不采用。
- **只选择性暂存、不呈证**：暂存与在途改动同文件，静默操作会隐藏冲突；必须呈证由用户裁决。
- **先替在途变更提交**：越权，且会改变在途变更的提交边界。

**反例**：若执行期整文件 `git add dsh/README.md` 并直接提交，会把在途变更的未提交改动一并入库；因此必须在组收尾呈证，由用户选择整文件提交（在途先行）或选择性暂存。

---

## ⑤ 逐任务组实现要点

> T9/T10 的 delta 在**落档阶段生成**（本设计 1.4 是验收基准），因此 tasks 中没有「写 delta」任务；组 5 是对它们的形状与 `--strict` 验收。组间严格串行，组内写白名单互斥；单组最多 6 个任务（≤8）。

### 5.0 writing-skills 硬约束落点

| writing-skills 规范 | 本设计落点 |
| --- | --- |
| 重参考（100+ 行）外置文件，SKILL.md 只留原则/指针 | 模板全文 + 核对/档位/处置全部进 T2 新 refs；T1 只加流水线、消费表、§六骨架 |
| 输出形状用 recipe/contract，不用禁令清单 | 3.2 固定「摘要/覆盖核对/攻击点/重评估/处置建议」顺序与必填字段；行为约束只用于纪律项（只读/证据/翻案权） |
| description 只写触发条件，不写流程 | 不改 spec-plan/其他 skill 的 description；T7 只是命令薄壳（非 skill description） |
| Iron Law：先有失败测试，再写技能 | 组 1 RED 基线（裸审阅，记录子代理自然行为）；组 6 GREEN dry-run（用最终模板派发，按 3.3 字段核对） |
| 微测/多轮验证 | RED 1 次 + GREEN 1 次；GREEN 字段不全按同模板重跑 1 次并记录差异；不把单次通过冒充统计显著（与 add-ui-demo-gate 的软接线同口径） |
| 拆分粒度与单次加载 | 入口 ≤8140、challenge.md ≤6000、各 refs 独立 8192 预算；任务按「模板 → 入口 → 配置 → 校验」分组 |

### 5.1 组 1：RED 基线与模板草案（只读仓 + /tmp）

- [ ] 1.1 **RED 基线**（只读，无触达）：把 3.2 之前的**裸审阅提示**（非本模板）落 `/tmp/spec-flow/add-spec-challenge-step/red-prompt.txt`，派 fresh 子代理审阅 `/tmp/spec-flow/add-spec-challenge-step/code-design.md`，要求「请审阅这份代码设计并指出问题，不用给修复方案」；原始回执逐字落 `/tmp/.../red-baseline.md`。验证：`test -s /tmp/.../red-baseline.md` 且 `grep -c '^> ' /tmp/.../red-baseline.md` ≥1；`git status --porcelain -- agent/skills/spec-plan agent/skills/spec-workflow dsh/spec-workflow.yaml dsh/commands tools/spec-check/test` 输出为空（基线未写仓）；同时 `git status --porcelain > /tmp/.../status-baseline.txt && test -s /tmp/.../status-baseline.txt`（保存 18 处脏改动的基线条目，供 6.4 比较）且 `git stash list > /tmp/.../stash-baseline.txt`。若 RED 自发产出带证据的整体攻击，记录并上浮「模板增量价值需重评」，不硬写通过。
- [ ] 1.2 **模板草案**（只读素材）：从 3.2/3.3/3.4 抽取到 `/tmp/.../template-draft.md`，含路由行、角色、输入、产物契约、行为约束、上行段、附录字段。验证：`test -s`；`grep -c '最强反对者'` ≥1；`grep -c '翻案级'` ≥2；`grep -c 'ROUTE-ACK'` ≥1；`python3 -c "assert len(open('/tmp/.../template-draft.md',encoding='utf-8').read())<=3500"`。

> 组内无写冲突（两个任务只写不同 /tmp 文件）；1.1/1.2 互不依赖，可并行。
>
> **组 1 终形态（2026-12-02 执行实测定稿）**：1.1/1.2 全勾。RED 实测（red-baseline.md）：裸审阅自发完成证据锚抽查并实证 2 条验证句硬伤（甲 1/2，lead 复核属实）+ lead 复核发现第三处（1.1 触达面空断言被在途未跟踪文件 `tools/spec-check/test/cli.dispatch.test.mjs` 恒矛盾，零写仓以基线 diff 判）；无整体攻击 → 不触发「模板增量价值需重评」。用户三项裁决（组 1 收尾）：DQ-R1 验证句口径修正 + R1 留痕（tasks.md 附录）；DQ-R2 §3.2/§3.4 三处契约修订先行（丙 6/7/8 已落入本文件 §3.2 路由自证行、输入材料行、§3.4 附录落点行）；DQ-R3 GREEN 处置对称条款补齐（6.3）。记录级不修留痕：乙 4（RED 为对照组实验而非 TDD 失败测试，5.0 映射表述保留、语义按此理解）、乙 5（单次结构校验证据强度缺口，5.0 已承认不冒充统计显著）、丙 9（T10 尾句半角逗号，delta 已提交不改）、丁 10–13。1.2 产物 template-draft.md 3023 cp（五验证句 lead 复跑全绿）。

### 5.2 组 2：新建 `refs/challenge.md`

- [ ] 2.1 **T2**：写 `agent/skills/spec-plan/refs/challenge.md`，8 节结构按 ① T2；`## 三、派发模板` 照抄 3.2；回执核对按 3.3；档位/翻案/修正/留痕按 3.4/3.5；**不写具体模型值**。验证：`python3 -c "p='agent/skills/spec-plan/refs/challenge.md';s=open(p,encoding='utf-8').read();assert len(s)<=6000,(len(s));assert '最强反对者' in s;assert s.count('翻案级')>=3;assert 'ROUTE-ACK' in s;assert '路由键=challenge' in s;assert 'glm-5' not in s and 'deepseek' not in s;print(len(s))"`；`grep -c '^## [一二三四五六七八]、' agent/skills/spec-plan/refs/challenge.md` = 8。

> 组 2 依赖 1.2 的模板草案；单任务，无组内冲突。
>
> **组 2 终形态（2026-12-02 执行实测定稿）**：2.1 勾选。challenge.md 落地 5954 cp（内控 ≤6000），8 节齐；§3.2 逐字照抄经 lead 程序化 diff 证实（55 行一致，含 R2 修订行：路由自证全值比对 + 收敛材料整行占位）；§3.4 修订落点（1.75 附录之前/无则末尾）进入六节；全文零具体模型值（含变体扫描）。DQ-T2 用户裁决：六节引用式追认（九字段名清单 + §3.4 为准，不复抄——复抄 ~6450 cp 超内控）。R4 留痕：本环境裸 grep 对 CJK 括号表达式按字节解释（C locale），复跑八节/五节类断言须 `LC_ALL=C.UTF-8`（tasks.md 附录 R4）。写作栈 writing-skills 已由执行子代理加载并遵守（重参考外置/recipe/码点预算）。

### 5.3 组 3：入口骨架与指针

- [ ] 3.1 **T1**：改 `agent/skills/spec-plan/SKILL.md` 五处（1.1 的 E1–E5），**不改 §六标题**。验证：`python3 -c "assert len(open('agent/skills/spec-plan/SKILL.md',encoding='utf-8').read())<=8140"`；`grep -c '^## ' ...` = 10；`grep -c '^### ' ...` = 4；`grep -c '阶段1.72 方案质疑' ...` = 1；`grep -c 'challenge.md' ...` ≥2；`grep -c 'challenge' ...` ≥3。
- [ ] 3.2 **T3**：改 `agent/skills/spec-plan/refs/planning.md` 两处（1.1 的 E1/E2）。验证：`python3 -c "assert len(open('agent/skills/spec-plan/refs/planning.md',encoding='utf-8').read())<=7780"`；`grep -c '阶段 1.72 方案质疑回执核对通过之后' ...` = 1；`grep -c '1.72 质疑线' ...` = 1。

> 组内两个任务写不同文件（SKILL.md / planning.md），无写冲突；均依赖组 2 的 challenge.md 存在。
>
> **组 3 终形态（2026-12-02 执行实测定稿）**：3.1/3.2 全勾。SKILL.md 五处逐字落点照抄（E1–E5），实测 8130 cp（设计预估 8128、差 2——E4 实际字数略超逐字稿预估，内控 8140 内、硬限 8192 余 62）；planning.md 两处逐字接线，实测 7749 cp 精确命中设计预算（内控 7780 余 31）。验证句全绿（阶段1.72=1——E1 胶着式独占命中、E4 空格式标题不命中即丁 13 所述命名分裂效应，无验证冲突）；§六标题与「规划三线恒为具名 fresh 子代理」表述均未改（diff 证实）。1.72 骨架子节与消费时机表、键表、§八路由行的指针均指向 refs/challenge.md（组 2 产物 5954 cp）。

### 5.4 组 4：总览、配置、键表、薄壳

- [ ] 4.1 **T5**：改 `agent/skills/spec-workflow/SKILL.md:15` 流水线。验证：`python3 -c "assert len(open('agent/skills/spec-workflow/SKILL.md',encoding='utf-8').read())<=7300"`；`grep -c '阶段1.72 方案质疑' ...` = 1。
- [ ] 4.2 **T6 + T8**：改 `dsh/spec-workflow.yaml`（challenge 块 + 头注释）与两个测试文件（`mapping.test.mjs` 8 键、`cli.route-check.test.mjs` mapping=8）。验证：`python3 -c "import yaml;d=yaml.safe_load(open('dsh/spec-workflow.yaml',encoding='utf-8'));c=d['models']['challenge'];assert c['provider']=='zcode-plan' and c['model']=='glm-5.4' and c['fallback']=={'provider':'deepseek-official','model':'deepseek-flash'},c;print('ok')"`；`node --test tools/spec-check/test/mapping.test.mjs tools/spec-check/test/cli.route-check.test.mjs` 全绿；`node tools/spec-check/bin/route-check.mjs --print-providers | grep 'keys=.*challenge'` 命中；`node tools/spec-check/bin/route-check.mjs --no-authorized | grep -E '^key=challenge |^VERDICT ok-static'` 两行命中。
- [ ] 4.3 **T4**：改 `agent/skills/spec-plan/refs/routing.md` 四处（1.1）。验证：`python3 -c "assert len(open('agent/skills/spec-plan/refs/routing.md',encoding='utf-8').read())<=4200"`；`grep -c '| \`challenge\` |' ...` = 1；`grep -c 'challenge' ...` ≥3（R1：四处改点含拉丁 challenge 仅 3 行）；`grep 'glm-5\|deepseek' ... | grep -v 'providers/data' | wc -l` = 0（R1：排除 pi-ai provider 数据文件行）。
- [ ] 4.4 **T7**：改 `dsh/commands/spec-plan.md:2` description。验证：`grep -c '方案质疑' ...` = 1；`python3 -c "assert len(open('dsh/commands/spec-plan.md',encoding='utf-8').read())<=360"`。
- [ ] 4.5 **T12**：改 `dsh/README.md` 三处（1.1 的 `:132/:135/:184`）。验证：`python3 -c "s=open('dsh/README.md',encoding='utf-8').read();assert '1→1.5→1.7→1.72→2' in s;assert 'lineA/lineB/panel/design/challenge/vision' in s;assert '1.72 方案质疑' in s;print('ok')"`；**组收尾审核呈证**：贴 `git diff -- dsh/README.md` 混合 diff，向用户指出含在途变更改动，由用户裁决提交方式（不得静默吞并）。
- [ ] 4.6 **T13**：改 `agent/skills/spec-apply/refs/routing.md:15`（1.1）。验证：`python3 -c "assert len(open('agent/skills/spec-apply/refs/routing.md',encoding='utf-8').read())<=4900"`；`grep -c 'challenge' agent/skills/spec-apply/refs/routing.md` = 1；**组收尾审核呈证**：贴 `git diff -- agent/skills/spec-apply/refs/routing.md` 混合 diff，由用户裁决提交方式。

> 组内六个任务写不同文件（spec-workflow / yaml+两测试 / routing / command / dsh README / spec-apply refs），无写冲突。4.5（T12）与 4.6（T13）与 4.2/4.3 无文件冲突；`challenge` 键名与 1.72 阶段名已在本设计 1.1 定稿，两任务直接照抄，不依赖 4.2/4.3 的产出，可并行。两文件与在途变更同文件，按 1.1「T12/T13 同文件冲突处置」在组收尾呈证，由用户裁决提交方式。
>
> **组 4 终形态（2026-12-02 执行实测定稿）**：4.1–4.6 全勾（T4.3 首派实例中断判已丢、冷兜底 @r2 一次完成）。实测码点：spec-workflow/SKILL.md 7225（精确命中预算 7211→7225）、spec-plan routing.md 3883（预算 ≤4002）、commands/spec-plan.md 336（精确命中 331→336）、spec-apply routing.md 4848（预算 +10 实测 +12 属估算近似）、dsh/README.md 无约束（grep 三断言过）。yaml challenge 块逐字落位（:31–34）+ 头注释三处同步；两测试 8 键同步后 node --test 11/11 全绿；route-check `key=challenge` + `VERDICT ok-static` 命中；print-providers challenge 双行命中（zcode-plan 主 + deepseek-official fallback）。T12/T13 混合 diff：本变更换行恰三处/一处，在途 hunk 逐一未触碰（呈证材料见组收尾）。R5 留痕：T4.3 V2 转义歧义 + 宿主无 PyYAML 替代口径（tasks.md 附录）。

### 5.5 组 5：spec delta 形状与严格校验（只读）

- [ ] 5.1 **T9/T10 断言**：写 `/tmp/spec-flow/add-spec-challenge-step/assert-delta.py`，逐项断言：每 Requirement 正文（首个 `#### Scenario:` 前）`len ≤ 500`；MODIFIED 标题在主规格逐字存在；MODIFIED 的 scenario 名集合 ⊇ 主规格同名 Requirement；`固定工作流入口` 正文 == 主规格正文 + 尾句；两条路由正文 == 主规格正文（指定键列替换后）；ADDED 含 5 个指定场景名；每个 scenario 含 `WHEN` 与 `THEN`。验证：`python3 /tmp/.../assert-delta.py` 退出码 0。
- [ ] 5.2 **严格校验**：`openspec validate add-spec-challenge-step --strict`。验证：退出码 0 且输出无 `WARNING`（`... > /tmp/.../validate.txt 2>&1 && ! grep -q 'WARNING' /tmp/.../validate.txt`）。失败即停并上浮，**不自行改 delta**。

> 组内只读（5.1 只写 /tmp 脚本），无写冲突；依赖 T9/T10 已在落档生成。
>
> **组 5 终形态（2026-12-02 执行实测定稿）**：5.1/5.2 全勾。assert-delta.py（~340 行纯标准库）七项断言 7/7 PASS、exit 0（lead 独立复跑同过；正文码点 420/380/482/340 与 §1.4 参考值吻合、场景 19 个全含 WHEN/THEN、MODIFIED 集合包含关系三组成立、尾句与键列替换逐字成立）；脚本自缺陷（节名归一化致首跑 exit 1 与空集假阳性风险）经执行子代理自查修复（归一化+空集守卫）并如实披露。openspec validate --strict exit 0、输出「is valid」、无 WARNING（validate.txt 落盘；lead 独立复跑同过）。执行插曲：T5.2 曾因登记簿回填竞态按检查点①停手 VOIDED 上行，经同实例续话授权后完成——协议设计内的正常往返；其完整回执延迟到达补记 ROUTE-ACK 一致。

### 5.6 组 6：校验与回归

- [ ] 6.1 **全量静态断言**：对 T1–T5 五个技能/ref 文件跑码点一揽子断言 + 本变更路径的空白检查。验证：`python3 -c "caps={'agent/skills/spec-plan/SKILL.md':8140,'agent/skills/spec-plan/refs/challenge.md':6000,'agent/skills/spec-plan/refs/planning.md':7780,'agent/skills/spec-plan/refs/routing.md':4200,'agent/skills/spec-workflow/SKILL.md':7300};bad=[(f,len(open(f,encoding='utf-8').read())) for f,c in caps.items() if len(open(f,encoding='utf-8').read())>c];print(bad);raise SystemExit(1 if bad else 0)"`；`git diff --check -- <T1–T8 的 9 个路径>` 退出码 0（T12/T13 的 diff 与在途改动混合，不纳入自动空白检查，由 4.5/4.6 呈证）。
- [ ] 6.2 **回归与路由**：`node --test tools/spec-check/test` 全绿；`route-check --no-authorized` 给 `key=challenge` 与 `VERDICT ok-static`。验证：`node --test tools/spec-check/test 2>&1 | grep -E '^ℹ fail 0'` 命中；`node tools/spec-check/bin/route-check.mjs --no-authorized | grep -E '^key=challenge |^VERDICT ok-static'` 两行命中；主会话另按 `refs/routing.md:28–42` 三步跑一次授权面核对并留痕（`auth=checked|unchecked`）。
- [ ] 6.3 **GREEN dry-run**（T2 有效性）：把 3.2 填好（`<change>=add-spec-challenge-step`、`<project root>`、`<路由值>` 取 yaml `challenge`、`<writer skill 名>=writing-skills`、`<档位>=L2`、输入用 `openspec/changes/add-spec-challenge-step/code-design.md`）落 `/tmp/.../green-prompt.txt`；派 fresh 子代理，产物落 `/tmp/.../challenge-dryrun.md`。同时写 `/tmp/.../check-challenge.py` 做结构断言：5 节齐备、摘要计数与攻击点条目自洽、每条翻案级/修正级有 `file:line` 证据、攻击点为 0 时覆盖核对逐项含「未找到可推翻证据」、摘要结论三选一。验证：`test -s`；`grep -c '^## \(摘要\|覆盖核对\|攻击点\|重评估\|处置建议\)' /tmp/.../challenge-dryrun.md` = 5；`python3 /tmp/.../check-challenge.py /tmp/.../challenge-dryrun.md` 退出码 0；派发前后各存 `git status --porcelain -- agent/skills/spec-plan agent/skills/spec-workflow dsh/spec-workflow.yaml dsh/commands tools/spec-check/test dsh/README.md agent/skills/spec-apply/refs/routing.md > /tmp/.../status-before-green.txt`（派发前）与 `.../status-after-green.txt`（派发后），`diff -u` 两份退出码 0（dry-run 只写 /tmp）。字段不全 → 修 T2 模板（仅改措辞）后重跑一次并记录差异；不得改 3.3 字段集。GREEN 攻击出真实设计缺陷（翻案级/修正级）→ 记录并上浮用户裁决，不自行改设计（与 1.1 RED 上浮条款对称；组 1 收尾 DQ-R3 裁决补齐）。
- [ ] 6.4 **工作区纪律**：执行期只写 T1–T8 + T12/T13；除 T12/T13（用户授权）外，不 stash/commit/revert 其余 16 处脏改动。验证：`git status --porcelain > /tmp/.../status-final.txt`；`comm -13 <(sort /tmp/.../status-baseline.txt) <(sort /tmp/.../status-final.txt)` 的**新增条目路径** ⊆ {T1–T8 的 9 个路径} ∪ {`openspec/changes/add-spec-challenge-step/{code-design.md,design.md,tasks.md}`}；`git diff --name-only -- <T1–T8 + T12/T13 的 11 个路径>` 命中全部 **10 个已跟踪文件**（`refs/challenge.md` 由下一条 `??` 断言覆盖）；`diff <(git stash list) /tmp/.../stash-baseline.txt` 退出码 0。注：T12/T13 是 baseline 已有的脏项（不属新增条目），其改动由 4.5/4.6 的 grep 与本条 `git diff` 路径命中验证；两文件 diff 与在途变更混合，组收尾按 1.1「T12/T13 同文件冲突处置」呈证，由用户裁决提交方式，**不得静默吞并**。

> 组内 6.1/6.2/6.4 只读；6.3 只有在字段不全时才写 T2（修后回跑 6.1/6.2）。无组内写冲突。
>
> **组 6 终形态（2026-12-02 执行实测定稿）**：6.1–6.4 全勾，**17/17 全部完成**。6.1 码点一揽子复跑（修订后终态：SKILL 8127/challenge 5986/planning 7749/routing 3883/spec-workflow 7225）全绿 + 空白检查过；6.2 node --test 79/79、route-check key=challenge + ok-static、授权面三步 VERDICT ok（8 键全 auth=ok）；6.3 GREEN dry-run 三验证全过（五节=5、check-challenge 7/7、快照 diff exit=0 零写仓实证）——**模板有效性（T2 验收）达成**，产物 18 攻击点（翻案 0/修正 10/记录 8）、结论「部分修正」，其中 2 条修正级经用户裁决落盘处置（R6/R7），其余 8 修正 + 8 记录级见 challenge-dryrun.md 留呈证参考；6.4 新增 12 条 ⊆ 白名单、stash 不变。R6/R7 修订连锁全套断言复跑过（validate --strict + assert-delta 7/7 + 码点 + 模板块两侧逐字一致）。

### 5.7 任务—触达面条目对照

| 任务 | 触达条目 | 组内写文件 |
| --- | --- | --- |
| 1.1 | 只读（无） | `/tmp/.../red-*.md` |
| 1.2 | 只读素材 | `/tmp/.../template-draft.md` |
| 2.1 | T2 | `refs/challenge.md` |
| 3.1 | T1 | `SKILL.md` |
| 3.2 | T3 | `refs/planning.md` |
| 4.1 | T5 | `spec-workflow/SKILL.md` |
| 4.2 | T6 + T8 | `dsh/spec-workflow.yaml`、`mapping.test.mjs`、`cli.route-check.test.mjs` |
| 4.3 | T4 | `refs/routing.md` |
| 4.4 | T7 | `dsh/commands/spec-plan.md` |
| 4.5 | T12 | `dsh/README.md` |
| 4.6 | T13 | `agent/skills/spec-apply/refs/routing.md` |
| 5.1/5.2 | T9/T10（只读） | 仅 `/tmp` 脚本 |
| 6.1/6.2/6.4 | 校验全部 | 无 |
| 6.3 | T2（条件修） | 仅字段不全时修 `refs/challenge.md` |

---

## ⑥ 设计假设与未决项

### 6.1 假设

- **A1 零 profile 改动**：`zcode-plan/glm-5.4` 与 `deepseek-official/deepseek-flash` 已在 `dsh/profiles/web/cordis.patch.yml:277–286` 的 `allowedModels` 内；challenge 键值是其子集。
- **A2 脚本零改动**：`route-check.mjs:116` 按 yaml 键自动枚举；`mapping.mjs:227` 接受任意键。硬编码只有两处测试：`test/mapping.test.mjs:27,29` 与 `test/cli.route-check.test.mjs:21`（T8 同步）。
- **A3 challenge 是合法路由键/子代理名**：键名 kebab 小写、≤32 字符、非保留名 `lead`；`subagent(name="challenge")` 不与既有 `plan-a`/`plan-b`/`panel-<n>`/`design` 冲突。
- **A4 栈识别**：触达面零应用代码 → `writing-skills`；不命中 Spring/Nuxt；结论须写入落档 `design.md` 决策记录（`planning.md:66`）。
- **A5 脏改动（用户裁决 DQ2=c）**：工作区 18 处脏改动为 `.gitignore`、`agent/skills/README.md`、`agent/skills/spec-apply/{SKILL.md,refs/coordination.md,refs/execution.md,refs/failure-modes.md,refs/routing.md}`、`dsh/README.md`、`dsh/profiles/web/{cordis.patch.yml,package.json,pnpm-lock.yaml}`、`opencode/opencode.jsonc`、`tools/spec-check/README.md`、`tools/spec-check/lib/snapshot.mjs`、`zsh/.zshenv`、`openspec/changes/harden-spec-dispatch-routing/`、`tools/spec-check/bin/`、`tools/spec-check/test/cli.dispatch.test.mjs`。其中 **`dsh/README.md` 与 `agent/skills/spec-apply/refs/routing.md` 已由用户授权本次触碰（T12/T13）**；其余 **16 处**不触碰、不 stash/commit/revert。**用户裁决原文：「本变更一并改（接受冲突）」**。
- **A6 与在途变更的两处同文件冲突（用户已授权）**：`harden-spec-dispatch-routing` 触达 spec-apply / spec-self-check / tools/spec-check（`lib/snapshot.mjs`、`bin/`、`test/cli.dispatch.test.mjs`、README）/ dsh README / profile；本变更 **T12/T13 与它同文件**（`dsh/README.md`、`agent/skills/spec-apply/refs/routing.md`），用户明示接受（**DQ2=c：「本变更一并改（接受冲突）」**）。T1–T11 其余与在途零文件交集；T8 的两个测试文件与在途的 `test/cli.dispatch.test.mjs` 不同文件（同目录不构成交集）。
- **A6.1 提交冲突处置**：T12/T13 的 diff 与在途未提交 diff 混合；组收尾审核呈证时必须向用户指出，由用户裁决**整文件提交（在途先行提交）**或**选择性暂存**；**不得静默吞并**（D10）。
- **A7 challenge.md 不入库**：只把 3.4 附录随 `code-design.md` 复制入变更目录；/tmp 清理后原始报告丢失（D3 接受）。
- **A8 附录顺序**：1.72 附录先写，1.75 附录后写（若触发）；1.75 未触发时其后追加一行「1.75 未触发」。
- **A9 档位**：默认与 1.7 同档；只上调；L0 不派发；L1 可单行攻击点但覆盖核对/重评估/摘要不可省。
- **A10 delta 长度口径**：`openspec` 2.1.1 对 Requirement 正文（不含 scenario）按字符数 ≤500 检查（沿 add-ui-demo-gate 归档 R6 的实测口径）；本设计四条正文 420/380/482/340，均 ≤500。
- **A11 主规格不改**：`openspec/specs/` 只在归档时由 spec-done 同步；本变更只写 T9/T10 delta。
- **A12 1.72 只属规划半程**：执行半程行为不改——T13 仅同步 `spec-apply/refs/routing.md` 的规划键归属，不改执行流程；spec-done / ui-demo 不改；执行侧从落档 code-design.md 附录审计。

### 6.2 原未决项（已裁决，指向「待决问题」）

- Q1（**已裁决 a**）：T8 两个测试文件同步为 8 键；脚本/`bin`/`lib` 零改动。见下「待决问题 Q1」。
- Q2（**已裁决 c**）：本变更一并改两处在途同文件（T12/T13），接受冲突；其余 16 处脏改动不触碰；提交方式由用户裁决。见下「待决问题 Q2」与 D10。

---

## 待决问题

### Q1 两个测试文件的 7 键硬断言（已裁决：a）

- **问题**：新增 `challenge` 键后，`tools/spec-check/test/mapping.test.mjs:27,29` 的「7 个键」/排序数组，以及 `tools/spec-check/test/cli.route-check.test.mjs:21` 的 `/mapping=7/` 都会红；特别约束写「tools/spec-check 脚本零改动」，但测试不是脚本。
- **选项**：a) 在 T8 中把两处测试期望改为 8 键（推荐；脚本/`bin`/`lib` 仍零改动）；b) 不改测试、保留红基线；c) 不新增 `challenge` 键（推翻 decisions Q2）。
- **裁决结果**：**a. 任务中同步为 8 键**——T8 维持原设计不变（两测试文件、3 行期望）。
- **推荐**：a（与裁决一致）。
- **影响面**：3 行测试改动；`node --test tools/spec-check/test` 全绿；若不改，任何全量回归都会红，且会误伤在途变更的测试基线。

### Q2 两处键表/阶段表的短暂漂移（已裁决：c）

- **问题**：`dsh/README.md:135,184` 与 `agent/skills/spec-apply/refs/routing.md:15` 会缺 `challenge` / 1.72，但它们都在 18 处脏改动/在途变更内。
- **选项**：a) 本次不触碰，待 `harden-spec-dispatch-routing` 提交后另开小变更同步（推荐）；b) 申请例外触碰（违反「18 处脏改动不得触碰」）；c) 本变更一并改（与在途变更冲突）。
- **裁决结果**：**c. 本变更一并改（接受冲突）**——新增 T12（`dsh/README.md`）与 T13（`agent/skills/spec-apply/refs/routing.md`）；其余 16 处脏改动仍不触碰；提交方式由用户在组收尾呈证时裁决（整文件提交需在途先行，或选择性暂存）。**用户裁决原文：「本变更一并改（接受冲突）」**。
- **推荐**：a（**用户未选推荐，选 c；按裁决更新，不重开**）。
- **影响面**：文档不再漂移；代价是与在途变更同文件、提交时需用户裁决方式（D10 / A6.1）；功能/路由消费不受影响。

---

## 附：阶段 1.75 界面演示（判定与确认）

- 1.75 未触发：C1 不成立——触达面为 markdown 技能文档、YAML 路由配置与测试期望（纯文档/配置类，零界面产出），命中排除表「纯后端 / CLI / 数据迁移 / 配置 / 脚本」行；C2/C3 无需判定。
