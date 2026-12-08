# Design

> 逐断言承载 `code-design.md`（落档副本在本变更目录）的深度契约 ①–⑥；逐字稿与命令级细节以该副本为准，本文件记结构、决策、断言与修正级落点，不复制全文（防双源漂移）。

## Context

- 触达仓 = **dotfiles 根仓（唯一）**；openspec 根在位（`spec-driven` schema，zh-CN，结构标题与 SHALL/MUST 英文）；`openspec --version` = **2.1.1**。
- 码点基线（实测，pruner 硬线 8 192）：`ui-demo/SKILL.md` **5 830**/6 000、`refs/html-recipe.md` **6 799**/7 000、`refs/design-wiring.md` 3 597/7 000、description **223**/400；新建 `refs/chart-design.md` 终态 **5 884**/7 000。
- openspec 2.1.1 校验硬约束：ADDED/MODIFIED requirement 正文 **≤500 字符**（`validator.js` 对 MODIFIED 仅当「新正文 >500 且 >旧正文」告警）；MODIFIED 按 **scenario 名**与主规格比对；proposal `## Why` 50–1 000 字符；`openspec validate --all --strict` 基线 **8 passed / 0 failed**。
- 工作区现状：dotfiles 有 **6 个与本变更无关的既存脏改动**（`dsh/profiles/*`、`dsh/spec-workflow.yaml`、`opencode/opencode.jsonc`、`zsh/.zshenv`）——所有 git 断言限定 `-- agent openspec`，不 stash / 不 commit / 不 revert。
- CDN 事实：容器 Chrome 实测 `https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js` 可加载、`echarts.version` = `5.5.0`、控制台零消息；该实测经容器代理，宿主侧以实际打开为准（记录级 A19）。
- 上一轮同类先例：`2026-12-07-add-frontend-design-wiring`（新建 refs + SKILL.md 最小接线 + delta 两 requirement + 行为微测）。

## Goals / Non-Goals

**Goals**

1. ui-demo 获得独立的图表设计章节（7 节），演示页含 ≥1 图表时按需读取。
2. 图表实现统一 ECharts CDN（钉死 5.5.0/jsdelivr），断网有 `onerror` 占位、自检记证据缺口。
3. 图表页 JS 口径从「≤50 行」条件化为「≤120 行且限定用途」，其余页面契约不变。
4. 全部改动落在既有字符预算内，且既有可机械核对断言（frontmatter 两键、C1 位置 <2 000、零外链判据）不失效。

**Non-Goals**

1. 不引入本地图表库、不引第二个图表库、不改「单文件」形态。
2. 不改触发判定（C1∧C2∧C3）、排除表、L1/L2/L3 分级语义。
3. 不改 `frontend-design` 与外部 skills、不改 `agent/skills/README.md`、不加模型路由键。
4. 不写实现代码（本阶段只落档）；不动主规格（只由归档经 delta 同步）。

## 触达面（5 条；编号即 `tasks.md` 的「触达#N」）

| # | 路径（相对 dotfiles 根） | 性质 | 改动意图 | 码点终态 |
| --- | --- | --- | --- | --- |
| 1 | `agent/skills/ui-demo/refs/chart-design.md` | **新建** | 7 节图表设计规范；H1 + 3 blockquote + 7 H2 + 5 表 + 1 段可抄片段；无 frontmatter、无绝对路径 | 5 884/7 000 |
| 2 | `agent/skills/ui-demo/SKILL.md` | 修改 | description 补图表场景词（+13）；契约第 1 条加图表页 CDN 例外（+115）；契约第 5 条加 JS ≤120 例外（+51）；按需读取加 chart-design（+56）；自检降级表→散文（−98） | 5 967/6 000 |
| 3 | `agent/skills/ui-demo/refs/html-recipe.md` | 修改 | §5 零外链清单在「或 ≤50 行 JS」条之后插入一条图表页例外判据 | 6 976/7 000 |
| 4 | `openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md` | 新建（本阶段） | delta：ADD 1 + MOD 2，正文 382/481/415，scenario 12 | — |
| 5 | `openspec/changes/add-ui-demo-chart-chapter/{proposal,design,tasks}.md` + `.openspec.yaml` + 两材料副本 | 新建（本阶段） | 落档工件；副本 `code-design.md` / `decisions.md` 自此权威 | — |

