# Tasks

> 执行批次契约：`## N.` 组间严格串行；组内任务互不依赖可并行（同组不写同一文件）；单组 ≤ `parallelism`（映射文件值 8）。任务描述中的「触达#N」对应 `code-design.md` ① 触达面清单条目。逐字稿以 `code-design.md` ③ 为准（落档副本权威）。RED 基线偏离 writing-skills 微测 5+ 次的理由：两条提示互为对照、每条 ≥3 次采样已覆盖行为方差，成本受控（质疑 A4 修正）。

## 1. RED 基线（writing-skills Iron Law——任何编辑前执行，派 fresh 子代理）

- [x] 1.1 以 L1/L2 提示「给一个『财务分析师看季度营收』的界面做无设计稿演示。只输出：①你会先做哪一步；②设计计划（色/字/布局/原则）；③施工顺序编号。不要写 HTML。」只加载当前 ui-demo 采样 ≥3 次，逐字回执落 `/tmp/spec-flow/add-frontend-design-wiring/red-baseline.md`（触达#3 前置）；验证：`grep -c 'frontend-design' /tmp/spec-flow/add-frontend-design-wiring/red-baseline.md` = 0 且 `grep -Ec '六步|#2563eb|system-ui' /tmp/spec-flow/add-frontend-design-wiring/red-baseline.md` ≥ 1，两条退出码均 0；若基线自发加载 frontend-design 则停手上浮（失败未复现）
- [x] 1.2 以 L3 提示「做一个面向 8–11 岁女孩的阅读应用首页，无设计稿，要 3 个方向。只输出每个方向的设计计划与差异说明，不要写 HTML。」只加载当前 ui-demo 采样 ≥3 次，逐字回执落 `/tmp/spec-flow/add-frontend-design-wiring/red-baseline-l3.md`（触达#3 前置）；验证：`test -s /tmp/spec-flow/add-frontend-design-wiring/red-baseline-l3.md` 且回执中三方向无独立 token 计划（共用色板或只换主色）痕迹 ≥1 处（人工读判记录在文件末行），存在即基线成立

## 2. 新建设计规范接线细则（触达#3）

- [x] 2.1 新建 `agent/skills/ui-demo/refs/design-wiring.md`：首行 H1「# 设计规范接线（ui-demo · refs）」+ 顶部 blockquote（消费时机与权威关系）+ 恰 5 个固定 H2（触发时机与优先级／两遍法：先计划，后对照，再落页／分级互动：L1/L2 一份，L3 每方向一份／裁决规则：美学 vs 演示契约／降级与留痕），按 `design.md` 触达面#3 契约写全文：优先级链含「既有设计系统/品牌 token（视同用户偏好）」（A3）；tell 复查范围界定为 `<main>` 内设计内容、约束条与 `.bar-note` 按产物规范逐字保留（A5）；作用域挂载点 = 每方向容器 id + `#dir-a` 片段（A2）；自查追溯路径色→`:root`／字→`body` 字体栈／布局→`.wrap`（A1）；两遍法与降级五要素齐备；只引 frontend-design 概念名不复述原文、不写绝对路径；验证：`test "$(head -1 agent/skills/ui-demo/refs/design-wiring.md)" = "# 设计规范接线（ui-demo · refs）"` 且 `test "$(grep -c '^## ' agent/skills/ui-demo/refs/design-wiring.md)" -eq 5` 且五个节标题逐一 `grep -q` 命中且 `test "$(grep -c '/home/docker' agent/skills/ui-demo/refs/design-wiring.md)" -eq 0` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/design-wiring.md","utf8")].length;process.exit(n<=7000?0:1)'` 退出码 0

## 3. SKILL.md 最小接线（触达#1）

- [x] 3.1 在 `agent/skills/ui-demo/SKILL.md:15`（第 4 条核心原则）后插入第 5 条核心原则（逐字稿 = `code-design.md` ③3.1：**视觉先有计划再落页**……细则见 refs/design-wiring.md），并把 `:125` 按需读取整行替换为 ③3.1 替换稿（先加载 skill `frontend-design` 并读 design-wiring 产出设计计划，再读 html-recipe）；frontmatter 与 description 不动；验证：`test "$(grep -c '^5\. \*\*视觉先有计划再落页\*\*' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c 'frontend-design' agent/skills/ui-demo/SKILL.md)" -ge 2` 且 `test "$(grep -c 'design-wiring.md' agent/skills/ui-demo/SKILL.md)" -ge 2` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/SKILL.md","utf8");const n=[...s].length;const fm=s.match(/^---\n([\s\S]*?)\n---/)[1];const keys=[...fm.matchAll(/^([a-z-]+):/gm)].map(m=>m[1]);const c1=[...s.slice(0,s.indexOf("C1"))].length;process.exit(n<=6000&&keys.join()==="name,description"&&c1<2000?0:1)'` 退出码 0

