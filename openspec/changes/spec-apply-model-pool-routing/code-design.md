# spec-apply-model-pool-routing 代码设计（阶段 1.7）

> **设计线自证**：路由键=design，路由值=deepseek-official/deepseek-flash；系统提示实际模型=deepseek-flash；**ROUTE-ACK model=deepseek-flash**（与路由值一致）。
> **栈识别**：触达面 = skill markdown 文档（spec-apply / spec-workflow）+ 零依赖 Node ESM 脚本 + YAML 映射配置 + OpenSpec delta → writer skill = **`writing-skills`**（已加载；TDD 纪律、配方非禁令、判据可观察谓词化、token/长度纪律为本次设计硬约束）。脚本半沿用 `tools/spec-check` 既有模式：零依赖（不引 YAML 库，手写解析）、行式有界报告、未知形状即 `ParseError`、exit 0/1/2 与 `VERDICT` 契约、`node --test` 测试面。
> **输入**：需求原文；`explore.md`、`decisions.md` 逐字读全；**不推翻 decisions.md 任何结论**，本设计只细化代码级落点。
> **所属仓**：全部触达文件均属 **dotfiles 根仓**（`/home/xuqinqin/develop/dotfiles`）；无子仓、无应用代码。
> **基线实测（2026-12-22）**：skill 长度 cp：spec-apply SKILL 4389（渲染 4507）/ routing 4848 / coordination **6332**（硬界 6400，净空 68）/ execution **8262（已超 8192 硬界）** / failure-modes 3423 / spec-workflow SKILL 7225（渲染 7350）。`node --test tools/spec-check/test` 基线 **79 tests / 78 pass / 1 fail**：既有失败为 `cli.route-check.test.mjs:30` 断言映射中已不存在的 `provider=zcode-plan keys=`（历史漂移，与本需求无关；本变更 T10 顺手把该断言改成池形态 provider 断言，不掩盖其来源）。

---

## ① 触达面清单

> 条目编号 F1–F26 供 ②③⑤ 引用。**全部落 dotfiles 根仓**。F25、F26 为新建（落档阶段生成），其余为既有文件改动。
> 相对 explore 触达表新增两文件：**F9 `dsh/README.md`**（活文档正面写有快照键清单、`--model` 语义与执行键路由，必须同步否则双源漂移）与 **F23 `agent/skills/spec-apply/refs/failure-modes.md`**（其 `dispatch --key apply` 行在池形态会缺 `--tier` 而 exit 2，必须补失败处置）；均为文档一致性与失败路径闭环，不扩大需求范围。

| ID | 文件（所属仓） | 改动意图 | 关键改动点 | 长度/规模约束 |
| --- | --- | --- | --- | --- |
| F1 | `tools/spec-check/lib/mapping.mjs`（dotfiles 根仓） | 映射解析支持 `apply.pool` 池形态（手写解析零依赖） | 导出 `TIERS`/`DEFAULT_TIER`/`isPoolRoute`/`configuredTiers`/`poolMemberSet`；`normalizeRoute` 增加 `allowPool`（仅 `apply` 键）与 pool 互斥/固定档名/非空子集/每档路由校验；`readBlockRoute` 增加 `pool` 块分支 + 新增 `readPoolBlock`；扁平形态解析结果与报错逐字不变 | 不引入依赖；未知形状一律 `ParseError`（带 file/line）；`parseMapping` 返回形状兼容 |
| F2 | `tools/spec-check/lib/snapshot.mjs`（dotfiles 根仓） | 快照池键派生、解析、写入与历史 | `SNAPSHOT_ROUTE_KEYS` 扩为扁平+池固定键；`isPoolSnapshot`/`snapshotPoolTiers`/`describeApplyRoutes`/`tierSnapshotKeys` 导出；`deriveSnapshotRoutes` 池形态写 `apply_<档>`/`apply_<档>_fallback`、`--model apply=` 扁平回 `apply`/`apply_fallback=none`；`parseSnapshot` 仅认固定池键并对未知 `apply_*` 记 `problems`；`writeSnapshot` 动态序列化、拒绝混合形态、history 逐键 + 形态切换摘要、自证契约 footer 更新 | 扁平输出逐字兼容；越界/非法仍 exit 2（`pathError`）；池键与扁平键不并存 |
| F3 | `tools/spec-check/lib/routes.mjs`（dotfiles 根仓） | 路由项展开池候选、快照 canonical 映射、白名单核对覆盖全池 | `SNAPSHOT_KEY_TO_ROUTE` 扩池键→canonical `apply.<档>`/`apply.<档>.fallback`；`buildRouteItems` 对池形态逐档展开 primary/fallback，`--model apply=` 整池扁平只产单条 `apply`（source=`--model`、无 fallback）；快照覆盖逐 canonical 去重；`checkRoutes`/`parseAuthorizedSurface`/`imageCapability` 算法不变 | 零依赖；`--model` 扁平项 key=`apply` |
| F4 | `tools/spec-check/bin/dispatch.mjs`（dotfiles 根仓） | 派发取参支持池档与池成员过期判定 | 新增 `--tier <档>`（values）；形状判定（池快照/扁平快照）+ 必填/禁用错误（exit 2）；池快照按 `apply_<档>` 取参、缺键 exit 1；池快照拒绝直接 `--key apply_<档>`；STALE 改池成员判定 + 形态切换判定（矩阵见 ③3.5）；输出首行加 `tier=`、prompt 路由键 `apply/<档>`；扁平快照输出逐字不变 | `MAX_LINES=12` 不变；退出码 0/1/2 与 VERDICT 不变 |
| F5 | `tools/spec-check/bin/preflight-apply.mjs`（dotfiles 根仓） | 写快照/只读报告接池形态 | `--write-snapshot` 走新 `deriveSnapshotRoutes`（池映射写池键；`--model apply=` 扁平）；白名单核对循环自动覆盖池键（键名带 `apply_<档>`）；`snapshot=present` 行用 `describeApplyRoutes`（池显 `apply=pool(<档列表>)`）；`--model` 帮助文案补扁平语义；`loadMapping()` 仍读默认路径 | 报告 ≤25 行；默认只读边界不变；退出码/VERDICT 不变 |
| F6 | `tools/spec-check/bin/recover.mjs`（dotfiles 根仓） | 恢复摘要写快照/快照报告接池形态 | 同 F5 的 `--write-snapshot` 与 `snapshot=present` 调用点；`SEGMENT`、当前组、登记簿读取、git 事实逻辑不变；帮助文案同步 | 报告 ≤35 行且 ≤6KB |
| F7 | `tools/spec-check/bin/route-check.mjs`（dotfiles 根仓） | 池全量核对与查询面 | `--model apply=` 扁平覆盖：池键只出单条 `key=apply src=--model fallback=none`；池映射默认逐档输出 `key=apply.<档> route=… fallback=… fb=…`；`--print-providers` 自动含池 provider；`--snapshot` 池快照 covered 按 canonical 计数；`--image-key` 支持 `apply.<档>`（池形态下 `--image-key apply` 报 ArgsError exit 2）；帮助文案同步 | 报告 ≤20 行；退出码/VERDICT 不变 |
| F8 | `dsh/spec-workflow.yaml`（dotfiles 根仓） | `apply` 键池化 + 头部策略注释 | `models.apply` 由单路由改 `pool.{light,standard,heavy}`（值按 decisions.md 第二轮 Q3，含各档 fallback）；头注释补池形态判档策略与「判据表唯一权威源 = spec-apply refs/routing.md」指针；其余键/engine/parallelism 不动 | 文件本身不写判据细则（防双源）；形状必须被 F1 解析器接受 |
| F9 | `dsh/README.md`（dotfiles 根仓） | 活文档路由与快照口径同步 | 入口覆盖表/快照写入/派发命令补 `[--tier <档>]` 与池形态；阶段模型路由节 `apply` 行注池形态与判档；`--model apply=` 注整池扁平；压缩持久段快照键清单改扁平/池两种、自证改池成员判定；白名单段注覆盖全池 | 无长度红线；不重复具体模型值（值以 YAML 为准） |
| F10 | `tools/spec-check/README.md`（dotfiles 根仓） | 工具契约文档 | 快速开始/覆盖表/混合路由授权/快照/派发参数节补：池 schema 可执行样例（不举例具体模型）、`--tier` 必填与禁用、池成员 STALE、扁平快照行为、`apply=pool(...)` 摘要、`--image-key apply.<档>` | 不写死模型值；命令与退出码契约写明 |
| F11 | `tools/spec-check/test/mapping.test.mjs`（dotfiles 根仓） | 池解析单测 + 真实文件守卫 | 新增：块状/内联 pool、子集、tier fallback、未知档名、pool 与扁平字段互斥、非 apply 键 pool、空 pool、tier 缺 provider/model、重复 tier 均报错；真实守卫改断言 apply 为池形态且各档路由 token 合法、其余 7 键仍扁平 | `node --test` 全绿 |
| F12 | `tools/spec-check/test/snapshot.test.mjs`（dotfiles 根仓） | 快照池形态单测 | 新增：池派生（含仅部分档）、`--model apply=` 扁平、`apply_<档>` 写读往返、逐键 history、根形态切换 `form pool -> flat` 记录、未知 `apply_ultra` 记 problems、混合形态写入拒绝；既有扁平用例保留 | 全绿 |
| F13 | `tools/spec-check/test/routes.test.mjs`（dotfiles 根仓） | 路由项池展开单测 | 新增：池展开各档 primary/fallback、快照池键覆盖 canonical、`--model apply=` 扁平只出单条、池档缺白名单被 `checkRoutes` 判 `static=bad` | 全绿 |
| F14 | `tools/spec-check/test/cli.dispatch.test.mjs`（dotfiles 根仓） | dispatch CLI 池用例 | fixture 改由真实池映射派生池快照；新增：三档取参 + `tier=` + `路由键=apply/<档>` + ≤12 行；缺 tier/非法 tier/非池传 tier/非 apply 传 tier/直接 `--key apply_<档>` 均 exit 2；未配置档缺键 exit 1；池成员 STALE 矩阵（池内任意成员 ready、池外 mismatch、旧扁平 source=mapping mismatch、扁平 source=--model ready）；`--model` 扁平快照无 tier ready；池 inherit ready；用临时扁平映射 + `--mapping` 保留扁平旧行为回归 | 全绿 |
| F15 | `tools/spec-check/test/cli.route-check.test.mjs`（dotfiles 根仓） | route-check CLI 池用例 + 修既有漂移 | `authorizedSurface` helper 展开池各档；`--print-providers` 断言改池形态 provider keys；新增：池映射静态核对含 `apply.<档>` 全绿、`--model apply=` 扁平只出 `key=apply src=--model`、缺池档白名单 → mismatch、`--snapshot` 池快照 covered=8、`--image-key apply.heavy` 可用、`--image-key apply` 池形态 exit 2 | 全绿（含修掉既有 `provider=zcode-plan` 失败断言） |
| F16 | `tools/spec-check/test/cli.preflight-apply.test.mjs`（dotfiles 根仓） | preflight-apply 池用例 | 快照键断言改池六键（`apply_<档>`/`apply_<档>_fallback`）+ vision/verify/engine/parallelism/source/written，并断言无 `- apply=` 扁平行；新增：`--model apply=<p/m>` 写扁平快照（`apply=`、`apply_fallback=none`、无池键）、只读 `snapshot=present ... apply=pool(light,standard,heavy)` | 全绿且行数 ≤25 |
| F17 | `tools/spec-check/test/cli.recover.test.mjs`（dotfiles 根仓） | recover 池用例 | 快照断言由 `- apply=…` 改池键；`--model apply=` 扁平化后的 history 断言改 `form pool -> flat` 与扁平 `- apply=zai/glm-5.3-flash`；新增只读池摘要断言；既有 legacy/segments ≤35 行/≤6KB 保留 | 全绿 |
| F18 | `tools/spec-check/test/integration.test.mjs`（dotfiles 根仓） | 集成演练适配池快照 | `route-check --snapshot` 断言 `covered=8`（3 档×2 + vision + verify）；其余流程断言保留；如执行时在途变更 auto-concurrency 已落地，保留其 WINDOW/TASK 断言并只改本集成测试与池相关断言 | 全绿、/tmp 清理、零写仓 |
| F19 | `agent/skills/spec-apply/refs/routing.md`（dotfiles 根仓） | 执行侧路由唯一权威源（判据表落点） | schema 段写 `apply` 两形态与 pool 约束；新增「复杂度判档判据表（唯一权威源）」正向配方（判档输入、heavy/light/standard 可观察谓词、默认 standard、拿不准升一档、池缺档取档规则）；快照段补池键与 `--model` 扁平；派发段补 `--tier` 与提示路由键 `apply/<档>`；自证段改池成员判定（非本档留痕不重派）；回退按档；白名单段覆盖全池；不例举具体模型值 | ≤8192 cp；单一权威源（SKILL/README 只指路） |
| F20 | `agent/skills/spec-apply/SKILL.md`（dotfiles 根仓） | 入口摘要与指针 | §三骨架派发行补池形态 `--tier <档>`（先判档见 routing.md）；§五摘要补池形态一句与 `apply/<档>`/`tier=` 指针；不复制判据表；其余红线与指针保持 | 渲染 ≤8192 cp（现 4507，余量充足） |
| F21 | `agent/skills/spec-apply/refs/coordination.md`（dotfiles 根仓） | 登记簿 v4.1 与注入段 | §2 字段表增 `tier`（`light\|standard\|heavy`；池形态派发必填、与 `route=` 并列；旧行缺不阻断）与 `reason` 增 `POOL-MEMBER actual=<模型>`；§3 派发序加判档/`--tier` 取参与登记 `tier=`；§4 注入段第 0 条改路由键 `apply/<档>` 映射与池成员自证（保持 7–15 行、单行条数不变）；§10 grep 常量补 `tier=`/`apply/<`；做等量压缩守 3800–6400 cp | **现 6332 / 上限 6400，净增空间 68 cp**：须在本文件内净压缩等量字符 |
| F22 | `agent/skills/spec-apply/refs/execution.md`（dotfiles 根仓） | 两引擎派发、台账与留痕措辞同步 | subagent 派发命令补 `[--tier <档>]` 与提示路由键；登记簿字段清单补 `tier`（池形态必填）；回执格式/team 任务卡/路由核对/派发参数核对/压缩友好「下一批」行补池键与 `tier` 语义；**顺手净压缩至 ≤8192 cp**（当前 8262 已越界，新增内容用等量压缩换入） | **≤8192 cp 硬界** |
| F23 | `agent/skills/spec-apply/refs/failure-modes.md`（dotfiles 根仓） | 池形态失败路径表 | 新增/改写行：dispatch `--tier` 缺/错/禁用 → 按提示重发；`!STALE mapping=pool`（池外路由/旧扁平快照）→ 重建快照；`ROUTE-MISSING key=apply_<档>`；池外 `ROUTE-MISMATCH` 停手 vs 池内非本档 `POOL-MEMBER` 留痕不重派；白名单回退按档；mismatch 行命令带 `--tier` | ≤8192 cp |
| F24 | `agent/skills/spec-workflow/SKILL.md`（dotfiles 根仓） | 编排层路由口径注记 | §九映射段补一句：`apply` 支持池形态 `pool.{light,standard,heavy}`（由 spec-apply 逐任务判档消费；快照池键 `apply_<档>`；`--model apply=` 整池扁平；schema 与判据见 spec-apply refs/routing.md） | 渲染 ≤8192 cp（现 7350） |
| F25 | `openspec/changes/spec-apply-model-pool-routing/specs/spec-apply/spec.md`（dotfiles 根仓，**新建**） | spec-apply capability delta | MODIFIED：执行侧模型路由（两引擎适用）、执行期路由快照、执行派发的显式路由与子代理自证、登记簿 v4 路由审计与漂移处置、执行路由资料的按需加载；标题与主规格逐字一致；新场景覆盖池判档派发、逐档回退、池键快照、池成员 ACK/池外停手、v4.1 `tier=`、池形态每批判档取参 | `openspec validate <change> --strict` exit 0 无 WARNING |
| F26 | `openspec/changes/spec-apply-model-pool-routing/specs/spec-self-check/spec.md`（dotfiles 根仓，**新建**） | spec-self-check capability delta | MODIFIED：分步自检入口（dispatch `--tier` 契约）、混合路由授权（池全量核对/`--model` 扁平/`--image-key apply.<档>`）、恢复摘要与当前组提取（池快照摘要 `apply=pool(...)`）、快照生成与只读边界（池键派生/形态互斥/flatten）；标题与主规格逐字一致 | 同上 |

