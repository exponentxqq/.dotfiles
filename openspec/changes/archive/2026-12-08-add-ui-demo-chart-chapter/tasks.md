# Tasks

> 执行批次契约：`## N.` 组间严格串行；组内任务互不依赖可并行（同组不写同一文件）；单组 ≤ `parallelism`（`dsh/spec-workflow.yaml:51` 值 8）。任务描述中的「触达#N」对应 `code-design.md` ① 触达面清单条目；逐字稿以 `code-design.md` ③ 为准（落档副本权威）。行为微测仅 GREEN（D6）：RED 只能证明「改前没有图表章节」，信息量低且成本不划算。

## 1. 图表设计章节（触达#1）

- [x] 1.1 新建 `agent/skills/ui-demo/refs/chart-design.md`：按 `code-design.md` ③3.6 逐字落全文（H1 + 3 条 blockquote + 7 个 H2 + 5 张表 + 1 段 html 片段），不改一字；验证：`test "$(head -1 agent/skills/ui-demo/refs/chart-design.md)" = "# 图表设计（ui-demo · refs）"` 且 `test "$(grep -c '^## ' agent/skills/ui-demo/refs/chart-design.md)" -eq 7` 且 `test "$(grep -c '^# ' agent/skills/ui-demo/refs/chart-design.md)" -eq 1` 且 `test "$(grep -c '/home/' agent/skills/ui-demo/refs/chart-design.md)" -eq 0` 且 `test "$(grep -c 'https://cdn.jsdelivr.net/npm/echarts@5.5.0/dist/echarts.min.js' agent/skills/ui-demo/refs/chart-design.md)" -eq 2` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/chart-design.md","utf8")].length;process.exit(n>=4500&&n<=7000?0:1)'` 退出码 0

## 2. 入口接线与预算（触达#2）

- [x] 2.1 按 `code-design.md` ③3.1–3.4 改 `agent/skills/ui-demo/SKILL.md` 五处：先替换 `:126` 按需读取整行（③3.2），再把 `:92-98` 七行压成一段散文（③3.4），最后替换 `:3` description、`:65` 契约第 1 条、`:69` 契约第 5 条（③3.1/③3.3，从下往上以避免行号漂移）；验证：`test "$(grep -c '图表、数据可视化、仪表盘' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '图表页（含 ≥1 个图表）例外' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '内联 JS ≤120 行' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c 'refs/chart-design.md' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `test "$(grep -c '按表降级' agent/skills/ui-demo/SKILL.md)" -eq 0` 且 `test "$(grep -c 'UI 自检证据缺失' agent/skills/ui-demo/SKILL.md)" -eq 1` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("agent/skills/ui-demo/SKILL.md","utf8");const n=[...s].length;const fm=s.match(/^---\n([\s\S]*?)\n---/)[1];const keys=[...fm.matchAll(/^([a-z-]+):/gm)].map(m=>m[1]);const c1=[...s.slice(0,s.indexOf("C1"))].length;const d=s.split("\n").find(l=>l.startsWith("description: ")).slice("description: ".length).length;process.exit(n<=6000&&keys.join()==="name,description"&&c1<2000&&[...s.split("\n").find(l=>l.startsWith("description: ")).slice(13)].length<=400?0:1)'` 退出码 0 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/SKILL.md","utf8")].length;process.exit(n===5967?0:1)'` 退出码 0

## 3. 零外链清单例外行（触达#3）

- [x] 3.1 在 `agent/skills/ui-demo/refs/html-recipe.md:146` 后插入（紧邻「或 ≤50 行 JS」条之后） `code-design.md` ③3.5 的一行；验证：`test "$(grep -c '图表页例外（含 ≥1 个图表时）' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `test "$(grep -c 'echarts@5.5.0' agent/skills/ui-demo/refs/html-recipe.md)" -eq 1` 且 `node -e 'const n=[...require("fs").readFileSync("agent/skills/ui-demo/refs/html-recipe.md","utf8")].length;process.exit(n===6976?0:1)'` 退出码 0

## 4. 落档工件复核（触达#4、#5；只读，不写任何文件）

- [x] 4.1 复核 delta（只读，不改文件）：`test -f openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md` 且 scenario 计数 12、三正文 ≤500、`openspec validate add-ui-demo-chart-chapter --strict` exit 0；验证：`test "$(grep -c '^#### Scenario:' openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md)" -eq 12` 且 `node -e 'const fs=require("fs");const s=fs.readFileSync("openspec/changes/add-ui-demo-chart-chapter/specs/ui-demo/spec.md","utf8");const re=/^### Requirement: (.+)\n\n([\s\S]*?)(?=\n\n#### )/gm;let m,ok=true;while((m=re.exec(s))){const n=[...m[2].trim()].length;if(n>500){console.error(m[1],n);ok=false}}process.exit(ok?0:1)'` 退出码 0 且 `cd /home/xuqinqin/develop/dotfiles && openspec validate add-ui-demo-chart-chapter --strict` 退出码 0 无 error/warning
- [x] 4.2 复核四件套与两材料副本（只读）：`test -s` 全部非空且 `openspec validate --all --strict` → `Totals: 9 passed, 0 failed`；本组不写任何文件（落档职责在 planning.md 阶段 2）；验证：`test -s openspec/changes/add-ui-demo-chart-chapter/{proposal,design,tasks,code-design,decisions}.md` 全部非空 且 `openspec validate --all --strict` 的 `Totals:` 为 `9 passed, 0 failed`（基线 8 + 本 change）

## 5. GREEN 行为微测与机械总闸（组 1–3 完成后执行）

- [x] 5.1 派 fresh 子代理（提示首句逐字含「先加载 skill `ui-demo`」），用「附」段提示采样 3 次落 `/tmp/spec-flow/add-ui-demo-chart-chapter/green-baseline.md`；验证：`grep -c 'chart-design' /tmp/spec-flow/add-ui-demo-chart-chapter/green-baseline.md` ≥3 且 `grep -Ec 'echarts@5\.5\.0|jsdelivr'` ≥3 且 `grep -Ec '联网加载|onerror'` ≥1 且 `grep -c '120'` ≥1 且 `grep -Ec 'ECharts'` ≥3（人工读判：无「用 Chart.js/手绘 SVG」的正面建议，记录在文件末行）
- [x] 5.2 机械总闸：三文件预算（5 967 / 6 976 / 5 884）+ 结构（frontmatter 两键、C1 < 2 000）+ git 范围（以**阶段 3 开工时**的 `git -C /home/xuqinqin/develop/dotfiles status --short -- agent openspec` 为基线，执行期新增项仅限 3 个技能文件；变更目录已由落档提交、不应再现）；验证：三条预算与结构断言全 0 退出码，且 git 输出逐行匹配白名单（`agent/skills/ui-demo/SKILL.md`、`agent/skills/ui-demo/refs/chart-design.md`、`agent/skills/ui-demo/refs/html-recipe.md`）

## 附录：执行期运行规则留痕

- R1：验证句中的断言字面串（场景名、关键句、白名单行）不得手抄进命令，应程序化自权威文件提取——本变更组 4 核对时手抄「自包含与外链禁令」曾得假 0（单独复跑即 1，输入层字符噪音）。依据：2026-12-08 主会话核对 apply-4-1 回切实测（循环 grep=0 → 单独 grep=1 → 重打循环全 1，工件本身无恙）。适用范围：本变更全部 grep 类断言核对。连锁面：组 5 GREEN 断言（green-baseline.md 各 grep 计数）、5.2 机械总闸的 git 白名单逐行匹配、spec-done 六要素汇报引用计数时同此规则。
