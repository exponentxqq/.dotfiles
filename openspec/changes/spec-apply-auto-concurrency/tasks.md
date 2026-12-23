# Tasks

> 组 = 审核/提交批次：step 模式按组序执行；auto 模式按就绪窗口跨组并发（写范围冲突任务自动延后）。每任务行携带 `范围：`（auto 就绪窗口唯一机械输入）。

## 1. 脚本核心契约

- [x] 1.1 按 code-design ①T9 实现 `lib/artifacts.mjs`：`parseTasks` 增 `范围：` 解析（含 `范围：无`/缺省 null）、`normalizeScopePath`/`parseScopeField`（拒绝 brace/glob/绝对路径/`..`，质疑 A4）/`scopesOverlap`（§2 前缀判据）/`computeWindow`（legacy/active/window 三态、组序扫描、冲突延后、parallelism 截断、scopeUnknown）/`windowLines`（WINDOW/TASK/DEFER 行、legacy 委托 `currentGroupLines`），保留 `currentGroupLines` 原行为，同步文件头注释；范围：tools/spec-check/lib/artifacts.mjs；验证：`node --test tools/spec-check/test/artifacts.test.mjs` 全绿，且 `grep -c 'export function computeWindow' tools/spec-check/lib/artifacts.mjs` = 1、`grep -c 'export function windowLines' tools/spec-check/lib/artifacts.mjs` = 1、`grep -c 'export function scopesOverlap' tools/spec-check/lib/artifacts.mjs` = 1
- [x] 1.2 按 code-design ①T12 补 `test/artifacts.test.mjs` 用例：scope 解析（字段/空/无/非法 brace/绝对路径）、重叠归一（`a/b` vs `a/b/c`、`a/b.ts` vs `a/b`、尾斜杠）、跨组窗口、冲突延后、parallelism 上限、active+received 模式、legacy 全无 scope、scopeUnknown、`windowLines` 有界折叠；范围：tools/spec-check/test/artifacts.test.mjs；验证：`node --test tools/spec-check/test/artifacts.test.mjs` 全绿且 `grep -c "test('" tools/spec-check/test/artifacts.test.mjs` ≥ 11（新增 ≥5 例）

## 2. CLI 窗口化与集成

- [x] 2.1 按 code-design ①T10 与质疑 A1 改 `bin/preflight-apply.mjs`：`readRegistry` 改读 `/tmp/spec-flow/<change>/`（`path.dirname(snapshotPathFor(change))`，`--snapshot` 时取其所在目录）；`currentGroupLines` 调用替换 `windowLines`（预算 `remaining` 预留 3 行）；`scopeUnknown` 非空时 `report.problem('SCOPE', …)`；legacy 不改旧输出；header 注窗口术语；VERDICT/退出码/只读边界不变；范围：tools/spec-check/bin/preflight-apply.mjs；验证：`node --test tools/spec-check/test/cli.preflight-apply.test.mjs` 全绿，且 `grep -c 'windowLines' tools/spec-check/bin/preflight-apply.mjs` ≥1、`grep -c 'readRegistry(info.dir)' tools/spec-check/bin/preflight-apply.mjs` = 0
- [x] 2.2 按 code-design ①T11 与质疑 A1/A5 改 `bin/recover.mjs`：窗口渲染 + `NEXT=` 三态（在途态含「先 grep state=active 核对回填再判」）；登记簿路径改 `/tmp/spec-flow/<change>/`；池快照摘要形态（`apply=pool(档列表)`）与既有单路由显示兼容、`tier` 字段透出（model-pool 已实现部分不动）；`SEGMENT` 与 `parse=partial` 不变；header 注窗口术语；范围：tools/spec-check/bin/recover.mjs；验证：`node --test tools/spec-check/test/cli.recover.test.mjs` 全绿，且 `grep -c '从就绪窗口继续' tools/spec-check/bin/recover.mjs` = 1、`grep -c '本波在途' tools/spec-check/bin/recover.mjs` = 1、`grep -c 'readRegistry(info.dir)' tools/spec-check/bin/recover.mjs` = 0
- [x] 2.3 按 code-design ①T13–T15 与质疑 A1 补三个测试：fixture 任务行带 `范围：`、`progress.md` 夹具写到 `/tmp/spec-flow/<change>/`（finally 清理，复用既有清理模式）；断言 `WINDOW`/`TASK`/`DEFER`/`WINDOW active=`/三态 `NEXT`/legacy 回退/≤25 行/≤35 行/≤6KB；36 任务 fixture 跨组 scope 写精确文件路径（避免目录前缀重新串行化，质疑 A16）；范围：tools/spec-check/test/cli.preflight-apply.test.mjs,tools/spec-check/test/cli.recover.test.mjs,tools/spec-check/test/integration.test.mjs；验证：`node --test tools/spec-check/test/cli.preflight-apply.test.mjs tools/spec-check/test/cli.recover.test.mjs tools/spec-check/test/integration.test.mjs` 全绿
- [x] 2.4 按 code-design ①T16 改 `tools/spec-check/README.md`：覆盖表与「恢复摘要与就绪窗口」节改 `WINDOW`/`TASK`/`DEFER`、legacy `GROUP`、`!SCOPE`、`parallelism` 来源、登记簿路径 `/tmp/spec-flow/<change>/`；范围：tools/spec-check/README.md；验证：`grep -c '就绪窗口' tools/spec-check/README.md` ≥2，且 `grep -c 'WINDOW' tools/spec-check/README.md` ≥1、`grep -c '当前最小编号未完成组' tools/spec-check/README.md` = 0

