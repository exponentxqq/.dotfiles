# Tasks

> 组间严格串行、组内可并行；`## N.` 即执行审核批次。`<change>` = `harden-spec-dispatch-routing`。所有验证句均可在 dsh 容器内第三方复跑。

## 1. 派发参数入口（dispatch）

- [x] 1.1 实现 `bin/dispatch.mjs`：`--change/--snapshot/--key/--mapping/--no-mapping`，输出 `args=`/`prompt=`/`rule=`，`VERDICT ready|mismatch|unchecked`（0/1/2），报告 ≤ 12 行；`source=--model` 不做映射过期判定。验证：`node --test tools/spec-check/test/cli.dispatch.test.mjs` 全绿（5 用例）。
- [x] 1.2 更新 `lib/snapshot.mjs` 尾部两条契约行与 `tools/spec-check/README.md`：七入口、`dispatch` 章节与示例、行数上限补充。验证：`grep -c 'dispatch' tools/spec-check/README.md` ≥ 4；`node --test tools/spec-check/test/snapshot.test.mjs tools/spec-check/test/cli.route-check.test.mjs` 全绿。
- [x] 1.3 接入 `agent/skills/README.md` 与 `dsh/README.md`（七入口、`bin/dispatch.mjs` 行、每批 `dispatch` 取参、快照写入校验改 `dispatch`、派发参数根因段）。验证：`grep -c 'dispatch' agent/skills/README.md` ≥ 1；`grep -c 'bin/dispatch.mjs' dsh/README.md` ≥ 1；`grep -c 'dispatch --change' dsh/README.md` ≥ 2。

## 2. 技能派发契约

- [x] 2.1 `spec-apply/SKILL.md`：批次循环与 §五改为 `dispatch` 取参、`args=` 原样传、压缩后首轮重跑。验证：`grep -c 'dispatch' agent/skills/spec-apply/SKILL.md` ≥ 2；`grep -c '压缩后首轮必须重跑' agent/skills/spec-apply/SKILL.md` ≥ 1。
- [x] 2.2 `refs/routing.md`：派发必填=唯一取参方式 + 主会话参数核对 + ACK 只写实际模型 + 压缩属异常；每批与快照生成校验改 `dispatch`。验证：`grep -c 'dispatch' agent/skills/spec-apply/refs/routing.md` ≥ 3；`grep -c 'ROUTE-ACK model=<其系统提示实际模型>' agent/skills/spec-apply/refs/routing.md` ≥ 1。
- [x] 2.3 `refs/coordination.md` §3/§4：注入段 ACK 只写实际模型、不得抄期望值；§3 派发参数来自 `dispatch`。验证：`grep -c 'dispatch --change' agent/skills/spec-apply/refs/coordination.md` ≥ 1；`grep -c '不要\*\*抄' agent/skills/spec-apply/refs/coordination.md` ≥ 1。
- [x] 2.4 `refs/execution.md` 新增「派发参数核对」、回执首行口径；`refs/failure-modes.md` 新增缺参行、快照校验改 `dispatch`。验证：`grep -c '派发参数核对' agent/skills/spec-apply/refs/execution.md` ≥ 1；`grep -c '静默继承主会话' agent/skills/spec-apply/refs/failure-modes.md` ≥ 1。
- [x] 2.5 交叉核对：技能文本与两份 delta 的 Requirement/Scenario 逐句一致（无「提示预填模型」「每批只跑 route-check --snapshot」残留）。验证：`grep -rn '提示.*model=glm\|每批只跑 `route-check`' agent/skills/spec-apply dsh/README.md | wc -l` = 0。

## 3. 规格与验证

- [x] 3.1 写 `specs/spec-apply/spec.md` 与 `specs/spec-self-check/spec.md` 的 MODIFIED delta，Requirement 标题与主规格逐字一致。验证：`openspec validate harden-spec-dispatch-routing --strict` 退出 0。
- [x] 3.2 全量回归：`node --test tools/spec-check/test` 全绿；`openspec validate --all --strict` 通过。验证：`node --test tools/spec-check/test 2>&1 | grep -E '^ℹ fail 0'`；`openspec validate --all --strict 2>&1 | grep -c 'passed'` ≥ 1。
- [x] 3.3 真实快照演练（只读）：`node tools/spec-check/bin/dispatch.mjs --change batch-2-entrypoint` 退出 0、≤ 12 行、`args=` 与快照 `apply` 一致。验证：`node tools/spec-check/bin/dispatch.mjs --change batch-2-entrypoint | grep -E '^(args=|VERDICT)'` 输出两行且与快照 `apply` 一致（快照已清理时以测试夹具复跑）。
- [x] 3.5 修复 `.gitignore`：`bin` 规则误伤 `tools/spec-check/bin/`（上一变更 6 入口未入库），加 `!tools/spec-check/bin/`；确认 7 个入口均可入库。验证：`git check-ignore -q tools/spec-check/bin/route-check.mjs` 退出 1；`git add -n tools/spec-check/bin | wc -l` = 7。
- [x] 3.4 工作区纪律：`git diff --check` 干净；既有 4 个基线脏文件未被触碰。验证：`git diff --check` 退出 0；`git status --porcelain | grep -cE 'dsh/profiles/web/(cordis.patch.yml|package.json|pnpm-lock.yaml)|opencode/opencode.jsonc'` = 4（仍为基线态，不变更）。