**不做（非触达）**：`dsh/profiles/web/cordis.patch.yml`（池值全部已在 `allowedModels`，见 ⑥A1）；`tools/spec-check/lib/registry.mjs`（`tier` 是通用 `key=value` 字段，现有解析器自动保留，无需改代码）；`agent/skills/spec-plan/**`（规划键不池化）；`agent/skills/spec-done/**`（verify 不池化）；`dsh/commands/*.md`（`--model apply=` 语法不变）；`tools/spec-check/lib/artifacts.mjs`（本变更不碰 tasks 契约）；任何 `openspec/specs/` 主规格（归档时同步）。

---

## ② 证据锚

| 模块 | 证据（file:line） | 代码/文本事实 |
| --- | --- | --- |
| F1 | `tools/spec-check/lib/mapping.mjs:149-184` | `normalizeRoute` 只接受 `provider/model/fallback`，未知字段即 `ParseError`（`:153-157`） |
| F1 | `tools/spec-check/lib/mapping.mjs:186-221` | `readBlockRoute` 只解析 `provider/model/fallback` 三字段，嵌套块支持仅 fallback（`:201-211`） |
| F1 | `tools/spec-check/lib/mapping.mjs:227-275` | `parseMapping` 的 `models` 循环用内联 flow / 块状两分支、重复键报错 |
| F2 | `tools/spec-check/lib/snapshot.mjs:6` | `SNAPSHOT_ROUTE_KEYS = ['apply', 'apply_fallback', 'vision', 'verify']`（静态白名单，解析/写入共用） |
| F2 | `tools/spec-check/lib/snapshot.mjs:27-37` | `deriveSnapshotRoutes` 固定返回 4 键，fallback 取 `mapping.models.get('apply')?.fallback` |
| F2 | `tools/spec-check/lib/snapshot.mjs:56-91` | `parseSnapshot` 只认 `SNAPSHOT_ROUTE_KEYS`；未知键静默忽略；非法路由入 `problems` |
| F2 | `tools/spec-check/lib/snapshot.mjs:115-153` | `writeSnapshot` 固定 4 键序列化（`:139-142`）、history 仅做逐键 before/after（`:128-134`）、footer 自证契约（`:145-146`） |
| F3 | `tools/spec-check/lib/routes.mjs:6-11` | `SNAPSHOT_KEY_TO_ROUTE` 静态 4 键→canonical |
| F3 | `tools/spec-check/lib/routes.mjs:25-70` | `buildRouteItems` 假定每个映射值有 `.fallback`，逐键产 primary/fallback 项（池形态会缺 `.provider`） |
| F3 | `tools/spec-check/lib/routes.mjs:76-92` | `checkRoutes` 逐项判 `static/auth`；`--model` 覆盖只换 primary 仍带映射 fallback |
| F4 | `tools/spec-check/bin/dispatch.mjs:28-31` | 参数面只有 `no-mapping` flag 与 `change/snapshot/key/mapping` values，尚无 `tier` |
| F4 | `tools/spec-check/bin/dispatch.mjs:74-81` | `inherit/none` 分支输出 `args={}` 且不输出 prompt 行 |
| F4 | `tools/spec-check/bin/dispatch.mjs:88-101` | STALE 直接取 `mapping.models.get('apply')?.fallback` 与 `mapping.models.get(key)` 的 `.provider/.model`（池形态 undefined） |
| F4 | `tools/spec-check/bin/dispatch.mjs:103-106` | `args=`、`prompt=路由键=apply｜快照=…`、rule 行输出契约 |
| F5 | `tools/spec-check/bin/preflight-apply.mjs:151-173` | `--write-snapshot` 走 `deriveSnapshotRoutes` + `writeSnapshot`，白名单逐键值核对（对象键遍历天然可扩池键） |
| F5 | `tools/spec-check/bin/preflight-apply.mjs:183` | `snapshot=present` 行写死取 `snapshot.routes.get('apply')`（池形态将显示 `?`） |
| F6 | `tools/spec-check/bin/recover.mjs:100-121` | `--write-snapshot` 同 preflight；`source` 由 `overrides.size` 决定 |
| F6 | `tools/spec-check/bin/recover.mjs:130` | `snapshot=present` 行同样写死 `apply=` |
| F7 | `tools/spec-check/bin/route-check.mjs:44-52` | `--model` 覆盖按 `mapping.models` 键校验；`parseModelOverride` 只有一个 `=` |
| F7 | `tools/spec-check/bin/route-check.mjs:71-88` | `buildRouteItems` 后 `--print-providers` 遍历 item 收集 provider→keys |
| F7 | `tools/spec-check/bin/route-check.mjs:112-128` | 报告逐 `mapping.models.keys()` 找 `key` 与 `key.fallback` 两条结果输出（池形态需逐档） |
| F7 | `tools/spec-check/bin/route-check.mjs:130-141` | `--image-key` 取 `mapping.models.get(key)` 并读 `.provider/.model` |
| F8 | `dsh/spec-workflow.yaml:5-12` | 头部策略注释（高/中/低/视觉分档） |
| F8 | `dsh/spec-workflow.yaml:35-39` | 现 `apply` 为扁平单路由 + fallback（池化改此块） |
| F9 | `dsh/README.md:155-172` | 脚本覆盖表、路由授权、快照写入、派发参数（写死 `--key apply` 与 `source=--model`） |
| F9 | `dsh/README.md:209-230` | 阶段模型路由：分档策略、键表 `apply` 行、`--model apply=` 整轮覆盖 |
| F9 | `dsh/README.md:236-242` | 快照键清单 `apply/apply_fallback/vision/verify`、自证句、v4 登记、白名单段 |
| F10 | `tools/spec-check/README.md:11-22`、`77-98` | 快速开始命令、路由快照与 dispatch 输出契约（当前只描述扁平） |
| F10 | `tools/spec-check/README.md:53-75` | 混合路由授权两步法与 `--print-providers` |
| F11 | `tools/spec-check/test/mapping.test.mjs:27-40` | 真实映射守卫断言 8 键且每值有 `.provider/.model`（池化后将改） |
| F12 | `tools/spec-check/test/snapshot.test.mjs:15-37`、`100-115` | parseSnapshot / deriveSnapshotRoutes 扁平断言基线 |
| F13 | `tools/spec-check/test/routes.test.mjs:13-37`、`39-60` | buildRouteItems/checkRoutes 基线 |
| F14 | `tools/spec-check/test/cli.dispatch.test.mjs:7-31` | fixture 直接用 `mapping.models.get('apply')?.fallback` 与 `.provider`（池形态需改） |
| F14 | `tools/spec-check/test/cli.dispatch.test.mjs:78-99` | STALE 两分支断言（`source=--model` 不判过期 / `source=mapping` 不一致 mismatch） |
| F15 | `tools/spec-check/test/cli.route-check.test.mjs:6-14`、`:26-37` | `authorizedSurface` helper 读 `route.provider`；`--print-providers` 断言 `provider=zcode-plan`（基线唯一失败） |
| F16 | `tools/spec-check/test/cli.preflight-apply.test.mjs:46-51` | 快照键断言循环 `apply=`/`apply_fallback=`（池化后需改） |
| F17 | `tools/spec-check/test/cli.recover.test.mjs:113-143` | 快照 `- apply=…` 与 `--model apply` history 断言基线 |
| F18 | `tools/spec-check/test/integration.test.mjs:46-58` | 集成断言 `covered=4`（池快照将成 8） |
| F19 | `agent/skills/spec-apply/refs/routing.md:5-7` | schema 只写 `{provider,model,fallback}` 单形态；优先级段 |
| F19 | `agent/skills/spec-apply/refs/routing.md:21-33` | 快照格式、dispatch 命令、主会话核对、子代理自证、回退与读图 |
| F19 | `agent/skills/spec-apply/refs/routing.md:50-64` | 白名单、三档回退、映射为空、参数错误等硬约束 |
| F20 | `agent/skills/spec-apply/SKILL.md:28-36`、`:50` | 批次骨架 dispatch 行、§五模型路由摘要 |
| F21 | `agent/skills/spec-apply/refs/coordination.md:18-33` | 登记簿 v4 字段表（无 `tier`）与状态机 |
| F21 | `agent/skills/spec-apply/refs/coordination.md:41-46` | 派发前登记序与注入段粘贴 |
| F21 | `agent/skills/spec-apply/refs/coordination.md:48-64` | 注入段全文（第 0 条自证检查，当前写「默认 apply；读图任务 vision」） |
| F21 | `agent/skills/spec-apply/refs/coordination.md:128-133` | §10 硬界 3800–6400 cp、注入段 7–15 行、grep 常量 |
| F22 | `agent/skills/spec-apply/refs/execution.md:5`、`:9`、`:11` | subagent 派发命令、登记簿字段清单（无 `tier`）、回执格式路由键 |
| F22 | `agent/skills/spec-apply/refs/execution.md:20-22`、`:28`、`:54`、`:60` | team 卡片路由、路由适用、派发参数核对、压缩友好下一批行 |
| F23 | `agent/skills/spec-apply/refs/failure-modes.md:13`、`:16`、`:19`、`:22`、`:25` | 白名单回退、压缩后 dispatch、mismatch、ROUTE-MISSING、快照不一致处置行 |
| F24 | `agent/skills/spec-workflow/SKILL.md:85-87` | §九模型路由段（执行键 apply 语义） |
| F25 | 新建；对照 `openspec/specs/spec-apply/spec.md:338-475` 与 `:405-422` | 待 MODIFIED 的 5 个 Requirement 标题与现状正文/场景 |
| F26 | 新建；对照 `openspec/specs/spec-self-check/spec.md:9-37`、`:57-85`、`:86-133` | 待 MODIFIED 的 4 个 Requirement 标题与现状正文/场景 |
| 长度硬界 | `agent/skills/spec-apply/refs/coordination.md:130`；`openspec/specs/spec-apply/spec.md:285-297` | coordination 3800–6400 cp；入口/资源按单次加载完整交付（渲染硬限 8192，先例公式 `len(s)-len(frontmatter)+343`） |

