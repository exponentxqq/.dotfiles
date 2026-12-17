---
name: computer-use
description: Use when 需要操控 Linux 桌面（Hyprland/Wayland）——打开应用、点击、输入、跨工作区整理窗口、桌面自动化、看屏幕内容并操作 UI。触发词：操控桌面、桌面自动化、computer use、控制鼠标、点一下、帮我在钉钉里、打开应用、整理窗口、截屏操作。
---

# 桌面操控（Hyprland + computer-use MCP）

## 概述

通过本地 MCP server `computer-use`（zavora-ai v8.0.1，38 工具）操控 Hyprland 桌面。
核心原则：**语义优先于像素，确定性优先于模拟**——能用语义/窗口 API 拿到的信息绝不用视觉猜，
能用窗口管理 API 完成的操作绝不模拟鼠标。

## 环境事实（已固化，勿重复侦察）

> ⚠️ dotfiles 双机共用。开工先 `hyprctl monitors` 判别当前机器，坐标校准结论**不可跨机复用**。

| 项 | 双屏机 | 笔记本 |
| --- | --- | --- |
| 桌面 | Hyprland 0.57.2（Lua 配置/IPC），双屏拼接 **3840x1080**（左 HDMI-A-1 0-1920，右 DP-1 1920-3840），scale 1 | Hyprland 0.57.2，单屏 eDP-1 **2880x1800 scale 1.2**（逻辑 2400x1500） |
| MCP server | `computer-use`（stdio，`/usr/bin/npx -y @zavora-ai/computer-use-mcp@8.0.1`，权限全局放行）。⚠️ 必须宿主绝对路径：裸 `npx` 会被 `~/develop/docker/bin` 包装拉进容器，容器内无桌面访问 | 同左 |
| 输入注入 | ydotool（socket `/run/user/1000/.ydotool_socket`，已配进 MCP env）。⚠️ click/key/type/scroll 的唯一后端，不可退役；`mouse_move` 已退役改走原生 | 同左 |
| 坐标校准 | ~~cu-shim~~ 已退役（修 ydotool 绝对坐标 2x 映射，仅该机适用）。本机 ydotool 映射需实测：C1 三点对账（笔记本 scale 1.2，预期偏移模式不同于 2x） | 待实测 |

**统一策略（双机通用）**：ydotool 注入坐标恒有**精确 2x 偏移**（两机实测一致，与 scale 无关；超界 clamp 至逻辑分辨率）——zavora `click`/`mouse_move` 传坐标前**一律 ÷2**。光标移动优先走原生 `hyprctl dispatch "hl.dsp.cursor.move({ x = N, y = N })"`（compositor 坐标系，无需 ÷2）。⚠️ v8 `click.coordinate` 必填，无「当前位置点击」模式。每步行动后用 `hyprctl cursorpos` / `list_windows` 对账（`effect: unverified` 不采信）。
| 窗口枚举 | `hyprctl clients -j`（JSON：class/title/at/size/workspace/pid） |
| 原生光标移动 | `hyprctl dispatch "hl.dsp.cursor.move({ x = N, y = N })"`（比 ydotool 更优，无映射问题） |
| 主模型视觉 | ❌ 本模型不支持图像输入 → 需要看像素时**必须派 vision 子代理**（glm-5.3-flash） |

## 工具用法要点

1. **参数格式**（v8）：坐标用 `coordinate: [x, y]` 数组（不是 x/y）。
2. **行动后必验证**：动作返回带 `effect: unverified`（输入已投递但无确认）。
   每次点击/输入后用 `cursor_position` / `list_windows` / `observe` 确认效果，不匹配则重新感知再试。
3. **语义优先路径**（零截图依赖，优先用）：
   - `list_windows` → 拿全部窗口几何/标题/class，先调它
   - `observe` / `get_app_capabilities` → AT-SPI 无障碍树，能直接读到控件名/状态/坐标并调用控件自身动作
   - **聚焦窗口：`click` 其可见区域中心**（坐标来自 observe/list_windows 的 bounds）。⚠️ `activate_window`/`activate_app` 在 Hyprland 0.57.2 不可用（上游 selector/dispatch 双 bug），勿用
   - `open_application` 可启动应用但无法传文件参数；启动确认用 `list_windows` 差集
4. **视觉桥**（需要看像素时）：
   ```
   screenshot（返回文件路径）→ 派 vision 子代理：
     "read <路径>，找到 <目标描述>，返回中心坐标 [x,y] + 边界框 + 所见文本（全图坐标系，3840x1080）"
   → 拿坐标 → click
   ```
   vision 只回紧凑结构化结果，整图不进本上下文。
5. **长文本输入**：`write_clipboard` + `key ctrl+v`，比逐字 type 快且稳。

## ⚠️ 截图管线当前不可用（上游 bug）

**症状**：`screenshot`/`zoom` 失败；系统 `grim` 命令挂死（10s+ 无响应）。
**根因**：Hyprland 0.57.2 + Intel i915 的 ext-image-copy-capture 帧管线死锁（上游 #14123/#14303，
修复已进 main 分支，截至 2026-12 未发版）。reload/重启 portal 无法恢复，**需注销重登清状态，且会复发**。
**恢复自检**：`timeout 6 grim /tmp/t.png` 成功即恢复。
**期间策略**：纯语义模式工作（上述第 3 条），需要看像素的任务告知用户当前受限。

## 安全负面清单（禁止，除非用户明确逐次确认）

- 锁屏 / 注销 / 关机 / 重启 compositor
- sudo / 系统配置修改
- 支付 / 转账 / 邮件发送 / 聊天软件给人发消息
- 浏览器密码管理器、 Credential 相关窗口（zavora policy 默认屏蔽敏感应用）
- `rm` / `git push --force` / 删除类确认对话框

## 人机共存

- 光标全局唯一：开始桌面操作前先用 `hyprctl notify`（或 `notify-send`）提示用户「agent 即将操作桌面」
- 用户在用电脑时避免并行操作；长任务放通知里告知进度
- 紧急停止：`ctrl+alt+escape`（zavora 熔断键，Linux 需启用 status card）

## 配套文件

| 文件 | 用途 |
| --- | --- |
| [cases.md](cases.md) | 验收用例库（编号逐项执行，记录结果） |