## 3. spec-apply 四文档

- [x] 3.1 按 code-design ①T1 改 `agent/skills/spec-apply/SKILL.md` 五处：`:24` 速查「从就绪窗口继续（step 按组序）」、`:28-36` §三骨架重写（auto=就绪窗口/波次/轻核对/收口验证勾选/组收尾挂点；step=组序；依赖延后一句）、`:38` 共同纪律补两段核对、`:40` 协调纪律「先登记全窗口」、`:42` 指针句不变；范围：agent/skills/spec-apply/SKILL.md；验证：`python3 -c "import re;s=open('agent/skills/spec-apply/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert '从就绪窗口继续' in s and '波次' in s and '就绪窗口' in s"` 退出 0
- [x] 3.2 按 code-design ①T2 重写 `agent/skills/spec-apply/refs/execution.md` 并压缩至 ≤8192 cp（model-pool 后基线 8186）：`:8` 组间串行条替换为就绪窗口+波次制（scope 来源、重叠判据转指 coordination §2、先登记全窗口、波次内**逐任务判档** `dispatch --key apply --tier <档>` 取参（池形态下每任务可异档）、轻核对、波次收口、legacy 回退、step 组序）；`:20-21` team 按波次窗口跨组发布（质疑 A2/DQ4=a）；`:37-50` 三模式表 auto 波次语义、失败重试改「暂停当前波」+依赖延后；`:52-60` 组收尾挂点（该组任务在波次收口全部验证通过并勾选后）；`:62-71` 干净窗口触发点=波次收口、压缩友好输出改「下一波」；范围：agent/skills/spec-apply/refs/execution.md；验证：`python3 -c "s=open('agent/skills/spec-apply/refs/execution.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '就绪窗口' in s and '波次' in s and 'DEPENDENCY-NOT-READY' in s;assert '组间串行' not in s;assert '组内并发派发' not in s;assert '干净窗口' in s"` 退出 0
- [x] 3.3 按 code-design ①T3 与质疑 A5 改 `agent/skills/spec-apply/refs/coordination.md`（model-pool 后基线 6383/余量 17 cp，等量压缩守 3800–6400；v4.1 基底上叠加）：§2 scope 来源=tasks.md `范围：`、`src=receipt` 中间态、`reason=DEPENDENCY-NOT-READY` 与状态机出口（不动 `tier` 字段语义）；§3 派发序「先脚本取就绪窗口→登记全窗口（含 tier=判档档）→派发」+ 波次收口步；§4 注入段第 3 条改「读 `agent=<你的 name>` 的条目」（行数不变，7–15 行，池自证第 0 条保持 model-pool 版）；§8 补窗口延后/回执已收/依赖未就绪/波次在途恢复行；§9「本波任务」；范围：agent/skills/spec-apply/refs/coordination.md；验证：`python3 -c "s=open('agent/skills/spec-apply/refs/coordination.md',encoding='utf-8').read();assert 3800<=len(s)<=6400,len(s);assert 'DEPENDENCY-NOT-READY' in s and 'src=receipt' in s and '就绪窗口' in s;assert 'coord-inject:start' in s and 'coord-inject:end' in s"` 退出 0，且 `awk '/coord-inject:start/,/coord-inject:end/' agent/skills/spec-apply/refs/coordination.md | wc -l` 在 7–15 行
- [x] 3.4 按 code-design ①T4 改 `agent/skills/spec-apply/refs/failure-modes.md`：更新任务失败行（真实失败重试一次→暂停当前波）；新增行：依赖未就绪延后（DQ3=d 判据：产出所属任务已勾选仍缺才转）、波次收口验证失败、`active+src=receipt` 恢复语义（先核对回填）、legacy tasks 回退、`!SCOPE`（含 invalid 变体）；`:18` 自检脚本行「当前组」→「就绪窗口」；范围：agent/skills/spec-apply/refs/failure-modes.md；验证：`python3 -c "s=open('agent/skills/spec-apply/refs/failure-modes.md',encoding='utf-8').read();assert len(s)<=8192;assert 'DEPENDENCY-NOT-READY' in s and 'src=receipt' in s and '!SCOPE' in s and '就绪窗口' in s;assert '当前组' not in s"` 退出 0