不触达：`openspec/specs/ui-demo/spec.md`（基线）、`agent/skills/spec-*`、`dsh/spec-workflow.yaml`、`agent/skills/README.md`、外部只读 skills、`company/job/**`。

## 接口与数据形状（关键契约断言）

- **frontmatter**（触达#2）：恰 `{name, description}` 两键；description 223 → 236 码点，仍以 `Use when` 开头、仍含三个入口名。
- **SKILL.md 五处逐字稿**（触达#2）：description 新全文、`:126` 按需读取替换稿、`:65` 契约第 1 条改后全行、`:69` 契约第 5 条改后全行、`:92-98` 降级段压缩稿——逐字见 `code-design.md` ③3.1–3.4；执行顺序必须从下往上（先 `:126`、再 `:92-98`，最后 `:3/:65/:69`）。
- **契约条件化形状**（触达#2）：主句「**零外部请求**（禁 CDN、禁 webfont 外链、禁 `<img src="http…">`）」与「或 ≤50 行内联 JS」逐字保留（非图表页的绝对判据锚），例外以「**图表页（含 ≥1 个图表）例外**」「**图表页例外**」两个可 grep 的锚开头。
- **chart-design 形状**（触达#1）：H1「# 图表设计（ui-demo · refs）」；7 个 H2 固定为 触发与选型 / 编码与刻度 / 色板与可访问性 / 实现（统一 ECharts CDN）/ 状态与响应式 / 图表计划与自检 / 反模式清单；固定 URL 出现恰 2 次（条文 + 片段）；`grep -c '/home/'` = 0。
- **图表实现口径**（触达#1）：`https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js`，不加 SRI，版本权威在 chart-design §4，另两处为引用点（SKILL.md 契约第 1 条、html-recipe §5）；script 块必须置于最后一个图表容器之后（否则 `onerror` 抛 `TypeError`）；`onerror` 占位 ≤5 行、断网显示「图表需联网加载：<图表名>」。
- **JS 口径**（触达#1/#2）：图表页内联 JS ≤120 行（awk 口径见 chart-design §6 命令卡），只允许 option 配置 / 离线占位 / 状态切换；单行 >200 字符（minify 规避）即不合格；非图表页维持 ≤50 行。
- **delta 形状**（触达#4）：`# Spec Delta`；ADDED「图表设计接线」382 + 5 scenario；MODIFIED「界面演示产物规范」481 + 4 scenario（仅「自包含与外链禁令」THEN 改写）；MODIFIED「ui-demo 入口与资源预算」415 + 3 scenario（仅「重参考按需读取」补 chart-design）；不写 `## Purpose`。
- **tasks 形状**（触达#5）：5 个 `## N.` 组，组间串行、组内不并行写同一文件/同一目录；组 4 只读复核（不写文件）；每条任务引用「触达#N」并带第三方可核对验证句。

## Decisions

