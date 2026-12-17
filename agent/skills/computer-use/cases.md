# computer-use 验收用例库

> 规程：按编号逐项执行，结果记入「最近运行」。截图管线恢复前，含视觉的用例标记 SKIP。
> 记录必须标注机器（双屏机 / 笔记本），坐标校准结论不可跨机复用。
> 每条用例的验证必须拿外部事实（hyprctl cursorpos / clients -j / 文件存在性）对账，不采信工具自述。

## 用例

### C1 光标移动精度（坐标校准回归）
- 操作：MCP `mouse_move` 到 3 个点：(800,500)、(2600,400)、(100,1000)
- 验证：每次 `hyprctl cursorpos` 与目标差 ≤ 2px
- 最近运行：2026-12-17 ✅ 三点全过（(800,500)→(800,500)，shim 生效）
- 最近运行：2026-12-17 笔记本（eDP-1 2880x1800 scale 1.2，cu-shim 已退役）：发送 (800,500)→实际 (1600,1000)，**精确 2x**；超界 clamp 至逻辑分辨率 2400x1500；÷2 逆推发送 (400,250)→(800,500) 精确命中 ✅。**两机共用 2x 系数（与 scale 无关），agent 调用前坐标 ÷2**

### C2 点击链路
- 操作：MCP `click` 到桌面空白区 (40,700)
- 验证：`hyprctl cursorpos` = (40,700)±2，无意外窗口被激活
- 最近运行：2026-12-17 ✅
- 最近运行：2026-12-17 笔记本：click 带坐标走 ydotool，**2x 偏移同 mouse_move**；v8 schema `coordinate` 必填，**无「当前位置点击」模式**→「原生移动+click 当前位置」策略不成立。落地策略：agent 调 `click`/`mouse_move` 前坐标 ÷2（见 C1），或优先用语义路径（observe ref / list_windows）绕开像素坐标

### C3 窗口语义枚举
- 操作：MCP `list_windows` + `hyprctl clients -j`
- 验证：两者窗口集合一致（数量、几何、标题）
- 最近运行：待跑
- 最近运行：2026-12-17 笔记本 ✅ 空桌面 0=0；open kitty 后 1=1（x5,y45 2390x1450 逐位一致）

### C4 语义操作（AT-SPI）
- 操作：`observe` 读目标窗口控件树（feh 图片窗口测试：正确返回 windowId/几何 + "图片无控件，按坐标操作"）
- 验证：返回结构化窗口信息（AT-SPI 链路健康）
- 最近运行：2026-12-17 ✅（AT-SPI 工作；feh 这类无控件应用会如实降级到坐标模式）
- 最近运行：2026-12-17 笔记本 ✅ kitty observe → `route:image` 如实降级（自绘无控件，与双屏机行为一致）；**截图管线返回图像成功——K1 截图死锁不适用本机**

### C5 打开应用并等待窗口
- 操作：`open_application`（bundle_id）→ 等窗口
- 已知限制：无法给应用传文件参数（feh 无图参数会退出）；「等窗口映射」在 Hyprland 上报 note（桌面不允许列程序），需自行 `list_windows` 轮询确认
- 最近运行：2026-12-17 ⚠️ launched:true 但窗口等待机制受限；应用启动验证改用 `list_windows` 差集
- 最近运行：2026-12-17 笔记本 ✅ kitty launch + 窗口映射确认（list_windows 差集）；⚠️ X-only 应用（lstopo）启动即退——本机无 xwayland（见 K6），测试对象须选 Wayland 原生应用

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
| K1 | Hyprland 0.57.2 + i915 截图管线死锁（上游 #14123/#14303） | **仅双屏机**（2026-12-17 笔记本实测截图管线健康）；双屏机：等上游发版，重登可临时恢复但会复发 |
| K2 | ydotool 0.1.9 绝对坐标映射偏移（双屏机 2x；笔记本 scale 1.2 待实测） | cu-shim 已退役（MCP PATH 不再前缀）；统一策略见 SKILL.md：移动走原生 `hl.dsp.cursor.move`，click 用 `hyprctl cursorpos` 对账 |
| K3 | zavora doctor 的 clipboard 检查报 pbcopy ENOENT（疑似其 Linux 检查 bug） | 观察：实际 read/write_clipboard 工具未验证是否受影响 |
| K4 | zavora 的 activate_window/activate_app 挂（传统 hyprctl dispatch + 0.57 selector 全形式失效，上游双重问题） | 用 click 窗口中心聚焦替代（C8） |
| K5 | open_application 无法传文件参数；等窗口映射在 Hyprland 受限 | 用 `list_windows` 差集验证启动 |
| K6 | ~~笔记本缺 xwayland~~ **误判已纠正**：`xorg-xwayland` 已装且随 Hyprland 运行（display **:1**；`:0` 是 SDDM greeter 的，普通用户连不上）。spawn 图形/X 应用时 `DISPLAY=:1` 才对，连 `:0` 会报 "Authorization required"。真 X-only 应用：albert、steam、chipass；chrome/wechat 走 XWayland 兜底 | 无需动作；DISPLAY 一律 `:1`（已写入 MCP env） |
| K7 | opencode 从 TTY 启动时 MCP 子进程缺桌面环境（zavora 读不到屏幕尺寸） | 已在 MCP env 兜底 `WAYLAND_DISPLAY`/`DISPLAY`/`XDG_RUNTIME_DIR`（opencode 重启生效） |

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