---

## ③ 接口与数据形状

### 3.1 映射配置 schema（`dsh/spec-workflow.yaml`）

```text
Route      = { provider: string, model: string, fallback?: { provider: string, model: string } }
PoolRoute  = { pool: { light?: Route, standard?: Route, heavy?: Route } }   # 非空；档名固定集合；允许子集
models.apply ∈ Route | PoolRoute
models.<其他键> ∈ Route（pool 仅允许 apply；出现在其他键 → ParseError）
```

- `provider`/`model` token 约束沿用 `^[\w.\-]+$`；`fallback` 形状不变。
- `pool` 与 `provider`/`model`/`fallback` **互斥**（同时出现 → `ParseError`）；未知档名（非 `light|standard|heavy`）、未知字段、空 pool、重复档、档内嵌套 pool、档内缺 `provider`/`model` 一律 `ParseError`（带 `file:line`）。
- 块状与内联 flow 两种写法都接受（沿用现解析器）；`pool` 下每个档既可块状也可内联 `{ provider: …, model: …, fallback: { … } }`。
- 计划落盘形状（值按 decisions.md Q3，**文档/代码不例举具体值**）：

```yaml
  apply:
    pool:
      light:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
      standard:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
      heavy:
        provider: <provider>
        model: <model>
        fallback: { provider: <provider>, model: <model> }
```

- 解析后形状：扁平 `{ provider, model, fallback }` 逐字不变；池 `{ pool: { [tier]: { provider, model, fallback } } }`，仅含已配置档。

### 3.2 `lib/mapping.mjs` 增量导出与函数形状

```js
export const TIERS = Object.freeze(['light', 'standard', 'heavy']); // 由轻到重；顺序即快照序列化顺序
export const DEFAULT_TIER = 'standard';
export function isPoolRoute(route) -> boolean;          // route?.pool 为非空普通对象
export function configuredTiers(route) -> string[];     // 按 TIERS 顺序返回已配置档；非池返回 []
export function poolMemberSet(route) -> Set<string>;    // `${provider}/${model}`：各档主路由 ∪ 各档 fallback；非池返回空 Set
// parseMapping(text, opts) 返回形状不变：
//   { models: Map<string, Route | PoolRoute>, engine: string, parallelism: number }
```

内部：`normalizeRoute(key, raw, ctx, { allowPool = false })`（`allowPool` 仅 `key === 'apply'` 时 true）；新增 `readPoolBlock(lines, start, file, parentIndent)` 供 `readBlockRoute` 的 `pool:` 字段调用；错误文案遵循「未知形状即 ParseError」，不静默跳过。

### 3.3 快照文件 schema 与 `lib/snapshot.mjs` 接口

**键集合**（固定白名单，静态列表防拼错）：

```text
扁平形态：apply, apply_fallback, vision, verify
池形态：  apply_<tier>, apply_<tier>_fallback（tier ∈ light|standard|heavy）
          vision, verify
元数据：  written, stage, source, engine, parallelism（不变）
history： 逐行 history=<stamp> <key> <before> -> <after>；形态切换追加 history=<stamp> form pool -> flat 或 form flat -> pool
```

- **形态判定谓词**：`isPoolSnapshot(routes) === snapshotPoolTiers(routes).length > 0`，其中 `snapshotPoolTiers` 按 `TIERS` 顺序列出出现 `apply_<tier>` 或 `apply_<tier>_fallback` 任一键的档。**两种形态的 apply 键不并存**（写侧拒绝混合；读侧遇到可判形态但由 dispatch 报错）。
- **扁平/池派生**（`deriveSnapshotRoutes(mapping, overrides)` 返回普通对象）：

| 映射 `apply` | `overrides.apply` | 生成键 |
| --- | --- | --- |
| 池 | 有（`--model apply=<p/m>`） | `apply=<p/m>`, `apply_fallback='none'`（整池扁平，无任何 `apply_<档>`） |
| 池 | 无 | 对每个已配置档：`apply_<档>=<primary>`, `apply_<档>_fallback=<fallback 或 'none'>`（无扁平 `apply`/`apply_fallback`） |
| 扁平（含缺失） | 有/无 | `apply=<override 或映射 route 或 'inherit'>`, `apply_fallback=<映射 apply fallback 或 'none'>`（逐字保持现行为） |

`vision`/`verify` 两形态均按 `overrides.get(key) ?? mapping.models.get(key) ?? null` 派生（不变）。

**导出函数**：

```js
export const SNAPSHOT_ROUTE_KEYS = Object.freeze([
  'apply', 'apply_fallback',
  ...TIERS.flatMap(t => [`apply_${t}`, `apply_${t}_fallback`]),
  'vision', 'verify',
]);
export function tierSnapshotKeys(tier, { fallback = false } = {}) // -> `apply_${tier}` / `apply_${tier}_fallback`
export function snapshotPoolTiers(routes) // routes: Map | object；返回已出现档（TIERS 顺序）
export function isPoolSnapshot(routes) -> boolean
export function describeApplyRoutes(routes) // Map 入参：池 -> `pool(light,standard)`；扁平 -> 值或 'inherit'；无 -> '?'
export function deriveSnapshotRoutes(mapping, overrides = new Map()) // 见上表
export function parseSnapshot(text)
  // 固定键路由值校验不变（inherit|none|ROUTE_VALUE）；
  // 新增：键匹配 /^apply_/ 但不在 SNAPSHOT_ROUTE_KEYS → problems.push(`快照键 <key> 未知（池档仅支持 light|standard|heavy）`)
  // 其余未知 key=value token 仍忽略（保持旧兼容）
export function writeSnapshot(file, { change, stage = 'apply', routes, engine, parallelism, source = 'mapping', now = new Date() })
  // 校验：routes 含未知键 / 扁平与池键混合 → pathError（exit 2，checkCode=SNAPSHOT）
  // 序列化：扁平写 apply/apply_fallback；池按 TIERS 顺序写 apply_<档>/apply_<档>_fallback；然后 vision/verify/engine/parallelism/history/footer
  // history：沿用逐键 before/after（before 为 none|inherit 或 after 未定义不记）；形态切换追加 `form <old> -> <new>`
```

**写入的池快照正文形如**：

```markdown
# 路由快照（<change>；唯一权威=映射文件 dsh/spec-workflow.yaml；本文件=已解析副本）
- written=<ISO8601+08:00> stage=apply source=<mapping|--model|fallback①|fallback②>
- apply_light=<provider>/<model>
- apply_light_fallback=<provider>/<model>|none
- apply_standard=<provider>/<model>
- apply_standard_fallback=<provider>/<model>|none
- apply_heavy=<provider>/<model>
- apply_heavy_fallback=<provider>/<model>|none
- vision=<provider>/<model>|inherit
- verify=<provider>/<model>|inherit
- engine=<subagent|team> parallelism=<n>
- history=…
- 派发参数只从 dispatch.mjs 输出复制（provider/model 成对；省略=静默继承父会话，禁止）；改路由先改本文件并记 history
- 自证契约（池形态 apply/<档>）：子代理开工读本任务键（apply/<档>→apply_<档>）；与系统提示「powered by <模型> model」比对：实际模型 ∈ 池（本文件所有 apply_<档> 与 apply_<档>_fallback 的非 inherit/none 路由）→ 回执首行 ROUTE-ACK model=<实际模型>（lead 不预填）；池外 → 停手 + 上行 + ROUTE-MISMATCH；池内非本档仅留痕不重派；单路由键（扁平 apply/vision/verify）须与本键路由一致（或 inherit）；快照缺失 → ROUTE-LEGACY；键缺失 → ROUTE-MISSING
```

（footer 措辞可拆成两行，但必须保留上列全部可观察判据；**扁平快照 footer 逐字保持现有两行不变**，即池自证句只写入池形态快照，守住「单路由旧形态行为完全不变」。）

### 3.4 `lib/routes.mjs` 数据形状

```js
SNAPSHOT_KEY_TO_ROUTE = Object.freeze({
  apply: 'apply', apply_fallback: 'apply.fallback',
  apply_light: 'apply.light', apply_light_fallback: 'apply.light.fallback',
  apply_standard: 'apply.standard', apply_standard_fallback: 'apply.standard.fallback',
  apply_heavy: 'apply.heavy', apply_heavy_fallback: 'apply.heavy.fallback',
  vision: 'vision', verify: 'verify',
});
buildRouteItems({ mapping, overrides = new Map(), snapshot = null }) -> item[]
// item = { key, kind: 'primary'|'fallback'|'snapshot', route, source: 'mapping'|'--model'|'snapshot', canonical, snapshotKey?, invalid?, tier? }
// 池映射（无 override）：逐档产
//   { key: `apply.<tier>`, kind: 'primary', canonical: `apply.<tier>`, tier, source: 'mapping', route: tierRoute }
//   { key: `apply.<tier>.fallback`, kind: 'fallback', canonical: `apply.<tier>.fallback`, tier, ... }（该档有 fallback 时）
// 池映射 + --model apply=：只产单条
//   { key: 'apply', kind: 'primary', canonical: 'apply', source: '--model', route: override }（不产 fallback）
// 快照覆盖按 canonical 去重（apply.light 覆盖主路由、apply.light.fallback 覆盖该档 fallback；vision/verify 同旧）
```

- `checkRoutes`、`parseAuthorizedSurface`、`imageCapability` 签名与算法不变；池全量白名单核对由展开后的 items 天然覆盖（各档主路由 ∪ 各档 fallback）。

### 3.5 `dispatch` CLI 契约（`bin/dispatch.mjs`）

**参数面**：`values` 增加 `tier`（值域 `light|standard|heavy`）；`flags`/其余 values 不变。