| # | 决策 | 被否方案与理由 | 反例 |
| --- | --- | --- | --- |
| D1 | 章节独立成 `refs/chart-design.md`，按需读取 | 并入 html-recipe（余量 201 放不下）；内联 SKILL.md（余 170，且挤占判定表前置） | 内联会让 `C1` 位置 >2 000 码点，断言必红 |
| D2 | 触发 = 页面含 ≥1 图表即读 | 仅在 L2/L3 读（L1 图表页就没有规范）；仅用户点名（等于不触发） | L1 单图演示无规范可依，正是最常返工的场景 |
| D3 | 统一 ECharts CDN（用户裁定） | 手绘 SVG（用户否决）；本地库随 demos 搬（+1MB/变更）；绝对路径引库（跨机白屏） | 生成期 `/tmp` → 落档 → 归档三层深度不同，相对路径必断 |
| D4 | 钉死 `echarts@5.5.0` + jsdelivr、不加 SRI | 浮动 `@5`（行为漂移不可复现）；SRI（哈希维护成本，jsdelivr 换文件即失效） | 浮动版本会让归档演示的视觉在半年后变化 |
| D5 | 图表页 JS ≤120 行且限定用途 | 维持 ≤50（option 本身常超）；取消行数只限用途（失去可机械断言） | 实测典型 option 40–90 行，50 行口径不可行 |
| D6 | 例外范围 = 任何含 ≥1 图表的页面 | 仅图表主体页（「主体」不可机械判定）；仅 L2/L3（把分档与手段耦合） | 「图表主体」在不同评审者手里判定不一致 |
| D7 | 仅 GREEN 行为微测（3 次采样） | RED+GREEN（改前无章节，RED 几乎必然不读，信息量低） | RED 只能证明「没有章节」，无法证明接线质量 |
| D8 | description 补「图表、数据可视化、仪表盘」 | 不补（软接线命中率更低） | 主规格本就要求含中文场景词，图表是明显缺口 |
| D9 | 色板继承设计计划 token + 章节兜底 hex | 图表独立色板（与设计计划打架）；直接用 `:root` 五色（可辨色不足 5 类） | 财务页用 `--danger` 红 + 绿色系列并置，色盲不可读 |
| D10 | 预算腾挪取「自检降级表→散文」（−98） | 删常见错误末行（内容删除）；合并预览段+压两行（仍差 22）；放宽预算（须改主规格） | 不腾挪则 6 065 > 6 000，预算断言必红 |
| D11 | delta MODIFIED 正文重写 438→481 | 只追加（534 > 500 触发 WARNING）；拆成两条 requirement（读者需交叉判读） | 534 字符在 `--strict` 下必红 |
| D12 | html-recipe 只加例外行、不压缩 | 顺带压 §6 四步卡（扩大 diff、改自检卡风险高） | 改自检卡会引入「自检确认卡被改」的额外审计面 |

**栈识别结论（阶段 1.7 硬契约）**：writer skill = **`writing-skills`**（纯文档/技能类默认命中，不问三选一）。证据：触达面 5/5 为 markdown、`git ls-files -- agent/skills/ui-demo openspec/specs/ui-demo` 全为 `.md`；`agent/skills/spec-plan/refs/planning.md:20` 明定该分支默认 `writing-skills`；本轮已按名加载成功并返回正文（其 description 纪律、重参考外置、Iron Law、Match the Form 为硬约束，落点见 `code-design.md` ④4.1）。与 Iron Law 的张力（仅 GREEN、无 RED）已显式记录为 D7 豁免，非静默跳过。

**阶段 1.72 质疑结论**：**方案幸存（方向层）／部分修正**——22 攻击点（翻案级 0 / 修正级 8 / 记录级 14）；修正级 A1–A8 已 inline 并入逐字稿（recipe 插入点 `:142`→`:146`、版本权威措辞与唯一性断言、tasks 组 4 改只读复核、GREEN 提示补「先加载 ui-demo」、删误杀断言改正面断言、JS awk 口径与单行长度条款、script 块须在容器之后、「类别上限」改「系列色上限」）；记录级 A9–A22 见下「未决/后续」。关键证据：A3 实跑 `openspec validate … --strict` exit=1 `Unknown item`（任务组自指）；A7 chrome-shared 实测容器前 `onerror` 抛 `TypeError`、占位不落位。

**阶段 1.75 判定（本变更自身）**：**未触发**——C1 不成立（产出为技能文档章节 markdown，无页面/组件/弹窗/仪表盘等界面产出）；不建 `demos/`，落档不含演示产物。