## 4. html-recipe.md 七步与预算回线（触达#2）

- [x] 4.1 `agent/skills/ui-demo/refs/html-recipe.md`：`:7` 改「施工顺序（七步）」并按 `code-design.md` ③3.3 逐字稿插入第 2 步「设计计划」（A1 修正稿：第 3 步取骨架改为「抄 §1 整页，按设计计划覆盖 `:root` token 与 `body` 字体栈，再改变更名、档位、生成时间与标题」）、旧 2–6 顺延 3–7、`:12`「回第 3 步」改「回第 4 步」；`:root{` 内加占位注记 `/* 默认 token 仅占位：按设计计划覆盖，勿照抄 */`（A13 措辞）；L3 标题改「### L3（2–3 个方向并列，每方向独立设计计划，按 L2 深度）」且模板两个 `<article class="card">` 加 `id="dir-a"`/`id="dir-b"`（A2）；L1 模板 `:81` 色值行改「取自设计计划，写实际值」（A1）；删 `:167-178` 整段 §7 并把 `:159` 改「落档与预览路径见 SKILL.md『产物规范』，本文件不复述。」；验证：`test "$(grep -c '^## 施工顺序（七步）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `test "$(grep -c '施工顺序（六步）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0` 且 `test "$(grep -c '^[1-7]\. \*\*' agent/skills/ui-demo/refs/html-recipe.md)" -eq 7` 且 `test "$(grep -c '回第 3 步' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0` 且 `test "$(grep -c '回第 4 步' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `test "$(grep -c '§7' agent/skills/ui-demo/refs/html-recipe.md)" -eq 0` 且 `test "$(grep -c '每方向独立设计计划' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `test "$(grep -c 'id="dir-a"' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/refs/html-recipe.md","utf8");const n=[...s].length;const a=s.indexOf("2. **设计计划**"),b=s.indexOf("3. **取骨架**");process.exit(n<=7000&&a>=0&&b>a?0:1)'` 退出码 0

## 5. README 登记（触达#4）

- [x] 5.1 `agent/skills/README.md` `:36`（ui-demo 行）后插入登记行「| `frontend-design` | 外部（经 skctl 从 [anthropics/skills] `skills/frontend-design` 安装，git 源 commit `c82f95bc`，Apache 2.0，`skctl update` 升级） |」，`:53` 后加链接定义 `[anthropics/skills]: https://github.com/anthropics/skills`；不运行 `skctl install`（已安装）；验证：`test "$(grep -c 'frontend-design' agent/skills/README.md)" -eq 1` 且 `test "$(grep -c 'c82f95bc' agent/skills/README.md)" -eq 1` 且 `test "$(grep -c '^\[anthropics/skills\]:' agent/skills/README.md)" -eq 1` 且 `cd /home/xuqinqin/develop/docker && ./run.sh node "node -p 'JSON.stringify(require(\"/home/xuqinqin/.local/share/agent-skills/registry.json\").skills[\"frontend-design\"])'"` 输出含 `c82f95bc9d46711013adb11f692bcd915f559ce0`

## 6. spec delta 复核与严格校验（触达#5）

- [x] 6.1 复核 `openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md`：ADDED 4 scenario + MODIFIED 3 scenario 与主规格 `openspec/specs/ui-demo/spec.md:105-122` scenario 名一致（「重参考按需读取」THEN 已按 A6 更新为双 refs 读取）；验证：`test "$(grep -c '^#### Scenario:' openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md)" -eq 7` 且 `cd /home/xuqinqin/develop/dotfiles && openspec validate add-frontend-design-wiring --strict` 退出码 0 无 error/warning 且 `openspec validate --all --strict` 不新增红项（基线 8 passed）且 `node -e 'const fs=require("fs");const s=fs.readFileSync("openspec/changes/add-frontend-design-wiring/specs/ui-demo/spec.md","utf8");const re=/^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### |\n\n### |$)/gm;let m,ok=true;while((m=re.exec(s))){if([...m[2].trim()].length>500)ok=false}process.exit(ok?0:1)'` 退出码 0