| 条件 | 行为 | 退出码 |
| --- | --- | --- |
| `--tier X` 且 X ∉ `TIERS` | ArgsError：`--tier 只支持 light\|standard\|heavy：X` | 2（`!ARGS`） |
| 非 `--key apply` 传 `--tier` | ArgsError：`--tier 仅适用于 --key apply` | 2 |
| 池快照 + `--key apply` 缺 `--tier` | ArgsError：`池形态快照必须提供 --tier <light\|standard\|heavy>（可用档：…）` | 2 |
| 扁平快照 + 传 `--tier` | ArgsError：`非池形态快照不接受 --tier（单路由快照）` | 2 |
| 池快照 + `--key` 直接给 `apply_<档>`/`apply_<档>_fallback` | ArgsError：`池快照以 --key apply --tier <档> 取参，不要直接 --key apply_<档>` | 2 |
| 池快照 + 合法 tier + 该档键缺失 | `!KEY missing key=apply_<档>（快照键：…）` | 1（`mismatch`） |

**取键规则**：`--key apply` + 池快照 → 读 `apply_<tier>`；`--key apply` + 扁平快照 → 读 `apply`；其余 `--key`（vision/verify/…）→ 原样读键，不涉池。

**STALE 判定矩阵**（`--no-mapping` 跳过；`source` 来自快照 meta）：

| 快照形态 | 当前映射 `apply` | `source` | 判定 |
| --- | --- | --- | --- |
| 池（tier 路径） | 池 | 任意（含 fallback①/②、mapping） | 快照路由 ∈ `poolMemberSet(mappingApply)` → ready；∉ → `!STALE mapping=pool route=<值> not-in-pool（重跑 preflight-apply --write-snapshot 或改回映射值，不按过期快照派发）` exit 1 |
| 池（tier 路径） | 扁平 | 任意 | `!STALE mapping=single-route（快照为池形态、映射已改单路由：重跑 preflight-apply --write-snapshot，不按过期快照派发）` exit 1 |
| 池（tier 路径） | 无 apply 键（空映射） | 任意 | 跳过（沿用现空映射行为） |
| 扁平 | 池 | `--model` | 跳过（整池扁平快照合法） |
| 扁平 | 池 | 非 `--model`（如 `mapping`/`fallback①`）且键为 `apply`/`apply_fallback` | `!STALE mapping=pool（快照为单路由形态：重跑 preflight-apply --write-snapshot；--model apply= 扁平除外，不按过期快照派发）` exit 1 |
| 扁平 | 池 | 其他键（vision/verify） | 走既有逐键比对逻辑（不受影响） |
| 扁平 | 扁平 | 同现状 | 逐字不变（仅 `source==='mapping'` 比对，`source=--model` 跳过） |

**输出行（池形态非 inherit）**：

```text
== DISPATCH ==
change=<label> key=apply tier=<tier> snapshot=<file> written=<…> stage=<…> source=<…>
route=<provider>/<model> src=snapshot
args={"provider":"<provider>","model":"<model>"}
prompt=路由键=apply/<tier>｜快照=<file>
rule=工具调用原样传 args（缺参=静默继承父会话，禁止手抄）；提示只写路由键与快照路径，不写期望模型；子代理回执首行 ROUTE-ACK model=<其系统提示实际模型>；池成员判定见快照自证契约
VERDICT ready
```

- 池形态 `inherit`/`none`：首行含 `tier=`，输出 `route=inherit|none src=snapshot`、`prompt=路由键=apply/<tier>｜快照=…`、`args={}`、原 rule 行，exit 0。
- **扁平快照输出逐字不变**（首行无 `tier=`，prompt 仍 `路由键=apply`，无池附加句）；`MAX_LINES=12`。
- 池形态 `rule` 句追加池成员指针（扁平不加）。

### 3.6 `preflight-apply` / `recover` 输出变化

- `--write-snapshot`：改走 3.3 的池派生/扁平派生；白名单核对遍历派生对象的值（已自然含 `apply_<档>` 与 `apply_<档>_fallback`）；错误报告键名带池键。
- 只读报告行：`snapshot=present stage=<…> apply=<describeApplyRoutes> verify=<…>`；池形态示例 `apply=pool(light,standard,heavy)`，扁平形态保持原样值。
- 帮助文案：`--model` 行补「`apply` 为池形态时整池扁平为单路由（写扁平快照）；`vision`/`verify` 覆盖主路由」。

### 3.7 `route-check` 输出与查询

- 默认逐键报告：扁平键/池键规则不变；池映射逐档输出
  `key=apply.<tier> route=<p/m> static=ok|bad|inherit auth=ok|bad|unchecked src=mapping|snapshot fallback=<p/m>|none fb=<static>/<auth>`（每档一行；池 3 档最多增 2 行，报告仍 ≤20 行）。
- `--model apply=<p/m>`（池或扁平映射）：只输出 `key=apply route=<p/m> static=… auth=… src=--model fallback=none fb=-`。
- `--print-providers`：池 provider 自动计入（key 名为 `apply.<档>`）。
- `--image-key`：接受扁平键与 `apply.<档>`（池档）；池形态下 `--image-key apply` → ArgsError exit 2 并列出 `apply.<档>`。
- `--snapshot` 池快照：覆盖计数按 canonical（3 档×2 + vision + verify = 8 项）。

### 3.8 登记簿 v4.1 与判档契约（skill 层数据形状）

- 登记簿行仍为 `- T<n.m>[@r<k>] | scope=… | agent=… | state=… | at=… | src=… | route=… | tier=… | reason=…`；`tools/spec-check/lib/registry.mjs` 无需改（通用字段解析自动保留 `tier`）。
- **`tier=light|standard|heavy`**：池形态派发必填，与 `route=` 并列；扁平映射/`--model apply=` 整池扁平派发不要求（旧 v4 行无 `tier` 视为 legacy 放行，不阻断在途）。
- `reason` 新增留痕词：`POOL-MEMBER actual=<模型>`（池成员自证但实际模型非本档路由时记录，不重派）；既有 `ROUTE-DRIFT actual=<模型>` / `ACK-ADJUDICATED` 保留。
- **判档判据表**（写入 F19，唯一权威源；正向配方、可观察谓词）：

| 档 | 可观察谓词 | 判定规则 |
| --- | --- | --- |
| `light` | 触达 ≤1 文件（或纯配置/文案/文档）；不新增条件分支/接口/数据形状；验证句为静态检查（grep/长度断言/既有单测） | **全部**满足才判 light |
| `standard`（默认） | 设计组段给出清晰实现契约、验证句机械可执行、触达 2–5 文件且在同一模块 | 不满足 light、也未命中 heavy 任一条 → standard |
| `heavy` | 任一命中：触达 >5 文件；跨模块/跨仓；新建子系统或新接口/数据形状；并发/安全/不可逆敏感；design 组段含多方案取舍；验证句含集成/E2E/真机/并发路径 | **任一**命中即判 heavy |

> **口径澄清（用户 2026-12-22 拍板，T6.1 待决项）**：heavy 谓词「新建子系统或新接口/数据形状」限定为**跨模块可见契约或子系统级接口**——单文件内新增导出符号/函数签名不命中本条（由 light 谓词第 2 条拦截：light 不满足），其后 heavy 不中 → 落 **standard**。边界任务 B-exp（单文件新增 2 具名导出）预期档 = standard。此口径随 F19 判据表落地写入 `refs/routing.md`。

- 判档输入（缺一不可）：任务原文 + design.md 所属组实现要点 + 触达面（文件数/模块/仓）+ 验证句。
- 顺序：先查 heavy 谓词（任一命中即 heavy）→ 再查 light（全部满足才 light）→ 其余 standard；**拿不准升一档**（相邻档取更重者，heavy 封顶）。
- 池缺档规则（允许子集时，质量优先、可判定）：目标档未配置时按候选序列取首个已配置档——`light` 缺取 [standard, heavy]；`standard` 缺取 [heavy, light]；`heavy` 缺取 [standard, light]。默认档为 standard；池未配 standard 时按同规则取已配置最高档（heavy 若配置，否则 light）。dispatch 始终要显式 `--tier`，不替主会话猜默认档。
- 自证判据：池形态 `apply/<档>` 键 → 实际模型 ∈ 快照池成员集即 ACK（非本档仅记录 `POOL-MEMBER actual=<模型>`，不重派）；池外 → `ROUTE-MISMATCH` 停手；非池键（扁平 apply/vision/verify/`--model` 扁平）→ 与快照本键一致（或 inherit）。主会话派发参数显式核对（本轮工具调用 provider/model 必须与 dispatch `args=` 逐字一致，缺一即作废重派）照旧。
- 逐档回退：某档主路由失败 → 该档 `apply_<档>` 改为该档 `apply_<档>_fallback`（记 `source=fallback①` + history）→ 仍失败该档改 `inherit`（记原因）→ 仍失败暂停；其它档不受影响。`--model apply=<p/m>` 整池扁平后按单路由旧三档回退。

### 3.9 接口决策摘要（错误码一览）

| 场景 | 出口/行 |
| --- | --- |
| 映射 pool 非法形状 | `ParseError` → `VERDICT parse-error` exit 2 |
| 快照未知 `apply_*` 键 | `parseSnapshot.problems` → dispatch `!SNAPSHOT …` exit 2 |
| 快照写混合形态/未知键 | `pathError`（checkCode=SNAPSHOT）→ exit 2，不落文件 |
| dispatch tier 缺/错/禁用/直接池键 | `ArgsError` → `!ARGS …` exit 2 |
| dispatch 池键缺失 | `!KEY missing key=apply_<档>` exit 1 |
| dispatch 池成员过期/形态漂移 | `!STALE mapping=…` exit 1 |
| route-check 池档路由缺白名单/授权 | `!ROUTE key=apply.<档> … static=missing-in-allowedModels` / `!AUTH …` exit 1 |
| route-check `--image-key apply`（池形态） | ArgsError exit 2 |

---

## ④ 决策记录