## 4. spec-plan / spec-workflow 口径

- [x] 4.1 按 code-design ①T7 与质疑 A6 改 `agent/skills/spec-plan/SKILL.md` §七②：组语义句改「审核/提交批次：step 按组序，auto 按写范围就绪窗口跨组并发、冲突延后」；任务行契约补 `；范围：<仓内相对路径,逗号分隔>`（禁 brace/glob/绝对路径、零写仓 `范围：无`）；等量压缩使渲染 ≤8192；范围：agent/skills/spec-plan/SKILL.md；验证：`python3 -c "import re;s=open('agent/skills/spec-plan/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);r=len(s)-len(fm)+343;assert r<=8192,r;assert '范围：' in s and '就绪窗口' in s"` 退出 0，且 `grep -c '组间串行\|组间严格串行' agent/skills/spec-plan/SKILL.md` = 0
- [x] 4.2 按 code-design ①T8 与质疑 A6 改 `agent/skills/spec-plan/refs/planning.md` `:68-74`：「组=审核/提交批次（step 按组序，auto 按就绪窗口跨组并发）」、组内「写范围不相交（且 `范围：` 不相交）」、任务行契约加 `范围：` 字段说明（scope 是就绪窗口唯一机械输入）、`:74` 单组任务数 ≤ parallelism（step 并发上限）；auto 由映射 parallelism 与在线上限共同约束；范围：agent/skills/spec-plan/refs/planning.md；验证：`python3 -c "s=open('agent/skills/spec-plan/refs/planning.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '范围：' in s and 'step' in s and 'auto' in s;assert '组间严格串行' not in s"` 退出 0
- [x] 4.3 按 code-design ①T5 与质疑 A5 改 `agent/skills/spec-workflow/SKILL.md` 五处：`:43` 速查、`:63` 恢复第 1 步读 `WINDOW`+`TASK`（legacy 为 `GROUP`）、`:65` 登记簿核对补 `active+src=receipt`=回执已收先核对回填再收口、`:68` 判段「从就绪窗口继续」、`:70` 摘要「就绪窗口/在途波」；范围：agent/skills/spec-workflow/SKILL.md；验证：`python3 -c "import re;s=open('agent/skills/spec-workflow/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert 'WINDOW' in s and '就绪窗口' in s;assert '最小编号未完成组' not in s"` 退出 0
- [x] 4.4 按 code-design ①T6 改 `agent/skills/spec-workflow/refs/failure-modes.md` `:13`：「再判就绪窗口/在途波」+ legacy tasks 回退组序说明；范围：agent/skills/spec-workflow/refs/failure-modes.md；验证：`grep -c '就绪窗口' agent/skills/spec-workflow/refs/failure-modes.md` ≥1，且 `grep -c '再判组' agent/skills/spec-workflow/refs/failure-modes.md` = 0、`python3 -c "assert len(open('agent/skills/spec-workflow/refs/failure-modes.md',encoding='utf-8').read())<=8192"` 退出 0

## 5. delta 与实现一致性核对