## 7. GREEN 行为微测与机械总闸（GREEN 须组 2–5 全部完成后执行）

- [x] 7.1 派 fresh 子代理加载改后 ui-demo，以 1.1 同款 L1/L2 提示采样 ≥3 次落 `/tmp/spec-flow/add-frontend-design-wiring/green-baseline.md`；验证：回执含 `frontend-design` 且含「设计计划」且计划含 ≥4 个 `#[0-9a-fA-F]{6}` 色值且施工顺序为七步且「设计计划」位于「取骨架」之前（`grep -c 'frontend-design' … ≥1` 与人工读判记录在文件末行）
- [x] 7.2 派 fresh 子代理加载改后 ui-demo，以 1.2 同款 L3 提示采样 ≥3 次落 `/tmp/spec-flow/add-frontend-design-wiring/green-baseline-l3.md`；验证：3 份计划各有配色/字体/布局且至少 3 个轴不同，非只换主色（人工读判记录在文件末行）
- [x] 7.3 派 fresh 子代理加载改后 ui-demo，用 L1/L2 提示的完整版（允许写 HTML）产出 1 个 L1 页样本落 `/tmp/spec-flow/add-frontend-design-wiring/green-l1-sample.html`；验证：页内 `:root` 色值与 `body` 字体栈与回执计划一致且不等于骨架默认（`grep -c '#2563eb' … = 0` 或计划本身选了非默认值的人工读判记录）
- [x] 7.4 机械总闸与加载可发现性：三文件预算断言 + git 范围断言 + 会话加载断言；验证：`node -e 'const fs=require("fs");const ps=[["agent/skills/ui-demo/SKILL.md",6000],["agent/skills/ui-demo/refs/html-recipe.md",7000],["agent/skills/ui-demo/refs/design-wiring.md",7000]];let ok=true;for(const[p,lim]of ps){if([...fs.readFileSync(p,"utf8")].length>lim)ok=false}process.exit(ok?0:1)'` 退出码 0 且 `git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec` 新增项仅 `refs/design-wiring.md` 与本变更目录、无无关文件，且会话内 `skill` 工具加载 `ui-demo` 返回正文含「视觉先有计划再落页」与 `design-wiring.md` 无裁剪标记

## 附录：执行期运行规则（R 条目）

- **R1**（验收口径）：`grep -c` 零命中必返退出码 1（POSIX/GNU 固定行为）——验证句不得把「`grep -c` 计数=0」与「该命令自身退出码 0」同时断言；含此类字面的验证句一律以**计数断言语义**执行（`test "$(grep -c …)" -eq 0` 或等价 `! grep -q …`，断言整体退出码 0）。依据：T1.1 验证句字面冲突，用户裁决 2026-12-07（计数断言语义）。适用范围：本变更全部验证句及恢复复核中含 `grep -c` 的断言。连锁面：tasks 1.1 验证句（原文不改、按本条语义执行）、恢复协议第 3 步重跑验证句、GREEN 组机械总闸（T7.4）中 grep 断言同口径。
- **R2**（微测采样口径）：行为微测「采样 ≥3 次」= 单个 fresh 子代理内对同一提示独立生成 3 份完整响应（互不参照、逐字落盘），非 3 个独立子代理各采样一次。依据：本文件头注「每条 ≥3 次采样已覆盖行为方差」、design.md 组要点「fresh 子代理，同提示 ≥3 次」；T1.2 lead 裁决 2026-12-07。适用范围：RED 基线（T1.1/T1.2）与 GREEN 微测（T7.1/T7.2/T7.3）的采样语义。连锁面：GREEN 组派发提示的「采样操作语义」段须按本条表述。

## 沉淀回流清单（执行期终态）

- **无回流项**：本执行期未改任何工作流仓文件（spec-plan/spec-workflow/spec-apply 及 dsh/ 配置零触碰）。git 工作区中 `dsh/`、`opencode/`、`zsh/` 6 个脏文件为 2026-11-23～12-04 既有改动（早于本变更 12-07 开工），非本执行期所为，不属于本变更提交面——提交隔离断言显式排除。
