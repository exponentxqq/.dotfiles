-- Hyprland 配置 (Lua, 0.57+)
-- 目标机器: MacBook Pro 2016 15" (MacBookPro13,3) / 桌面机 Intel UHD 630 (HDMI-A-1 + DP-1)
-- 机型检测在 conf/common.lua: A 读 DMI product_name -> B ~/.config/hypr/machine.lua -> C error() 上浮
-- 由 hyprland.conf 迁移而来, 键位习惯参考仓库中 i3/config: $mod=Super(cmd⌘), vim 风格 hjkl, gaps 7/3
--
-- 模块化: 显式相对路径 require("./conf/...") 以本文件所在目录为基准 (源码实锤:
-- isExplicitRequirePath → absolutePath(mainConfigPath) → 补 .lua); reload 时自动清
-- package.loaded 重载全部模块, 单模块报错经 configerrors 上浮可见

require("./conf/common")             -- 机型检测 (mod / is_macbook) — 最先, 各模块依赖
require("./conf/monitors")
require("./conf/env")
require("./conf/autostart")
require("./conf/appearance")
require("./conf/input")
require("./conf/dropterm")           -- 下拉终端全套 (绑定/事件/动画/规则)
require("./conf/keybinds/apps")
require("./conf/keybinds/windows")
require("./conf/keybinds/groups")
require("./conf/keybinds/workspaces")
require("./conf/keybinds/submaps")
require("./conf/rules")