| # | 决策 | 选定方案与理由 | 被否方案与理由 | 反例 / 可观察判据 |
| --- | --- | --- | --- | --- |
| D1 | 池 schema | `models.apply.pool.{light,standard,heavy}`，档名固定、允许非空子集、每档独立 `fallback`，与扁平字段互斥，pool 仅 apply | 否：`pool` 写成层级数组 `[{tier,provider,model}]`（手写解析器数组/对象混合校验更复杂、顺序无约束）；否：池键用任意字符串名（拼错悄悄成新档）；否：所有键都可池化（判档语义只属于执行键，规划/验证不池化是已决边界） | 反例：若允许未知档名，`apply.pool.lite` 拼错后 dispatch 仍按标准档跑，判档失效且无报错；固定集合 + 未知即 `ParseError` 可拦截。子集允许由测试「仅配置 light+heavy」可解析可写快照证明 |
| D2 | 判档主体与工具角色 | 主会话按 F19 正向判据表逐任务判档；dispatch 保持纯解析器，池快照下 `--tier` 必填、缺即 exit 2 | 否（探索 B）：dispatch 按任务文本启发式判档（脆弱、不可解释）；否（探索 C）：tasks.md 预打标（改 spec-plan 契约、范围膨胀、执行侧信息更准）；否（探索 D）：分类子代理（多一轮往返与成本、主会话已有全部判据输入） | 反例：若缺 `--tier` 时默认 standard，重任务会静默降档跑便宜模型；exit 2 使漏判在派发前暴露（测试 F14 断言缺 tier exit 2） |
| D3 | 池成员判定（Q5b）适用范围 | 池形态 apply 键：ROUTE-ACK 自证与 dispatch STALE 均按「实际/快照路由 ∈ 池（各档主路由 ∪ 各档 fallback）」通过；非池键（vision/verify/扁平 apply/`--model` 扁平）保持精确一致 | 否：只认本档路由精确相等（fallback 到别档路由或池内替换会被误判 mismatch/STALE 阻断）；否：把池成员判定也无差别套到 vision/verify（vision 路由不在 apply 池时会把合法派发判失败） | 反例：standard 主路由限流后主会话把 `apply_standard` 改为该档 fallback，若精确比对 `apply_standard` 对映射 standard 主路由则被误报过期；池成员判定下仍 ready（F14 用例） |
| D4 | 快照池键命名与形态 | 静态固定键 `apply_<档>`/`apply_<档>_fallback`（下划线）；扁平 `apply`/`apply_fallback`；两形态不并存；形态由「存在任一池键」谓词判定；未知 `apply_*` 键记 problems | 否：正则 `^apply_([a-z]+)` 动态接受任意档（拼错档默默进快照）；否：快照内嵌 YAML `apply: { pool: … }`（快照行式解析器需换结构、与既有 grep/复制文化冲突）；否：扁平与池键并存（语义二义） | 反例：`apply_ultra=p/m` 若被动态接受，池成员集被扩成非法模型且 dispatch 可能派到未授权路由；固定键 + problems 使其 exit 2（F12 用例） |
| D5 | 兼容矩阵（映射×快照×`--model`） | 扁平映射行为逐字不变；池映射+旧扁平快照（`source≠--model`）→ STALE 提示重建；`--model apply=<p/m>` 写扁平快照且池退化为单路由，dispatch 不传 `--tier`；池快照+映射改回扁平 → STALE | 否：池映射把旧扁平快照当「路由 ∈ 池」放行（会按无档旧口径派发、绕过判档与 `tier=` 登记）；否：`--model` 扁平后仍要求 `--tier`（与「整池扁平」决定冲突、快照无档键） | 反例：池映射 + 旧快照 `apply=<standard 路由>` 若放行，主会话不会重建池快照且登记无 tier；设计选择形态不匹配即 STALE，即使路由值 ∈ 池（F14 用例断言 source=mapping 旧快照 mismatch、source=--model 扁平 ready） |
| D6 | `--model` 覆盖语义（Q5） | 只支持整池扁平 `--model apply=<p/m>`；写扁平快照 `apply=…`/`apply_fallback=none`；无逐档覆盖语法 | 否（Q5b 备选）：`--model apply/<tier>=<p/m>` 单档覆盖（新增参数语法、`parseModelOverride` 键解析、argument-hint、快照改写与逐档 source 追踪膨胀）；已决 Q5=a 整池扁平 | 反例：若支持单档覆盖，`--model apply/light=…` 的 key 含 `/` 与 `--model key=provider/model` 语法冲突（parseModelOverride 只切第一个 `=` 可容忍但键校验与文档都要新规则），增加用法分叉而无需求依据 |
| D7 | 登记簿 `tier=` 语义（Q6） | 升 v4.1：行加 `tier=light\|standard\|heavy`，池形态派发必填、与 `route=` 并列；扁平/`--model` 扁平不要求；旧行缺 `tier` 不阻断；`registry.mjs` 不改 | 否：并入 `reason` 文本（不可机械提取、审计难）；否：所有行强制 `tier`（旧变更/扁平映射/扁平快照全违规，破坏兼容）；否：改 registry 解析器增加 tier 校验（读侧 legacy 兼容风险，且 schema 已是通用 key=value） | 反例：旧在途登记行（`T1.1` 行含 `route=`/`reason=` 等字段）无 tier，若强校验会令所有在途变更 `parseRegistry` 报问题而被阻断 |
| D8 | 池快照 history 与回退记录 | 逐键 before/after history 沿用；形态切换追加 `form flat -> pool`/`form pool -> flat`；逐档回退改 `apply_<档>` 行 + history + 顶层 `source=fallback①/②`；逐档独立 | 否：为每键加独立 source 行（快照 schema 膨胀、解析器需新 meta 键、与既有单一 source 文化冲突）；否：回退时不记 history（丢审计，压缩后无法解释路由变化） | 反例：`--model apply=other` 扁平重写池快照时，若 history 不记形态切换，只有 vision/verify 无变化 → history 为空，违反「重写保留并追加 history」的可审计意图；`form pool -> flat` 摘要行可见 |
| D9 | 判据表形态与落点（Q7） | 正向配方判据表（heavy 任一 / light 全部 / 其余 standard + 拿不准升一档），落 F19 `refs/routing.md` 唯一权威源；SKILL/README/YAML 只指路；判档输入四件（任务原文/design 组段/触达面/验证句） | 否：只写「轻/中/重直觉」（判档跨会话漂移、无法申诉）；否：写进 YAML 头注释（与路由值双源，routing.md 已有 schema 权威）；否：写进 SKILL 入口摘要（tokens 紧、与「展开外移」结构冲突） | 反例：仅凭直觉时「新增一个 4 文件配置合并」可被判 light 或 heavy；谓词表下「触达 2–5 文件同模块、验证句机械可执行」唯一落入 standard；writing-skills 行为基线（T13/T22）验证判档收敛 |
| D10 | 触达扩两文件与文档同步 | 纳入 F9 `dsh/README.md` 与 F23 `failure-modes.md`；所有消费文档只指路不复述判据表 | 否：不动 dsh/README（其快照键清单与 `--model` 段成为错误双源）；否：不动 failure-modes（池形态会按旧 `dispatch --key apply` 行报错缺 tier 却不给处置） | 反例：若只改 tools README 不改 dsh/README，运维按 dsh README 的 `apply/apply_fallback` 快照格式排障会误以为池键非法 |
| D11 | skill 改动的 TDD 纪律（writing-skills） | 先跑判档行为 RED 基线（当前 routing.md 无判据表，混合复杂度任务集判档不一致），再改 F19–F24，最后 GREEN 重跑同一场景并断言三档收敛与登记 `tier=`；措辞用正向配方，判据全为可观察谓词 | 否：说服自己「文档显然清楚」跳过基线（writing-skills 明令无失败测试不改 skill）；否：用禁令式「不要用 heavy」堆砌（对形状/判档问题是反模式且不可观察） | 反例：无基线时无法证明新增判据表改变了行为；RED 记录（T13）显示旧文档下子代理/主会话无 tier 概念或全判同一档，GREEN（T22）显示三档按谓词落位 |
| D12 | 长度治理 | coordination 做等量压缩守 3800–6400 cp；execution 净压缩至 ≤8192 cp；注入段仍 7–15 行；SKILL 渲染 ≤8192；`routing.md` 保持实例值零例举（防双源） | 否：抬高 coordination 上限或拆文件（违反既有单次加载完整交付与硬界先例）；否：把判据表外挂新文件（多一次读取、违反「routing.md 唯一权威源」决定） | 反例：execution 现 8262 已越 8192 硬界，直接加池句会 >8300；必须等量压缩（T17 验证脚本断言 `len<=8192`） |
| D13 | 池缺档的默认/取档规则 | 默认 standard；池缺目标档时质量优先取档（目标缺→更高配置档优先，无更高再取更低最近档：light 缺 [standard,heavy]、standard 缺 [heavy,light]、heavy 缺 [standard,light]）；dispatch 仍强制显式 `--tier` | 否：要求池必须配齐三档（与 decisions「允许子集」冲突）；否：dispatch 自动回落默认档（漏判静默降档，违反 D2 反例） | 反例：池仅配 `{light,heavy}` 时若强制 standard，合法映射无法派发；按取档规则 heavy 任务用 heavy、默认档任务落 heavy（升档不降质量），规则可判定且文档写明 |
| D14 | 旧扁平行为回归测试方式 | CLI 测试补充临时扁平映射文件 + `--mapping <路径>`（dispatch/route-check 支持）覆盖扁平旧行为；真实 YAML 测试覆盖池形态 | 否：只测真实池 YAML（旧扁平路径失去 CLI 回归）；否：为测试改默认映射路径（环境耦合） | 反例：池化后若不保留扁平夹具，「单路由旧形态行为完全不变」无法被自动化断言；临时映射夹具可直接断言扁平输出无 `tier=` 且 STALE 逻辑照旧 |
| D15 | `--tier` 错误的退出码分档 | 参数面错误（缺/非法/误用）→ `ArgsError` exit 2 `!ARGS`；池档键缺失 → `!KEY` exit 1 `mismatch`；路由过期 → `!STALE` exit 1 | 否：缺 tier 当 `unchecked`（语义是「无法评估」而非用法错，且会鼓励人工兜底跳过派发）；否：键缺失也 exit 2（键缺失是确定问题，沿用现有 KEY 语义） | 反例：漏判 tier 若走 exit 2 unchecked，技能可「人工兜底」凭记忆派发；`ArgsError` + 帮助文案要求重发命令，不留兜底口子（F14 断言 exit 2/1 各自 VERDICT） |

---

## ⑤ 逐任务组实现要点

> ✅ **执行实测（批次 9 · 2026-12-22 · apply-9-1 · 判档 light · 只读 · 核对 lead 亲自复跑）**：五条门禁全过——①`node --test tools/spec-check/test` **110/110 pass**（0 fail 0 skipped，干净窗口，node v26.13.1）；②`route-check` 静态自检 `VERDICT ok-static`（池映射）；③`openspec validate --strict` exit 0 无 WARNING（`is valid`）；④`git diff --check` exit 0（无空白错误/冲突标记）；⑤python3 长度门 `lengths-ok`（六 skill 文件硬界全过）。仓内零改动（29 M 全属本变更预期）。**至此 23/23 任务全勾、9 组全收尾。**

> 组 = 执行/审核批次；**组间串行、组内可并行、同组任务不写同一文件**；单组任务数 ≤8（本设计最大 6）。任务描述用内容锚，不锁行号（decisions Q4）。执行时以当前主工作区为准；若在途变更 `spec-apply-auto-concurrency` 先落地，重叠文件按 ⑥ 漂移处置口径重读合入后再改。分组按「组收口即绿」设计：G5 的 T10 把 YAML 池化与全部依赖真实 YAML 的测试夹具放进同一任务原子更新，避免组内跨任务依赖与组收口红测。

### G1 映射解析核心（1 任务）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T1 | F1 `tools/spec-check/lib/mapping.mjs` | 按 ③3.1/3.2：导出 `TIERS`/`DEFAULT_TIER`/`isPoolRoute`/`configuredTiers`/`poolMemberSet`；`normalizeRoute` 支持 `allowPool`（仅 apply）与 pool 校验（互斥/固定档名/非空子集/每档路由/未知字段）；`readBlockRoute` 加 `pool` 分支 + 新增 `readPoolBlock`；扁平解析与错误文案不变 | `node --check tools/spec-check/lib/mapping.mjs && node --test tools/spec-check/test/mapping.test.mjs && node --input-type=module -e "import {parseMapping,isPoolRoute,TIERS,poolMemberSet} from './tools/spec-check/lib/mapping.mjs'; const r=parseMapping(['models:','  apply:','    pool:','      light: { provider: p1, model: l1 }','      heavy:','        provider: p2','        model: h2','        fallback: { provider: p3, model: f3 }'].join('\\n')); const a=r.models.get('apply'); if(!isPoolRoute(a)) process.exit(1); if(TIERS.length!==3) process.exit(1); if(poolMemberSet(a).size!==3) process.exit(1);"` |

> ✅ **执行实测（批次 1 · 2026-12-22 · apply-1-1 · 核对 lead）**：diff +116/-5 仅本文件；三条验证句 exit 0（`node --test mapping.test.mjs` 4 pass / 0 fail / 0 skipped，干净窗口）；池校验子代理自测 12 项 PASS（内联/块状、子集、三档 fallback、互斥、非 apply 键 pool、空 pool、块/流重复档、缺 provider/model、档内嵌套 pool、未知档名/字段、pool 非对象、file:line 报位）。实现事实：档内嵌套 pool 由 `allowedFields`（无 pool）拒绝——`normalizePool` 对每档调**不带 allowPool** 的 `normalizeRoute`，天然满足「档内嵌套 pool → ParseError」；`parseMapping` 内联 flow 与块状两条调用点均传 `{ allowPool: modelKey === 'apply' }`；扁平路径与既有错误文案零改动（既有 4 用例全绿即证）。