- [x] 5.1 核对 `specs/spec-apply/spec.md` delta（9 MODIFIED + 2 ADDED）与 G3 改后文档行为一致：Requirement 标题与主规格逐字一致、正文 ≤500、场景含 WHEN/THEN、措辞与 execution/coordination/failure-modes/SKILL 不漂移；不一致处修 delta；范围：openspec/changes/spec-apply-auto-concurrency/specs/spec-apply/；验证：`openspec validate spec-apply-auto-concurrency --strict` 退出 0，且 `python3 - <<'PY'\nimport re\ndelta=open('openspec/changes/spec-apply-auto-concurrency/specs/spec-apply/spec.md',encoding='utf-8').read()\nmain=open('openspec/specs/spec-apply/spec.md',encoding='utf-8').read()\ndt=[m for m in re.findall(r'^### Requirement: (.+)$',delta,re.M)]\nmt=set(re.findall(r'^### Requirement: (.+)$',main,re.M))\nadded=delta.split('## ADDED Requirements')[1] if '## ADDED Requirements' in delta else ''\nmod=[t for t in dt if t not in re.findall(r'^### Requirement: (.+)$',added,re.M)]\nassert all(t in mt for t in mod),[t for t in mod if t not in mt]\nprint('titles-ok')\nPY`
- [x] 5.2 核对另三 delta（spec-workflow/spec-self-check/spec-plan）与 G4 改后文档一致：标题逐字、场景名与实现措辞不漂移；spec-plan delta 的「分组间串行」场景保留原名但改写为 step 模式限定语义、新增「跨组就绪窗口并发」场景（质疑 A6 的 MODIFIED 保留场景名约束）；不一致处修 delta；范围：openspec/changes/spec-apply-auto-concurrency/specs/spec-workflow/,openspec/changes/spec-apply-auto-concurrency/specs/spec-self-check/,openspec/changes/spec-apply-auto-concurrency/specs/spec-plan/；验证：`openspec validate spec-apply-auto-concurrency --strict` 退出 0 且输出无 WARNING，且 `grep -c '跨组就绪窗口并发' openspec/changes/spec-apply-auto-concurrency/specs/spec-plan/spec.md` ≥1

## 6. 文档同步与收口回归

- [x] 6.1 按 code-design ①T17 改 `dsh/README.md`：`:158`/`:160` 入口覆盖表、`:168` 恢复摘要段（窗口输出与 legacy 回退）、`:190` 执行半程段（「auto 写范围就绪窗口跨组并发、波次收口；step 保持组序」），并扫同文件「当前组/组内/组间」相关句一并同步；范围：dsh/README.md；验证：`grep -c '就绪窗口' dsh/README.md` ≥2，且 `grep -c '组间串行' dsh/README.md` = 0、`grep -c '当前组' dsh/README.md` = 0
- [x] 6.2 全量术语一致性（含质疑 A9 放行 step 合法措辞）：确认 step 模式组序表述保留、旧组序叙事清除；范围：无；验证：`grep -rn '最小编号未完成组' agent/skills/ tools/spec-check/README.md dsh/README.md` 零命中（退出码 1），且 `grep -rn '组间串行\|组间严格串行' agent/skills/spec-apply/ agent/skills/spec-plan/ dsh/README.md` 零命中（step 模式文档外；退出码 1）
- [x] 6.3 长度门（DQ2=a）：spec-apply SKILL 渲染 ≤8192、execution.md ≤8192、coordination 3800≤len≤6400、spec-apply failure-modes ≤8192、spec-workflow SKILL 渲染 ≤8192、spec-workflow failure-modes ≤8192、spec-plan SKILL 渲染 ≤8192、planning.md ≤8192；范围：无；验证：`python3 -c "
import re
def rlen(p):
    s=open(p,encoding='utf-8').read();m=re.match(r'^---\n.*?\n---\n\n',s,re.S)
    return len(s)-len(m.group(0))+343 if m else len(s)
assert rlen('agent/skills/spec-apply/SKILL.md')<=8192
assert len(open('agent/skills/spec-apply/refs/execution.md',encoding='utf-8').read())<=8192
c=len(open('agent/skills/spec-apply/refs/coordination.md',encoding='utf-8').read());assert 3800<=c<=6400,c
assert len(open('agent/skills/spec-apply/refs/failure-modes.md',encoding='utf-8').read())<=8192
assert rlen('agent/skills/spec-workflow/SKILL.md')<=8192
assert len(open('agent/skills/spec-workflow/refs/failure-modes.md',encoding='utf-8').read())<=8192
assert rlen('agent/skills/spec-plan/SKILL.md')<=8192
assert len(open('agent/skills/spec-plan/refs/planning.md',encoding='utf-8').read())<=8192
print('lengths-ok')"` 退出 0
- [x] 6.4 全量回归：单测 + 规格校验 + git 洁净度；范围：无；验证：`node --test tools/spec-check/test 2>&1 | grep -E '^ℹ (fail|pass)'` 命中 fail 0，且 `openspec validate spec-apply-auto-concurrency --strict` 与 `openspec validate --all --strict` 均退出 0、`git diff --check` 退出 0
- [x] 6.5 行为冒烟（临时目录、零写仓）：构造 2 组、组间 scope 不相交的临时 tasks.md+progress.md（登记簿在 `/tmp/spec-flow/<冒烟名>/`），跑 `preflight-apply` 断言 `WINDOW` 同时含 `1.x` 与 `2.x`；构造跨组 scope 重叠断言后组任务 `DEFER` 含 `conflict=`；登记簿 active 断言 `WINDOW active=` 与在途 NEXT；范围：无；验证：冒烟脚本（node 或 bash）退出码 0 且断言全命中，`git status --porcelain` 无新增未跟踪文件（临时目录清理）

