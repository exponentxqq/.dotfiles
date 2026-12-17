-- 应用类快捷键: 启动器 / 常用应用 / 会话 / 音量 / 亮度 / 截图 / 剪贴板

local common = require("./conf/common")
local mod = common.mod
local is_macbook = common.is_macbook

-- --- 启动器 / 终端 ---
hl.bind(mod .. " + RETURN", hl.dsp.exec_cmd("kitty"))
hl.bind(mod .. " + D", hl.dsp.exec_cmd("fuzzel"))
-- albert 聚合工作台 (i3 肌肉记忆; 插件: 计算器/hash/datetime/obsidian/IDE项目/AUR; fuzzel 专职启动器+脚本菜单管道)
hl.bind("ALT + SPACE", hl.dsp.exec_cmd("albert toggle"))
-- 重启状态栏 (对应 i3 的 $mod+b)
hl.bind(mod .. " + B", hl.dsp.exec_cmd("~/.config/hypr/script/restart-waybar.sh"))

-- --- 常用应用 (对齐 i3: $mod+z/x/c/v; 未安装的应用按键无反应) ---
hl.bind(mod .. " + Z", hl.dsp.exec_cmd("jetbrains-toolbox"))
hl.bind(mod .. " + X", hl.dsp.exec_cmd("google-chrome-stable"))
hl.bind(mod .. " + C", hl.dsp.exec_cmd("slack"))
hl.bind(mod .. " + V", hl.dsp.exec_cmd("feishu"))

-- --- 会话 ---
hl.bind(mod .. " + SHIFT + C", hl.dsp.reload_config())                -- hyprctl reload
hl.bind(mod .. " + SHIFT + E", hl.dsp.exit())                         -- hyprctl dispatch exit
hl.bind(mod .. " + CTRL + L", hl.dsp.exec_cmd("pidof hyprlock || hyprlock"))

-- --- 音量备用键 (对齐 i3: $mod+= / - / . ; Touch Bar 黑屏时的主力音量键) ---
-- 注: Hyprland 0.57.2 对「SHIFT+符号键」的 bind 匹配失效 (super+shift+= 不触发), 故升音量用 $mod+=
hl.bind(mod .. " + equal",  hl.dsp.exec_cmd("pactl set-sink-volume @DEFAULT_SINK@ +5%"))
hl.bind(mod .. " + minus",  hl.dsp.exec_cmd("pactl set-sink-volume @DEFAULT_SINK@ -5%"))
hl.bind(mod .. " + period", hl.dsp.exec_cmd("pactl set-sink-mute @DEFAULT_SINK@ toggle"))

-- --- 音量/亮度 (Mac 键盘 F10-F12; locked=锁屏时生效, repeating=长按重复) ---
hl.bind("XF86AudioRaiseVolume", hl.dsp.exec_cmd("pactl set-sink-volume @DEFAULT_SINK@ +10%"), { locked = true, repeating = true })
hl.bind("XF86AudioLowerVolume", hl.dsp.exec_cmd("pactl set-sink-volume @DEFAULT_SINK@ -10%"), { locked = true, repeating = true })
hl.bind("XF86AudioMute",        hl.dsp.exec_cmd("pactl set-sink-mute @DEFAULT_SINK@ toggle"),     { locked = true })
hl.bind("XF86AudioMicMute",     hl.dsp.exec_cmd("pactl set-source-mute @DEFAULT_SOURCE@ toggle"), { locked = true })
if is_macbook then
    hl.bind("XF86MonBrightnessUp",   hl.dsp.exec_cmd("brightnessctl set 5%+"), { locked = true, repeating = true })
    hl.bind("XF86MonBrightnessDown", hl.dsp.exec_cmd("brightnessctl set 5%-"), { locked = true, repeating = true })
end

-- --- 截图 (flameshot, 走 xdg-desktop-portal-hyprland; 旧 grim+slurp 脚本已退役) ---
hl.bind(mod .. " + SHIFT + X", hl.dsp.exec_cmd("flameshot gui"))
hl.bind(mod .. " + SHIFT + A", hl.dsp.exec_cmd("flameshot full"))

-- --- 剪贴板历史 (i3 无对应; Super+C 已对齐 i3 留给 slack) ---
hl.bind(mod .. " + SHIFT + V", hl.dsp.exec_cmd("~/.config/hypr/script/clipboard.sh"))
