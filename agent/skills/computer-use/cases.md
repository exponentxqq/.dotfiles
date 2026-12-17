# computer-use 验收用例库

> 规程：按编号逐项执行，结果记入「最近运行」。截图管线恢复前，含视觉的用例标记 SKIP。
> 每条用例的验证必须拿外部事实（hyprctl cursorpos / clients -j / 文件存在性）对账，不采信工具自述。

## 用例

### C1 光标移动精度（坐标校准回归）
- 操作：MCP `mouse_move` 到 3 个点：(800,500)、(2600,400)、(100,1000)
- 验证：每次 `hyprctl cursorpos` 与目标差 ≤ 2px
- 最近运行：2026-12-17 ✅ 三点全过（(800,500)→(800,500)，shim 生效）

### C2 点击链路
- 操作：MCP `click` 到桌面空白区 (40,700)
- 验证：`hyprctl cursorpos` = (40,700)±2，无意外窗口被激活
- 最近运行：2026-12-17 ✅

### C3 窗口语义枚举
- 操作：MCP `list_windows` + `hyprctl clients -j`
- 验证：两者窗口集合一致（数量、几何、标题）
- 最近运行：待跑

### C4 语义操作（AT-SPI）
- 操作：`observe` 读目标窗口控件树（feh 图片窗口测试：正确返回 windowId/几何 + "图片无控件，按坐标操作"）
- 验证：返回结构化窗口信息（AT-SPI 链路健康）
- 最近运行：2026-12-17 ✅（AT-SPI 工作；feh 这类无控件应用会如实降级到坐标模式）

### C5 打开应用并等待窗口
- 操作：`open_application`（bundle_id）→ 等窗口
- 已知限制：无法给应用传文件参数（feh 无图参数会退出）；「等窗口映射」在 Hyprland 上报 note（桌面不允许列程序），需自行 `list_windows` 轮询确认
- 最近运行：2026-12-17 ⚠️ launched:true 但窗口等待机制受限；应用启动验证改用 `list_windows` 差集

### C6 文本输入（剪贴板路径）
- 操作：聚焦文本框 → `write_clipboard "computer-use test"` → `key ctrl+v`
- 验证：应用内 `observe` 读控件值（截图挂时）或截图确认
- 最近运行：待跑

### C7 截图视觉桥（⚠️ 依赖截图管线恢复）
- 操作：`screenshot` → 派 vision 子代理读图返坐标 → `click` 该坐标
- 验证：点击后 UI 状态变化（窗口焦点/控件状态）
- 最近运行：SKIP（上游 bug，恢复后先跑 `timeout 6 grim /tmp/t.png` 自检）

### C8 聚焦窗口
- 操作：⚠️ `activate_window`/`activate_app` 在 Hyprland 0.57.2 上**不可用**（它调传统 hyprctl dispatch；且本版窗口 selector 解析对 address:/pid:/class: 全部失效——上游双重 bug）
- **替代方案**：`click` 窗口可见区域中心（坐标来自 `observe`/`list_windows` 的 bounds）→ 聚焦
- 验证：`hyprctl activewindow -j` class 匹配
- 最近运行：2026-12-17 activate 确认挂；click 聚焦方案待跑

### C8b 跨工作区移动窗口
- 操作：`hyprctl dispatch "hl.dsp.window.move({ window = <对象或selector>, workspace = N })"`（0.57 Lua 语法，见 skill 附注）
- 验证：`hyprctl clients -j` 中该窗口 workspace 已变
- 最近运行：待跑

## 已知问题登记

| 编号 | 问题 | 状态 |
| --- | --- | --- |
| K1 | Hyprland 0.57.2 + i915 截图管线死锁（上游 #14123/#14303） | 等上游发版；重登可临时恢复但会复发 |
| K2 | ydotool 0.1.9 绝对坐标 2x 映射 | ✅ 已由 cu-shim 校准（分辨率变更时需复核系数） |
| K3 | zavora doctor 的 clipboard 检查报 pbcopy ENOENT（疑似其 Linux 检查 bug） | 观察：实际 read/write_clipboard 工具未验证是否受影响 |
| K4 | zavora 的 activate_window/activate_app 挂（传统 hyprctl dispatch + 0.57 selector 全形式失效，上游双重问题） | 用 click 窗口中心聚焦替代（C8） |
| K5 | open_application 无法传文件参数；等窗口映射在 Hyprland 受限 | 用 `list_windows` 差集验证启动 |

## 0.57 Lua 语法速查（skill 附注，经实测验证）

```sh
# ✅ 合成器原生光标移动（无 ydotool 映射问题，比 ydotool 更优）
hyprctl dispatch "hl.dsp.cursor.move({ x = 900, y = 600 })"
# ✅ 查窗口（表选择器）
hyprctl repl "local ws=hl.get_windows({ class = 'feh' }) return #ws"
# ❌ 传统 dispatch 语法全部失效（exit 7）：dispatch focuswindow/movecursor exact ...
# ❌ 窗口 selector 字符串（address:/pid:/class:）在此版全部 "window not found"（上游 bug）
# 参考: https://wiki.hypr.land/0.57.0/configuring/core/dispatchers/
```