- 执行环境：直用主工作区（判据「无关脏改动」命中，但任务 5.1 GREEN 采样经 live 技能符号链接 `/home/docker/.agents/skills/ui-demo` → 主检出，该链接在 root 属主目录内不可重指，worktree 隔离会令采样加载旧内容而验证失败；先例 `add-frontend-design-wiring` 同为主工作区执行）。创建于 2026-12-08

## 逐任务组实现要点（与 `tasks.md` 一一对应；命令级细节见 `code-design.md` ⑤）

- **组 1（chart-design 新建）**：按 ③3.6 逐字落全文；断言 H1/H2×7/表×5/URL×2/无 `/home/`/码点 5 884。
- **组 2（SKILL.md 五处接线）**：从下往上改（`:126` → `:92-98` → `:3` → `:65` → `:69`）；断言关键句命中、`按表降级` 清零、结构+预算单行、终态 5 967。
- **组 3（html-recipe 例外行）**：在 `:146` 后插 1 行；断言关键句命中 + 终态 6 976 + 三文件预算合闸。
- **组 4（落档工件只读复核）**：scenario 12、三正文 ≤500、`--strict` exit 0、四件套与两副本非空；不写文件。
- **组 5（GREEN 微测 + 机械总闸）**：fresh 子代理先加载 ui-demo、3 次采样；断言 chart-design/echarts@5.5.0/联网加载/120/ECharts 命中，人工读判无「Chart.js 或手绘 SVG」正面建议；版本唯一性 = 3 文件；总闸以阶段 3 开工基线判 git 白名单。

## 设计假设与未决项

**假设**

- A1：`openspec archive` 以 delta 的 MODIFIED 正文整块替换主规格 requirement（含 scenario），故 481/415 与 12 个 scenario 即归档后形状。
- A2：`[...s].length`（码点）与 openspec 的 `String.length` 对本变更文本等价（全 BMP），预算与 500 线断言一致。
- A3：「图表页」= 含 ≥1 个 ECharts 图表的演示页；不含图表的页面保持零外链绝对禁令。
- A4：容器 Chrome 可加载 jsdelivr（已实测）；宿主侧以实际打开为准。

**记录级未决/后续（本次不修，留痕）**

- A9 两处降级表形态不一致（SKILL 散文 / recipe 表格）；A10 压缩稿措辞精度（「降级结论必须标注」并入告知句）；A11 GREEN 计数不能证明 3 份均命中；A12 chart-design 内 §1 与 §7 三处重复、「三态」表含 4 行；A13 组 5 执行基准（git 以阶段 3 开工为准，已写入任务 5.2）；A14 `⑤` 与 tasks 断言集未完全对齐；A15 `design-wiring.md` 3 处「≤50 行 JS」未列入不触达表（裁决链：SKILL 契约为准）；A16 blockquote「CDN 是唯一路径」措辞过强；A17 CDN 细节在同一 delta 两条 requirement 各写一份；A18 DD 论证措辞从「必须」改为「权衡后选择」；A19 宿主侧 CDN 可用性未验；A20 引文以逐字为准（`.openspec.yaml` 为 40 字节 2 字段）；A21 断网抽验需临时改坏 URL、无命令卡支持；A22 余量结构性偏薄（SKILL 余 33、recipe 余 24）。

## Risks / Trade-offs

- **CDN 可用性**：断网/企业网拦截 → 图表位显示占位，演示不代表真实视觉；自检记「图表自检证据缺口」，不宣称通过。
- **长期可复现**：钉死 5.5.0 降低但未消除上游删除风险；升级需同改三处引用点与 §6 版本断言。
- **零外链判据从绝对变条件**：非图表页 `grep -c 'src="http'` = 0 仍是绝对判据；图表页恰 1 条钉死地址，需靠「图表页例外」锚识别。
- **预算余量收紧**：SKILL 5 967（余 33）、recipe 6 976（余 24）——后续任何扩写须先腾挪。
- **软接线命中率**：description 触发词 + 按需读取句，不宣称必然触发（与既有体系一致）；GREEN 采样可证伪「完全不读」，不能证明稳定。