## 附录：执行期运行规则留痕

- **R1（2026-12-23，组 3）**：code-design 细节句与 decisions.md 拍板冲突时，**拍板（decisions.md）权威优先**——执行子代理上浮 `[决]` → lead 查证三工件（decisions/design/proposal）→ 裁决回送全部触达在途子代理（同实例续话）→ 落档副本同步修正。依据：decisions.md:42 DQ3=d 拍板（A3 反例否决 count>=2 口径）vs code-design ①T4/③3.1/④D5/⑥假设5 四处「count>=2 连续两轮」漂移；T3.4 上浮发现，T3.2/T3.3/T3.4 三实现均按拍板口径（grep 0 残留），code-design 四处已修、delta specs 查证干净。适用范围：本变更执行期及后续变更的同型工件内冲突。连锁面：specs/spec-apply delta（G5 5.1 按 DQ3=d 核对）、execution.md/coordination.md/failure-modes.md（已按拍板口径落地）、spec-plan/spec-workflow 文档（G4 无涉该口径）。

- **R2（2026-12-23，收尾核查裁定·用户）**：对照两个真实执行会话经验复核本变更，两处补强均落 `failure-modes.md`（余量充足、delta 不动——「范围来源仍是 tasks.md」语义自洽）：①**授权扩写 scope 回写**（新增处置行）——lead 授权扩写 MUST 同步回写 tasks.md `范围：`（追加路径+R 条目留痕）与登记行 `scope`，防后续波次窗口按旧 scope 重算漏判扩入文件与下窗任务重叠（双写风险；授权扩写在真实多仓变更执行中高频——单变更即有 16+ 文件越出原范围先例）；②**批量池外漂移暂停判据**（漂移处置行扩展）——同窗 ≥2 任务池外漂移（疑渠道并发满回退）先暂停本波剩余派发、核对渠道/改道该档 fallback 后统一重派，不逐个撞同一回退（并发窗口放大该概率）。维持拍板项：波次制 vs 流水线补派维持 Q2（A13 队头阻塞留痕、省时核查已复核）。

## 附录：沉淀回流清单（执行期工作流仓文件改动去向）

- 本变更执行期触达的全部仓文件（24 项 M）均为 tasks.md T1–T21 触达面内文件，**无一规划外文件**；全部改动**未提交**（auto 模式：待用户审核确认后一次提交）。
- 工作流仓自身（skills/脚本）改动即本变更目标产物：`agent/skills/spec-apply/`（SKILL+refs×4）、`agent/skills/spec-plan/`（SKILL+planning）、`agent/skills/spec-workflow/`（SKILL+failure-modes）、`tools/spec-check/`（lib+bin×2+test×4+README）、`dsh/README.md`——随本变更最终提交入库。
- 工件维护：`design.md`（执行环境块）、`tasks.md`（勾选+R1+本清单）、`code-design.md`（G1–G6 终形态+DQ3=d 漂移修正）、`specs/` 四 delta（G5 核对修正）——随本变更最终提交入库。
- `/tmp/spec-flow/spec-apply-auto-concurrency/`（登记簿 progress.md + routing.md 快照）为恢复凭据，易失不入库；`/tmp/smoke-autoconc-run.mjs` 为 6.5 复核脚本（易失、可删）。