### G2 快照与路由项库（2 任务，依赖 G1）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T2 | F2 `tools/spec-check/lib/snapshot.mjs` | 按 ③3.3：扩展 `SNAPSHOT_ROUTE_KEYS`；新增 `tierSnapshotKeys`/`snapshotPoolTiers`/`isPoolSnapshot`/`describeApplyRoutes`；`deriveSnapshotRoutes` 池/扁平/flatten；`parseSnapshot` 固定池键 + 未知 `apply_*` problems；`writeSnapshot` 动态序列化和混合形态拒绝、逐键 history + `form` 切换、footer 自证契约更新 | `node --check tools/spec-check/lib/snapshot.mjs && node --test tools/spec-check/test/snapshot.test.mjs && node --input-type=module -e "import {deriveSnapshotRoutes,isPoolSnapshot} from './tools/spec-check/lib/snapshot.mjs'; const m={models:new Map([['apply',{pool:{light:{provider:'p1',model:'l1',fallback:null},heavy:{provider:'p2',model:'h2',fallback:{provider:'p3',model:'f3'}}}}],['vision',{provider:'p1',model:'v1',fallback:null}],['verify',{provider:'p1',model:'x1',fallback:null}]])}; const r=deriveSnapshotRoutes(m); if(!isPoolSnapshot(r)) process.exit(1); if(r.apply_light!=='p1/l1') process.exit(1); if(r.apply_heavy_fallback!=='p3/f3') process.exit(1); if('apply' in r) process.exit(1); const f=deriveSnapshotRoutes(m,new Map([['apply',{provider:'p9',model:'m9'}]])); if(isPoolSnapshot(f)) process.exit(1); if(f.apply!=='p9/m9') process.exit(1); if(f.apply_fallback!=='none') process.exit(1);"` |
| T3 | F3 `tools/spec-check/lib/routes.mjs` | 按 ③3.4：扩展 `SNAPSHOT_KEY_TO_ROUTE`；`buildRouteItems` 池逐档展开 + 快照 canonical 覆盖 + `--model apply=` 扁平单条；`checkRoutes` 等不动 | `node --check tools/spec-check/lib/routes.mjs && node --test tools/spec-check/test/routes.test.mjs && node --input-type=module -e "import {buildRouteItems} from './tools/spec-check/lib/routes.mjs'; const mapping=new Map([['apply',{pool:{light:{provider:'p1',model:'l1',fallback:null},heavy:{provider:'p2',model:'h2',fallback:{provider:'p3',model:'f3'}}}}]]); const keys=buildRouteItems({mapping}).map(i=>i.key).sort().join(','); if(keys!=='apply.heavy,apply.heavy.fallback,apply.light') process.exit(1); const flat=buildRouteItems({mapping,overrides:new Map([['apply',{provider:'p9',model:'m9'}]])}); if(flat.length!==1) process.exit(1); if(flat[0].key!=='apply') process.exit(1); if(flat[0].source!=='--model') process.exit(1);"` |

> ✅ **执行实测（批次 2 · 2026-12-22 · apply-2-1/apply-2-2 · 核对 lead）**：T2.1 `snapshot.mjs` diff +126/-17、T2.2 `routes.mjs` diff +49/-1；验证句各 3×exit 0（snapshot.test 5 pass / routes.test 5 pass，均 0 skipped，干净窗口；两子代理均留 TDD RED→GREEN 痕）。实现事实：①`FLAT_SELF_CERT`/`POOL_SELF_CERT` 两常量分离——扁平 footer 逐字不变、池 footer 按落档样例 + **`inherit` 分支**（A1）+ `POOL-MEMBER actual=<实际模型>` 留痕；②`writeSnapshot` 新增可选入参 `overrides`/`overrideKeys`（Map/Set/数组/逗号串 → 排序去重键列表，追加在 `written=` 行尾 `overrides=<列表>`，无覆盖时行与旧输出逐字一致）——A3 覆盖键列表落点，CLI 调用方为 T4.2/T4.3 的 `--write-snapshot`；③`parseSnapshot` 返回 `meta.overrides`（string[]，缺省不存在），dispatch 侧判定 `source==='--model' && meta.overrides.includes('apply')`；④池映射 + `--model apply=` 派生走扁平分支（池路由无顶层 fallback 字段 → `apply_fallback='none'` 天然成立）；⑤`parseSnapshot` 混合形态（扁平键 ∧ 池键并存）记 problems（A2 读侧）、`writeSnapshot` 同形状 `pathError` 拒绝（写侧）；⑥组内互让生效：两子代理均未触碰对方写范围。

### G3 快照与路由项单测（2 任务，依赖 G2）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T4 | F12 `tools/spec-check/test/snapshot.test.mjs` | 按 F12 要点新增池派生（含仅部分档）、`--model apply=` 扁平、`apply_<档>` 写读往返、逐键 history、形态切换 `form pool -> flat`、未知 `apply_ultra` problems、混合形态写入拒绝用例；既有扁平用例保留 | `node --test tools/spec-check/test/snapshot.test.mjs && test "$(grep -c '^test(' tools/spec-check/test/snapshot.test.mjs)" -ge 8` 退出 0 |
| T5 | F13 `tools/spec-check/test/routes.test.mjs` | 按 F13 要点新增池展开各档 primary/fallback、快照池键覆盖 canonical、`--model apply=` 扁平单条、池档缺白名单判 `static=bad` 用例 | `node --test tools/spec-check/test/routes.test.mjs && test "$(grep -c '^test(' tools/spec-check/test/routes.test.mjs)" -ge 7` 退出 0 |

> ✅ **执行实测（批次 3 · 2026-12-22 · apply-3-1/apply-3-2 · 核对 lead）**：T3.1 `snapshot.test.mjs` +359（**15 test** = 既有 5 扁平保留 + 新增 10 池用例）、T3.2 `routes.test.mjs` +164（**8 test** = 既有 5 + 新增 3）；验证句全过（15/15、8/8 pass，count 15≥9 / 8≥7，均 0 skipped 干净窗口）。断言风格：`deepEqual` 整形状断言 route item（含 `tier` 字段）；footer 逐字行断言（`text.split('\n').includes(flatFooter)` + `endsWith` 双保险）；A1 用例双断池 footer（含 `本键 apply_<档>=inherit → ROUTE-ACK` 分支与 `POOL-MEMBER actual=<实际模型>`）与扁平 footer（逐字且无「池形态」字样）；A2 混合形态读 problems + 写拒绝**不落盘**双断言；A3 `overrides` meta 写读往返用例落地。测试与 G2 实测接口（`writeSnapshot` 的 `overrides`/`overrideKeys` 入参、`meta.overrides` 返回）逐项对齐，零失配返工。

### G4 CLI 池化（4 任务，依赖 G1–G3）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T6 | F4 `tools/spec-check/bin/dispatch.mjs` | 按 ③3.5：`--tier` 参数、形状判定与全部 ArgsError 分支、池键取参、直接池键拒绝、STALE 矩阵、池输出首行/prompt/rule、扁平输出逐字不变 | `node --check tools/spec-check/bin/dispatch.mjs && node --test tools/spec-check/test/cli.dispatch.test.mjs && node tools/spec-check/bin/dispatch.mjs --help \| grep -q -- '--tier'` |
| T7 | F5 `tools/spec-check/bin/preflight-apply.mjs` | 按 ③3.6：`snapshot=present` 用 `describeApplyRoutes`；`--write-snapshot` 池/flatten 派生与白名单核对池键；帮助文案补 `--model` 扁平语义；只读边界/行数不变 | `node --check tools/spec-check/bin/preflight-apply.mjs && node --test tools/spec-check/test/cli.preflight-apply.test.mjs` |
| T8 | F6 `tools/spec-check/bin/recover.mjs` | 按 ③3.6：同 T7 的 `--write-snapshot` 与 `snapshot=present` 调用点；`SEGMENT`/窗口/登记簿/git 不动；帮助文案同步 | `node --check tools/spec-check/bin/recover.mjs && node --test tools/spec-check/test/cli.recover.test.mjs` |
| T9 | F7 `tools/spec-check/bin/route-check.mjs` | 按 ③3.7：池逐档 key 行、`--model apply=` 扁平单行、`--print-providers` 含池、`--image-key apply.<档>` 与池形态 `apply` 报错、帮助文案；报告仍 ≤20 行 | `node --check tools/spec-check/bin/route-check.mjs && node tools/spec-check/bin/route-check.mjs \| grep -q 'VERDICT ok-static' && node tools/spec-check/bin/route-check.mjs --image-key vision \| grep -q 'image='` |

> 注：G4 执行时 YAML 仍为扁平，T6–T8 的既有 CLI 测试走扁平旧行为应保持全绿；T9 不跑 `cli.route-check.test.mjs`（其既有 `provider=zcode-plan` 失败断言在 T10 与池断言一并修正）。

> ✅ **执行实测（批次 4 · 2026-12-22 · apply-4-1/4-2/4-3/4-4 · 核对 lead）**：四任务 diff——T4.1 `dispatch.mjs` +77/-18、T4.2 `preflight-apply.mjs` +4/-3、T4.3 `recover.mjs` +3/-2+帮助、T4.4 `route-check.mjs` +68/-13；验证句全过（check 0、cli.dispatch 5/5、cli.preflight-apply 5/5、cli.recover 6/6、route-check ok-static+image=，均 0 skipped 干净窗口）。实现事实：①`--tier` ArgsError 六分支全落地（值域/非 apply 键/池缺 tier 含可用档提示/扁平拒 tier/直接池键 `isDirectTierKey` 拒/缺档键 `!KEY` exit 1）；②STALE 矩阵按 ③3.5 精确实现——`needsMapping = tierPath || source==='mapping' || ((key apply/apply_fallback) ∧ !poolForm)`，**A3 修正 = `skipped = source==='--model' ∧ Array.isArray(meta.overrides) ∧ meta.overrides.includes('apply')`**（仅 vision 覆盖的扁平快照不跳过、报 `!STALE mapping=pool`）；③A2 = `parseSnapshot.problems` 走既有 `!SNAPSHOT` exit 2 出口；④池输出首行 `key=apply tier=<档>`、`prompt=路由键=apply/<档>`、rule 追加「池成员判定见快照自证契约」、inherit/none 池路径含 prompt 行（A1）；⑤T4.2/T4.3 `writeSnapshot` 传 `overrides` Map（A3 覆盖键列表落点）、`snapshot=present` 行 `apply=describeApplyRoutes(routes)`；⑥T4.4 `--image-key` 池档经 `lastIndexOf('.')` 解析 base.tier、池形态裸 `apply` ArgsError 列出可用档、`covered` 按 canonical Set 去重、扁平路径 8 场景与 `git show HEAD` 原版逐字节对比一致（A4）；⑦两 CLI（preflight/recover）白名单循环 `Object.entries(routes)` 遍历派生对象自然覆盖池键，无需改循环。池分支 22 例临时夹具自测全过（子代理留痕）。

### G5 配置池化 + 真实 YAML 测试适配 + 文档（3 任务）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T10 | F8 `dsh/spec-workflow.yaml` + F11 `test/mapping.test.mjs` + F14 `test/cli.dispatch.test.mjs` + F15 `test/cli.route-check.test.mjs` + F16 `test/cli.preflight-apply.test.mjs` + F17 `test/cli.recover.test.mjs` + F18 `test/integration.test.mjs`（7 文件，单任务原子更新） | YAML：`apply` 改 `pool.{light,standard,heavy}`（值按 decisions Q3，各档带 fallback）+ 头注释补池形态说明与判据表指针；mapping.test：池解析单测 + 真实守卫改池形态；cli.dispatch：fixture 改池快照 + 全分支用例 + 临时扁平映射 `--mapping` 回归；cli.route-check：helper/断言改池形态 + 修既有 `provider=zcode-plan` 断言 + 池/flatten/image-key 用例；cli.preflight-apply / cli.recover：快照键与 history 断言改池形态 + flatten/池摘要用例；integration：`covered=8` 与快照断言 | `node --test tools/spec-check/test` 退出 0（全量含修掉基线失败）+ `node tools/spec-check/bin/route-check.mjs \| grep -q 'VERDICT ok-static'` + 计数门 `test "$(grep -c '^test(' tools/spec-check/test/mapping.test.mjs)" -ge 6 && test "$(grep -c '^test(' tools/spec-check/test/cli.dispatch.test.mjs)" -ge 9 && test "$(grep -c '^test(' tools/spec-check/test/cli.route-check.test.mjs)" -ge 10 && test "$(grep -c '^test(' tools/spec-check/test/cli.preflight-apply.test.mjs)" -ge 6 && test "$(grep -c '^test(' tools/spec-check/test/cli.recover.test.mjs)" -ge 7"` 退出 0 |
| T11 | F9 `dsh/README.md` | 按 F9 要点同步：覆盖表/路由授权/快照写入/派发参数补池形态与 `--tier`；阶段模型路由 `apply` 行与 `--model apply=` 注整池扁平；压缩持久段快照键清单改扁平/池、自证改池成员；白名单段注全池 | `test "$(grep -c -- '--tier' dsh/README.md)" -ge 1 && test "$(grep -c 'apply_<档>' dsh/README.md)" -ge 1 && test "$(grep -c '池' dsh/README.md)" -ge 3` 退出 0，且人工核对 YAML 模型值未复制进 dsh/README.md 新句 |
| T12 | F10 `tools/spec-check/README.md` | 按 F10 要点：tier 参数与错误、池快照键/摘要、池成员 STALE、flatten、`--image-key apply.<档>`、`apply=pool(...)` | `test "$(grep -c -- '--tier' tools/spec-check/README.md)" -ge 1 && test "$(grep -c 'apply_<档>' tools/spec-check/README.md)" -ge 1 && test "$(grep -c 'pool' tools/spec-check/README.md)" -ge 2` 退出 0 |

