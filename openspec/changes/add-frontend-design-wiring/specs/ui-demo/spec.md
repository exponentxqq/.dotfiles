# Spec Delta

## ADDED Requirements

### Requirement: 设计规范接线

命中界面演示后，写页前 SHALL 先加载 skill `frontend-design`，按其两遍法产出紧凑 token 设计计划并对照其「AI 生成页面 tell」清单复查修订；计划定稿后才 SHALL 取用 HTML 骨架。L1/L2 SHALL 用一份计划；L3 SHALL 为每个方向各出一份独立计划，不得只换主色。设计建议与演示契约冲突时 SHALL 以演示契约为准；frontend-design 不可用 SHALL 按默认骨架出页并在确认留痕声明「设计规范缺失」，SHALL NOT 阻断演示。

#### Scenario: 写页前先产出设计计划

- **WHEN** 界面演示判定命中并准备写页
- **THEN** 先加载 frontend-design 产出 token 计划并对照反 tell 清单复查，计划定稿后才取骨架

#### Scenario: L3 每方向独立计划

- **WHEN** 产出 L3 的 2–3 个方向
- **THEN** 每个方向各有一份独立设计计划（色 / 字 / 布局），不得只换主色

#### Scenario: 设计建议与演示契约冲突

- **WHEN** frontend-design 的建议与零外部请求、≤50 行 JS 或单文件上限冲突
- **THEN** 以演示契约为准，并在计划中记录裁决（如 webfont → 系统字体栈）

#### Scenario: frontend-design 不可用降级

- **WHEN** frontend-design 未安装、被 session-tool-toggle 关闭或按名加载失败
- **THEN** 按默认骨架出页并在确认留痕声明「设计规范缺失」，不阻断、不宣称已套用

## MODIFIED Requirements

### Requirement: ui-demo 入口与资源预算

ui-demo SHALL 以目录 bundle `agent/skills/ui-demo/` 提供，frontmatter 恰含 `name` 与 `description` 两键；description SHALL ≤400 字符、以 `Use when` 开头、含中文场景词与三个入口名（openspec explore/propose、/plan、spec-plan）、不含流程概述。判定表 SHALL 置于正文前 2 000 字符内；HTML 骨架与分档元素清单 SHALL 外移 `refs/html-recipe.md` 按需读取，设计接线细则 SHALL 外移 `refs/design-wiring.md` 按需读取；入口 ≤6 000 字符、各资源 ≤7 000 字符（硬线 8 192）。

#### Scenario: 入口单次加载完整

- **WHEN** skill 加载进会话
- **THEN** 正文无裁剪标记，判定表完整可见

#### Scenario: 重参考按需读取

- **WHEN** 进入写演示页环节
- **THEN** 先读 refs/design-wiring.md 产出设计计划，再读 refs/html-recipe.md 获得骨架与元素清单，读到的与正文同等权威

#### Scenario: 判定表前置

- **WHEN** 正文生成完毕
- **THEN** C1 首次出现位置 < 2 000 字符（可机械断言）
