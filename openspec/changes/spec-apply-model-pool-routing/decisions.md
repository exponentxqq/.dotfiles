# decisions.md · spec-apply-model-pool-routing（串行 1.5 收敛留痕）

> 输入：`explore.md` 待决节 Q1–Q7。设计树：Q1 判档主体 →（Q6 留痕字段、Q7 判据形态）；Q2 档位集合 →（Q3 池值）；Q4 在途变更关系（独立）；Q5 --model 语义（独立，答复带新规则需追问 Q5b）。收敛载体：ask_user_question 分轮（≤5 问/轮，附推荐）。

## 设计树

```
Q1 判档主体 ──┬─▶ Q6 tier 留痕字段
              └─▶ Q7 判据形态
Q2 档位集合 ──▶ Q3 初始池值
Q4 与在途变更 auto-concurrency 关系
Q5 --model 覆盖语义 ─▶ Q5b（新）「当前模型在池中即通过」的适用核对点
```

## 第一轮（2026-12-22）

| # | 问题 | 答复 | 状态 |
| --- | --- | --- | --- |
| Q1 | 判档主体 | **主会话按判据表判**（dispatch 保持纯解析角色，判据表落 spec-apply refs/routing.md 唯一权威源） | 已决 |
| Q2 | 档位集合 | **三档 light/standard/heavy + 默认 standard + 拿不准升一档**；档名固定集合、允许配置子集 | 已决 |
| Q4 | 与在途变更关系 | **独立落档、执行顺序接续时定**：本变更任务以当前主工作区为基线、任务行用内容锚不锁行号；工件如实列重叠清单与「后执行者按核对纪律处置漂移」；delta 撞点（登记簿 v4）按当前主规格写 | 已决 |
| Q5 | --model 覆盖语义 | **整池扁平**（`--model apply=<p/m>` 快照压回单路由形态，全部任务同模型）。**用户补充新规则**：「路由自检时，只要当前模型在池子中，就算通过」——适用核对点待追问（→Q5b） | 部分已决，余 Q5b |

## 第二轮（2026-12-22）

| # | 问题 | 答复 | 状态 |
| --- | --- | --- | --- |
| Q5b | 「当前模型在池中即通过」适用点 | **全部核对点统一放宽**：池 = apply 键合格模型集合（各档主路由 ∪ 各档 fallback）。① ROUTE-ACK 自证按池成员判定（实际模型 ∈ 池即 ACK 通过、照实自报，非本档模型仅留痕不重派）；② dispatch 快照-映射 STALE 比对按池成员判定（快照路由 ∈ 池不算过期，覆盖三档回退后状态）。派发参数必显式红线与主会话参数核对保留（堵静默继承）；`--model` 扁平时池退化为该单路由 | 已决 |
| Q3 | 初始池值 | **旗舰/主力/轻量三档**：heavy = zai-coding-cn/glm-5.4（fallback deepseek-official/deepseek-flash）；standard = opencode-go/deepseek-v4.1-flash（fallback zai-coding-cn/glm-5.3-flash）；light = zai-coding-cn/glm-5.3-flash（fallback opencode-go/deepseek-v4.1-flash）。全部已在 profile 白名单内（route-check 已核对）；值随时可改 yaml | 已决 |
| Q6 | tier 留痕字段 | **登记行加 `tier=` 字段**（v4→v4.1）：池形态派发必带、与 `route=` 并列；旧行无 tier 不阻断（legacy 放行） | 已决 |
| Q7 | 判据形态 | **正向判据表（配方）**：三段可观察谓词 + 拿不准升一档，落 refs/routing.md 唯一权威源；判档输入 = 任务原文 + design 组段 + 触达面 + 验证句 | 已决 |

## 收敛结论

前沿为空，全部待决项已决。关键语义汇总：

1. **池 schema**：`apply.pool.{light,standard,heavy}`（档名固定集合、允许子集、每档 provider/model/fallback；与单路由旧形态互斥；pool 仅允许 apply 键）。
2. **判档**：主会话派发前按正向判据表逐任务判档（默认 standard、拿不准升一档），判据表落 spec-apply refs/routing.md 权威源。
3. **派发**：`dispatch --key apply --tier <档>` 取参（池快照下 tier 必填，非池快照传 tier 报错）；提示写 `路由键：apply/<档>` 不写期望模型。
4. **池成员判定（用户核心补充）**：一切「实际路由 vs 期望路由」核对点（ROUTE-ACK 自证、STALE 比对）以 ∈ 池为通过判据；派发参数必显式红线保留；`--model apply=<p/m>` 整池扁平（池退化为单路由）。
5. **登记簿 v4.1**：行新增 `tier=` 字段。
6. **与在途变更 auto-concurrency**：独立落档，任务以当前主工作区为基线、内容锚不锁行号，工件列重叠清单与漂移处置口径；执行顺序接续时用户定。
7. **兼容**：单路由形态行为完全不变；池映射+旧快照 → 提示重建；白名单核对覆盖全池。