> ✅ **执行实测（批次 5 · 2026-12-22 · apply-5-1/5-2/5-3 · 核对 lead）**：T5.1 七文件原子更新（YAML 池值与 decisions Q3 逐字一致 + 头注释池形态说明与判据表指针、mapping.test 7 test、cli.dispatch 12 test、cli.route-check 12 test、cli.preflight-apply 7 test、cli.recover 7 test、integration 快照池键+covered=8）；**全量 `node --test tools/spec-check/test` 110/110 pass（基线 1 条既有失败 `provider=zcode-plan` 已修）**；计数门 7/12/12/7/7 全过；A8 断言「暂存区无 lineB」=0（前置提交 82e6d19 提前满足）；池化后 `route-check` 静态核对 `apply.light/standard/heavy` 三档均 `static=ok`（allowedModels 8 全命中）。T5.2 `dsh/README.md` +11/−11（--tier=7/apply_<档>=5/池=11，模型值计数 0→0）、T5.3 `tools/spec-check/README.md` +61/−18（--tier=8/apply_<档>=6/pool=9，品牌词 0 残留、池 schema 样例用 `<provider>`/`<model>` 占位符）。fixture 派生方式：`deriveSnapshotRoutes`+`writeSnapshot` 从真实池映射生成（避免手写快照文本漂移）；临时夹具全部 /tmp 自建目录 finally 清理。

### G6 判档行为 RED 基线（1 任务，writing-skills TDD，零写仓）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T13 | 无（只写 `/tmp/spec-apply-model-pool-routing-evidence/`） | 在改动任何 skill 文档前，用当前 `refs/routing.md` + 一组混合复杂度任务（单文件文档任务 / 2–5 文件同模块任务 / >5 文件跨模块+E2E 验证任务）跑判档压力场景，记录基线判档原文与失配点（预期：无池判据表，三档无法稳定落位） | 证据文件 `RED.md` 存在且至少记录 1 条可观察失配（如：未输出 `tier=`、三任务判同一档、或判档结论与 ③3.8 谓词不符）；仓内 `git status --porcelain` 无新增文件 |

> ✅ **执行实测（批次 6 · 2026-12-22 · apply-6-1 · **light 档路由** zai-coding-cn/glm-5.3-flash · 核对 lead）**：RED 基线成立——19 次只读孙代理单发采样（3 典型各 1 + 3 边界各 5），对 ③3.8 机械判定的一致率 = **典型 1/3、B-exp 1/5（未污染 0/4）、B-5 3/5、B-test 5/5**，GREEN 门（边界 ≥4/5 + 典型 3/3）全不达。三项行为 RED 实测：①`coordination.md:55` 注入段只认扁平 apply 键、无池成员判定/POOL-MEMBER/池 inherit → 池快照下 ROUTE-MISSING 误停 + 池内非本档误杀；②`dispatch.mjs:82` `!ARGS exit 2` 行为在，但五份 skill 文档 grep `--tier` 零命中（文档缺失）；③登记簿 v4 行与 §2 schema 均 8 字段无 `tier=`。方法学如实记录：首轮 2 样本读了仓内规划文档（表污染）→ 补强隔离样本单列统计（未污染 B-exp 0/4，反证「skill 层无表 vs 规划文档有表」的行为分叉）。仓内零改动（git before/after 逐字节一致，21 M 全属前序批次）；证据 6 文件落 `/tmp/spec-apply-model-pool-routing-evidence/`（RED.md/raw-samples.md/raw-dispatch-no-tier.log/git-before/after.txt/verify-t61.log）。**待决项已决（2026-12-22 用户拍板）**：heavy 谓词「新建子系统或新接口/数据形状」**限定跨模块/子系统级**——B-exp（单文件新增导出）预期档 = standard（口径澄清见 ③3.8 注记，随 F19 落表）。

### G7 skill 文档池化（6 任务，依赖 T13；不复制模型值）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T14 | F19 `refs/routing.md` | 按 ③3.1/3.3/3.8 写唯一权威：池 schema（仅结构不例举值）、判档判据表（正向配方 + 输入四件 + 拿不准升一档 + 池缺档规则）、快照池键、`dispatch --tier` 与提示 `路由键=apply/<档>`、池成员自证与逐档回退、`--model` 整池扁平、兼容矩阵、白名单覆盖全池 | `python3 -c "s=open('agent/skills/spec-apply/refs/routing.md',encoding='utf-8').read(); assert len(s)<=8192,len(s); assert all(x in s for x in ['pool','--tier','light','standard','heavy','拿不准升一档','ROUTE-ACK','apply/<'])";` 退出 0 |
| T15 | F20 `SKILL.md` | 按 ③3.5/3.8：§三骨架 dispatch 行补池形态 `--tier <档>`（先判档，指路 routing.md）；§五摘要补池形态一句与 `apply/<档>`/`tier=`；不复制判据表、不动红线 | `python3 -c "import re;s=open('agent/skills/spec-apply/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert '--tier' in s and 'pool' in s";` 退出 0 |
| T16 | F21 `coordination.md` | 按 ③3.8：§2 加 `tier` 行与 `POOL-MEMBER` 留痕；§3 判档/`--tier` 取参与登记；§4 第 0 条改 `apply/<档>`→`apply_<档>` 与池成员自证（行数不增）；§10 grep 常量补 `tier=`/`apply/<`；**文件内等量压缩**守 3800–6400 cp | `python3 -c "s=open('agent/skills/spec-apply/refs/coordination.md',encoding='utf-8').read();assert 3800<=len(s)<=6400,len(s);assert 'tier=' in s and 'apply_' in s and 'coord-inject:start' in s;seg=s.split('<!-- coord-inject:start -->')[1].split('<!-- coord-inject:end -->')[0];n=len([x for x in seg.strip().split(chr(10))]);assert 7<=n<=15,n"` 退出 0 |
| T17 | F22 `execution.md` | 按 F22 要点补 `[--tier <档>]`、`tier` 登记字段、`apply/<档>` 路由键、team/核对/下一批行池语义；**净压缩至 ≤8192 cp**（当前 8262 已越界） | `python3 -c "s=open('agent/skills/spec-apply/refs/execution.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '--tier' in s and 'tier=' in s";` 退出 0 |
| T18 | F23 `failure-modes.md` | 按 F23 要点补/改池失败行：tier 错误处置、`!STALE mapping=pool`、`ROUTE-MISSING key=apply_<档>`、池外 mismatch / 池内非本档 `POOL-MEMBER`、按档回退、mismatch 命令带 `--tier` | `python3 -c "s=open('agent/skills/spec-apply/refs/failure-modes.md',encoding='utf-8').read();assert len(s)<=8192,len(s);assert '--tier' in s and 'apply_' in s and 'POOL-MEMBER' in s";` 退出 0 |
| T19 | F24 `spec-workflow/SKILL.md` | §九补一句池形态注记与指针（仅注记，不复述判据/值） | `python3 -c "import re;s=open('agent/skills/spec-workflow/SKILL.md',encoding='utf-8').read();fm=re.match(r'^---\n.*?\n---\n\n',s,re.S).group(0);assert len(s)-len(fm)+343<=8192;assert 'pool' in s and 'apply_<' in s";` 退出 0 |

> ✅ **执行实测（批次 7 · 2026-12-22 · apply-7-1…7-6 六子代理并发 · 判档**全 light**——组判档机械套 ③3.8（六任务均 1 文件纯文档 + 静态验证句、heavy 不命中）· 核对 lead）**：T7.1 `refs/routing.md` +44/−22（**7412 cp**；判据表唯一权威源落地：口径澄清/「拿不准」机械定义/池缺档规则/池成员自证含 inherit 分支/逐档回退；品牌词唯一命中 = 既有 pi-ai 数据文件路径引用，非模型值）；T7.2 `SKILL.md` +2/−2（**4775 cp**，两处最小增量：§三先判档→`--tier`、§五池形态句）；T7.3 `coordination.md` +25/−24（**6332→6383 cp**，净增 51 ≤ 预算 68 余 17；注入段 9 行不增、A1「一致或 R=inherit → 开工」逐字在位；等量压缩来源 = §1 证据锚两处注释性从句与冗措辞，行为语义与溯源锚保留）；T7.4 `execution.md` +48/−48（**8262→8186 cp 越界修复** + 池语义换入 ~340cp 等量压缩；红线关键词 14 处保留：退出码断言/SKIPPED/硬停/重试一次/只读孙代理/真实凭据/提交隔离断言/分立提交/ROUTE-DRIFT）；T7.5 `failure-modes.md` +9/−5（3423→4258）；T7.6 `spec-workflow/SKILL.md` +1/−1（7350→7603，注记 253cp 预算内）。六回执 ROUTE-ACK 全一致（glm-5.3-flash = light 档主路由，池单键命中）。**判据表自组 8 起为判档权威源（refs/routing.md）**；登记簿 v4.1 schema 生效（池形态派发行 `tier=` 必填，自组 8 派发行起带 `tier=`——旧 v4 行 legacy 放行）。

### G8 规格增量与行为 GREEN（3 任务，依赖 G7）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T20 | F25 `specs/spec-apply/spec.md`（新建） | 按 F25 要点写 MODIFIED 5 个 Requirement（标题与当前主规格逐字一致；正文 ≤500 字符/Requirement；场景 WHEN/THEN 完整，保留未变场景 + 新增池场景）；若 auto-concurrency 已先归档，按当前主规格合入其语义后落本 delta | `openspec validate spec-apply-model-pool-routing --strict` 退出 0 且无 WARNING；并跑标题核对 `python3 -c "import re;d=open('openspec/changes/spec-apply-model-pool-routing/specs/spec-apply/spec.md',encoding='utf-8').read();m=open('openspec/specs/spec-apply/spec.md',encoding='utf-8').read();mod=d.split('## MODIFIED Requirements')[1].split('## ADDED Requirements')[0];t=re.findall(r'^### Requirement: (.+)$',mod,re.M);mt=set(re.findall(r'^### Requirement: (.+)$',m,re.M));assert all(x in mt for x in t),[x for x in t if x not in mt];print('titles-ok')"` 退出 0 |
| T21 | F26 `specs/spec-self-check/spec.md`（新建） | 按 F26 要点写 MODIFIED 4 个 Requirement（分步自检入口、混合路由授权、恢复摘要与当前组提取、快照生成与只读边界），标题逐字对齐主规格 | `openspec validate spec-apply-model-pool-routing --strict` 退出 0 且无 WARNING；标题核对 `python3 -c "import re;d=open('openspec/changes/spec-apply-model-pool-routing/specs/spec-self-check/spec.md',encoding='utf-8').read();m=open('openspec/specs/spec-self-check/spec.md',encoding='utf-8').read();mod=d.split('## MODIFIED Requirements')[1].split('## ADDED Requirements')[0];t=re.findall(r'^### Requirement: (.+)$',mod,re.M);mt=set(re.findall(r'^### Requirement: (.+)$',m,re.M));assert all(x in mt for x in t),[x for x in t if x not in mt];print('titles-ok')"` 退出 0 |
| T22 | 无（证据写 `/tmp/spec-apply-model-pool-routing-evidence/GREEN.md`） | 用更新后的 F19 对 T13 同一混合任务集重跑判档行为场景（判档输入四件齐）；断言三档按谓词逐项落位（light/standard/heavy 各一），登记行含 `tier=`，池外模型触发 `ROUTE-MISMATCH` 停手；不一致则回改 F19 重测（writing-skills REFACTOR） | `GREEN.md` 存在且记录：预期/实际 tier 三档逐项一致（3/3 命中）、`tier=` 留痕证据、池成员 ACK 与池外停手各 1 条断言；仓内 `git status --porcelain` 无证据文件 |

