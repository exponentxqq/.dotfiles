# add-frontend-design-wiring · 收敛留痕（阶段 1.5 · grill-me）

## 设计树

```
D1 细则承载位置与预算 ──┬─→ D2 spec delta 形态 ──┬─→ D4 L3 互动 spec 表述深度
                        └────────────────────────┘
D3 降级强度（独立）
```

- 前沿轮 1：D1、D3（D2/D4 被 D1 阻塞）
- 前沿轮 2：D2、D4（D1 落定解锁；D4 与 D2 答案正交）
- 收敛：四节点全部落定，前沿为空。

## 轮次问答

### 第 1 轮（2026-12-07 · ask_user_question 2 问）

| 问题 | 选项 | 用户答复 | 仍待决 |
| --- | --- | --- | --- |
| Q1 接线细则承载位置（三文件预算 5565/6000、6993/7000 均近顶） | A 新建 refs/design-wiring.md ／ B 压缩 SKILL.md 写正文 ／ C 并入 html-recipe.md | **A（接受推荐）** | 否 |
| Q2 frontend-design 不可用时降级强度 | A 降级出页+留痕「设计规范缺失」不阻断 ／ B 阻断待修复 | **A（接受推荐）** | 否 |

### 第 2 轮（2026-12-07 · ask_user_question 2 问）

| 问题 | 选项 | 用户答复 | 仍待决 |
| --- | --- | --- | --- |
| Q3 spec delta 形态 | A ADDED「设计规范接线」requirement + MODIFIED「入口与资源预算」 ／ B 并入既有 requirement | **A（接受推荐）** | 否 |
| Q4 L3 互动 spec 表述深度 | A spec 写原则、细则进 refs ／ B spec 写全细则 | **A（接受推荐）** | 否 |

## 裁定依据与结论

1. **D1 = 新建 `refs/design-wiring.md` 承载接线细则**（五要素：触发时机 / token 设计计划流程 / 分级互动 / 裁决规则 / 降级路径）。依据：SKILL.md 余 435、html-recipe 余 7 code points 放不下细则；独立预算 7000 与既有「重参考外移」模式一致（spec 第 5 条先例）；html-recipe 职责是页面形状，与美学选择分开。SKILL.md 只加最小接线（核心原则 1 行 + 按需读取节）；html-recipe 施工顺序引用新文件。
2. **D3 = 降级出页 + 留痕**。frontend-design 不可用（未装 / session-tool-toggle 关闭 / 名称解析失败）→ 按 html-recipe 默认骨架出页，留痕声明「设计规范缺失」证据缺口，不阻断演示产出；与 chrome-shared MCP 不可用降级同构（如实声明缺口而非伪装通过）。
3. **D2 = spec delta 新增独立 requirement「设计规范接线」+ MODIFIED「ui-demo 入口与资源预算」**（refs 清单 +design-wiring.md）。能力边界清晰、归档合并直白。
4. **D4 = spec 只写原则（每方向独立设计计划等），细则进 refs**。frontend-design（外部 skill）升级改措辞不动 spec；符合「唯一权威源 + refs 承载细则」分层。

## 收敛结论

- 前沿为空，四决策全部落定，无静默假设。
- 未答项：无。
- 共识方案：方案 A（三文件分层接线 + 新 refs 承载细则）+ 上述四项裁定，进入阶段 1.7 代码设计。