> ✅ **执行实测（批次 8 · 2026-12-22 · apply-8-1/8-2/8-3 · 判档 light · 核对 lead）**：T8.1 spec-apply delta 核对**零偏差零改动**（MODIFIED 5 标题逐字对主规格、validate 过）；T8.2 spec-self-check delta 净 **1 行**修正（「分步自检入口」引用名补「过期」二字对齐 ADDED 标题「dispatch 池档取参与池成员过期判定」；中途「并入 MODIFIED」试验方案接下行指示后**完全回滚**）。**验收句修正（用户拍板，落档笔误）**：tasks.md 8.1/8.2 标题核对句补 `.split('## ADDED Requirements')[0]` 截断（以 code-design G8 原句为准；delta ADDED 段为新增能力 Requirement、标题不在主规格属正常）。`openspec validate --strict` exit 0 无 WARNING（四 MODIFIED 正文 491/497/342/376 ≤500）。T8.3 **GREEN 门全达**：同一 6 任务集 18 次只读孙代理采样（提示内嵌判据表原文）——典型 **3/3**（T-doc=light / T-mid=standard / T-big=heavy）、边界 **B-exp 5/5**（口径澄清后落 standard）、**B-5 5/5**、**B-test 5/5**；RED 时 B-exp 1/5（未污染 0/4）、B-5 3/5 **全部收敛，REFACTOR 未触发**。四项行为断言在位：登记行 `tier=`（progress.md v4.1 派发行原文）、池成员 ACK（快照 footer + coordination.md §4 注入段 + routing.md 自证段三处 + dispatch 实测 + 本批回执样本）、池外停手（三处语义）、inherit ACK（注入段「一致或 R=inherit → 开工」逐字 + routing.md inherit 分支）。仓内零新增（untracked=0、证据零入库）；验收句 3 原文 `grep -cv evidence` 计数方向恒等于既有 M 行数（非归零语义），按验证意图补语义断言通过并留痕。**A6/A7 修正闭环验证：边界 ≥5 次采样 + 三项行为 RED→GREEN 对照全部落地。**

### G9 全量收口（1 任务）

| 任务 | 文件 | 实现要点 | 验证 |
| --- | --- | --- | --- |
| T23 | 无（只读门禁） | 全量回归：单测全绿（含修掉的既有失败）、静态路由自检、规格校验、长度门、git 洁净 | 见下方「T23 门禁命令」整段退出 0 |

**T23 门禁命令（整段退出 0）**

```bash
node --test tools/spec-check/test
node tools/spec-check/bin/route-check.mjs | grep -q 'VERDICT ok-static'
openspec validate spec-apply-model-pool-routing --strict
git diff --check
python3 - <<'PY'
import re
def rlen(p):
    s = open(p, encoding='utf-8').read()
    m = re.match(r'^---\n.*?\n---\n\n', s, re.S)
    return len(s) - len(m.group(0)) + 343 if m else len(s)
assert rlen('agent/skills/spec-apply/SKILL.md') <= 8192
assert len(open('agent/skills/spec-apply/refs/routing.md', encoding='utf-8').read()) <= 8192
c = len(open('agent/skills/spec-apply/refs/coordination.md', encoding='utf-8').read())
assert 3800 <= c <= 6400, c
assert len(open('agent/skills/spec-apply/refs/execution.md', encoding='utf-8').read()) <= 8192
assert len(open('agent/skills/spec-apply/refs/failure-modes.md', encoding='utf-8').read()) <= 8192
assert rlen('agent/skills/spec-workflow/SKILL.md') <= 8192
print('lengths-ok')
PY
```

---

## ⑥ 设计假设与未决项

### 假设

- **A1 白名单覆盖（已核对）**：decisions Q3 的池路由全部在 `dsh/profiles/web/cordis.patch.yml` 的 `allowedModels`（`:258-277`）：`zai-coding-cn/glm-5.4`、`deepseek-official/deepseek-flash`、`opencode-go/deepseek-v4.1-flash`、`zai-coding-cn/glm-5.3-flash`；不动 profile。
- **A2 `--model` 语法不扩**：Q5 整池扁平下发 `--model apply=<p/m>` 仍由 `parseModelOverride` 解析（键 `apply` 在 `mapping.models` 内），`dsh/commands/spec-apply.md` 的 argument-hint 保持有效；不支持 `apply/<档>` 键。
- **A3 快照键正则兼容**：`parseSnapshot` 的 `[A-Za-z_]+` 已能捕获 `apply_light` 等下划线键；需改的是静态 key 白名单与序列化/派生，不是 token 正则（explore A2 的「正则无需改动」仅对 token 正则成立，白名单必改）。
- **A4 registry 解析器零改动**：`lib/registry.mjs` 以 `|` 切字段、任意 `key=value` 入 `fields`，`tier` 自动保留；不新增 tier 值校验（避免阻断旧行/拼写审计走 skill 层）。
- **A5 spec-plan/spec-done 不回归**：`apply` 不被 spec-plan 消费（其 `refs/routing.md:17` 亦明确），`verify` 不池化；`route-check` 仍逐键核对全映射，规划键结果不变（`mapping=8` 仍为模型键数，`allowedModels=8` 不变）。
- **A6 `--print-providers` 输出 provider 集合不变**：池值引用的 provider 与现映射已用 provider 重合（zai-coding-cn/opencode-go/deepseek-official），`providerCount=3` 仍成立；仅 keys 列新增 `apply.light`/`apply.standard`/`apply.heavy`（及对应 fallback key）。
- **A7 扁平快照兼容输出**：T2/T4 必须保证扁平映射的派发 stdout 行序/文案与现实现逐字一致（tests 在临时扁平映射上回归）；池新增只影响池形态。
- **A8 与在途变更 `spec-apply-auto-concurrency` 的重叠与漂移处置（decisions Q4）**：
  - 文件级重叠：`spec-apply/SKILL.md`、`refs/coordination.md`、`refs/execution.md`、`refs/failure-modes.md`、`spec-workflow/SKILL.md`、`tools/spec-check/bin/preflight-apply.mjs`、`bin/recover.mjs`、`test/cli.preflight-apply.test.mjs`、`test/cli.recover.test.mjs`、`test/integration.test.mjs`、`tools/spec-check/README.md`、`dsh/README.md`；语义重叠：两变更的 `spec-apply`/`spec-self-check` delta 针对同一批 Requirement 标题（登记簿 v4、恢复摘要、入口自检）。不重叠：F1–F4/F7（mapping/snapshot/routes/dispatch/route-check 及对应单测）、F8 YAML。
  - 任务基线：以当前主工作区为基线、内容锚不锁行号；执行顺序接续时用户定。任一顺序下，**后执行者**在动每个重叠文件前先读当前内容/当前主规格，按本设计**意图**合入（不是按行号覆盖），保留对方已落语义（如 auto-concurrency 的 `WINDOW`/`TASK`/`范围：`/波次术语，或本变更的 `tier`/池键/判档判据），再跑该文件验证；delta 落档前读主规格与在途 delta，冲突时以「两能力语义并存」方式重写 delta 相关 Requirement 再 `openspec validate --strict`。
  - 长度重叠：`execution.md` 与 `coordination.md` 两变更都要压/守长度；后执行者以当时基线重新计 len 并守住 8192 / 3800–6400，不依赖对方压缩结果。
- **A9 基线失败归属**：`cli.route-check.test.mjs` 的 `provider=zcode-plan` 失败在本变更前已存在（实测 78/79）；T10 把断言更新为池形态 provider 断言，属测试适配而非「修复产品缺陷」，最终门禁以全绿为准。
- **A10 不做范围之外**：不做脚本自动复杂度判定、不做 tasks.md 预打标、不池化规划/verify、不改 DSH 白名单机制、不改主会话模型切换；`dsh/README.md`/`failure-modes.md` 两文件触达仅文档同步。

### 未决项

- 无。decisions.md Q1–Q7 全部已决；设计细化未发现需推翻或重开收敛的结论。设计层面已自决的细节（池成员判定只作用于池形态 apply 键、池缺档取档规则、`tier=` 仅在池形态必填、形态切换 history 摘要）均记录在 ③/④，落档分歧点无需再提问。

---

## 待决问题

无。

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：/tmp/spec-flow/spec-apply-model-pool-routing/challenge.md（只此一份，只读攻击零写入）
- 路由：challenge=zai-coding-cn/glm-5.4（自证 ROUTE-ACK model=glm-5.4，与派发参数一致，无回退）
- 档位：L2（触达面 >2 文件且含新接口，同 1.7 判据；派发 fresh 具名 challenge 子代理）
- 覆盖：触达面 26 项，攻击覆盖 26 项（另覆盖 ③ 接口 9 节与 ④ 决策 15 条；基线 79/78/1 已复现）
- 攻击点：15 条（翻案级 0 / 修正级 8 / 记录级 7）
- 关键证据：A1 池自证丢 `inherit` 分支（`refs/routing.md:31` 现契约「一致/inherit→ACK」vs ③3.8 无 inherit 出口，逐档回退②在池形态形同虚设）；A2 混合形态快照读侧未定义（`snapshot.mjs:56-91` 无混合检测、footer 明文认可手改）；A3 `source=--model` 是粗粒度戳记（`preflight-apply.mjs:166` 按 `overrides.size` 戳记）留绕过判档口子；A4 ③3.7 写宽改变扁平 `--model` 输出（`routes.mjs:47-67` override 时 fallback 项照产）；A5 判据表 3 条谓词不可观察；A6/A7 行为测试不满足 writing-skills 重复/方差与 RED 覆盖门槛；A8 工作区既有未提交 lineB hunk 会被 T10 整文件提交吞入（`git diff -- dsh/spec-workflow.yaml` 可复现）
- 结论：部分修正——架构幸存（池 schema / 判档主体 / 池成员判定 / 快照键命名方向均过攻击），8 处修正级局部落点需改，无翻案级
- 处置：修正级 A1（自证契约补 `inherit` 分支：footer / ③3.8 / 注入段第 0 条 + F12 断言 + T22 场景）/ A2（`parseSnapshot` 对混合形态记 problems exit 2 + ③3.5/③3.9 补行 + F12/F14 用例）/ A3（快照 meta 增 `overrides=<键列表>`，dispatch 仅 `source=--model ∧ overrides∋apply` 才跳过 STALE + F14/F16 用例）/ A4（③3.7 限定池映射、扁平输出逐字不变 + F15 扁平回归断言）/ A5（判据表主观谓词换可观察代理 + 「拿不准」=判档输入缺失或 heavy/light 同时命中）/ A6（T13/T22 边界任务各 ≥5 次采样，GREEN 门=边界 ≥4/5 一致 + 典型 3/3）/ A7（T13 补三项行为 RED：注入段自证、dispatch 无 --tier、登记无 tier=）/ A8（T10 前置处置 lineB hunk + `git diff --cached` 暂存断言）——并入落档 design.md/tasks.md 最小改动面；记录级 A9–A15 作遗留风险条目随落档（A9 YAML 改值不触发 STALE 可选 note=tier-drift / A10 池内降档建议呈证汇总 / A11 standard 回退落低档模型 / A12 措辞统一逐任务 / A13 缺档错误码处置指引与 judged= 留痕 / A14 delta 生成时机统一为落档期 / A15 preflight-recover 扁平派生仅单测覆盖）
- 未触发、降档依据：未触发（正常派发）；无降档；翻案级 0 无上浮裁决；A8 的 lineB hunk 处置并入落档分歧点提问

1.75 未触发：C1 不成立——触达面为 skill 文档/规格 delta/零依赖 node 脚本/YAML 配置，无页面、组件、布局或视觉改版（命中 ui-demo 排除表「纯后端 / CLI / 数据迁移 / 配置 / 脚本」行）。
