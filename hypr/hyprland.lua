-- Hyprland 配置 (Lua, 0.57+)
-- 目标机器: MacBook Pro 2016 15" (MacBookPro13,3) / 桌面机 Intel UHD 630 (HDMI-A-1 + DP-1)
-- 机型检测 detect_is_macbook(): A 读 DMI product_name -> B ~/.config/hypr/machine.lua -> C error() 上浮
-- 由 hyprland.conf 迁移而来, 键位习惯参考仓库中 i3/config: $mod=Super(cmd⌘), vim 风格 hjkl, gaps 7/3

local mod = "SUPER"

local function detect_is_macbook()
    local ok, f = pcall(function() return io.open("/sys/class/dmi/id/product_name", "r") end)
    if ok and f then
        local name = f:read("*l") or ""
        f:close()
        if #name > 0 then return name:match("^MacBookPro") ~= nil end
    end
    local home = "/home/xuqinqin"
    pcall(function() home = os.getenv("HOME") or home end)
    local ok2, m = pcall(dofile, home .. "/.config/hypr/machine.lua")
    if ok2 and type(m) == "table" and type(m.is_macbook) == "boolean" then
        return m.is_macbook
    end
    error("[hyprland.lua] 无法识别机型: io 读 DMI 失败且 machine.lua 不可用；请运行 hypr/install.sh 或上浮重议")
end
local is_macbook = detect_is_macbook()

------------------
---- 显示器 ----
------------------
-- 机型分支: MacBook 内屏 eDP-1 Retina 2880x1800 缩放 1.2x; 桌面机 HDMI-A-1 (左, 0x0) + DP-1 (右, 1920x0)
if is_macbook then
    hl.monitor({
        output   = "eDP-1",
        mode     = "2880x1800@60",
        position = "0x0",
        scale    = 1.2,
    })
else
    hl.monitor({
        output   = "HDMI-A-1",
        mode     = "preferred",
        position = "0x0",
        scale    = 1,
    })
    hl.monitor({
        output   = "DP-1",
        mode     = "preferred",
        position = "1920x0",
        scale    = 1,
    })
end

-----------------------------
---- 环境变量 (输入法等) ----
-----------------------------
hl.env("GTK_IM_MODULE", "fcitx")
hl.env("QT_IM_MODULE", "fcitx")
hl.env("XMODIFIERS", "@im=fcitx")
hl.env("SDL_IM_MODULE", "fcitx")
if is_macbook then
    -- 2x 缩放下光标大小
    hl.env("XCURSOR_SIZE", "24")
end
-- Electron 应用优先走 Wayland
hl.env("ELECTRON_OZONE_PLATFORM_HINT", "auto")

------------------
---- 自启动 ----
------------------
hl.on("hyprland.start", function()
    hl.exec_cmd("waybar")
    hl.exec_cmd("mako")
    hl.exec_cmd("hyprpaper")
    hl.exec_cmd("hypridle")
    hl.exec_cmd("fcitx5 -d --replace")
    hl.exec_cmd("systemctl --user start hyprpolkitagent.service")
    -- 剪贴板历史 (cliphist)
    hl.exec_cmd("wl-paste --type text --watch cliphist store")
    hl.exec_cmd("wl-paste --type image --watch cliphist store")
end)

------------------
---- 外观 ----
------------------
hl.config({
    general = {
        gaps_in  = 7,
        gaps_out = 3,
        border_size = 2,
        col = {
            active_border   = { colors = { "rgba(7aa2f7ff)", "rgba(bb9af7ff)" }, angle = 45 },
            inactive_border = "rgba(3b4261aa)",
        },
        layout = "dwindle",
        resize_on_border = true,
        allow_tearing = false,
    },
    decoration = {
        rounding = 10,
        active_opacity = 1.0,
        inactive_opacity = 0.97,
        blur = {
            enabled = true,
            size = 6,
            passes = 2,
            new_optimizations = true,
            ignore_opacity = true,
        },
        shadow = {
            enabled = true,
            range = 12,
            render_power = 3,
            color = 0x66000000,   -- rgba(00000066) = ARGB
        },
    },
    dwindle = { preserve_split = true },
    master  = { new_status = "master" },
    misc = {
        disable_hyprland_logo = true,
        mouse_move_enables_dpms = true,
        key_press_enables_dpms = true,
        focus_on_activate = true,
    },
})

------------------
---- 动画 ----
------------------
hl.curve("easeOut", { type = "bezier", points = { {0.16, 1}, {0.3, 1} } })
hl.animation({ leaf = "windows",    enabled = true, speed = 5, bezier = "easeOut" })
hl.animation({ leaf = "windowsOut", enabled = true, speed = 5, bezier = "default", style = "popin 80%" })
hl.animation({ leaf = "fade",       enabled = true, speed = 5, bezier = "default" })
hl.animation({ leaf = "workspaces", enabled = true, speed = 4, bezier = "easeOut", style = "slide" })
hl.animation({ leaf = "layers",     enabled = true, speed = 3, bezier = "default" })

------------------
---- 输入 ----
------------------
-- Mac 键盘 (hid_apple): cmd⌘ -> Super, option⌥ -> Alt
local input = {
    kb_layout = "us",
    follow_mouse = 1,
    sensitivity = 0,
}
if is_macbook then
    input.touchpad = {
        natural_scroll = true,
        tap_to_click = true,
        clickfinger_behavior = true,
        disable_while_typing = true,
    }
end
hl.config({
    input = input,
})

if is_macbook then
    -- 触摸板三指横滑切工作区
    hl.gesture({ fingers = 3, direction = "horizontal", action = "workspace" })
end

-- grim 截图免密码提示
hl.permission("/usr/(bin|local/bin)/grim", "screencopy", "allow")

------------------
---- 快捷键 ----
------------------

-- --- 启动器 / 终端 ---
hl.bind(mod .. " + RETURN", hl.dsp.exec_cmd("kitty"))
hl.bind(mod .. " + D", hl.dsp.exec_cmd("fuzzel"))
-- 下拉终端 (对应 i3 的 tdrop)
hl.bind(mod .. " + grave", hl.dsp.exec_cmd("~/.config/hypr/script/dropterm.sh"))
-- 重启状态栏 (对应 i3 的 $mod+b)
hl.bind(mod .. " + B", hl.dsp.exec_cmd("~/.config/hypr/script/restart-waybar.sh"))

-- --- 常用应用 (对齐 i3: $mod+z/x/c/v; 未安装的应用按键无反应) ---
hl.bind(mod .. " + Z", hl.dsp.exec_cmd("jetbrains-toolbox"))
hl.bind(mod .. " + X", hl.dsp.exec_cmd("google-chrome-stable"))
hl.bind(mod .. " + C", hl.dsp.exec_cmd("slack"))
hl.bind(mod .. " + V", hl.dsp.exec_cmd("feishu"))

-- --- 窗口 ---
hl.bind(mod .. " + Q", hl.dsp.window.close())                                        -- killactive
hl.bind(mod .. " + F", hl.dsp.window.fullscreen_state({ internal = 1, client = 2 })) -- ≈i3 fullscreen; client 认为全屏+内部最大化
                                     -- 规避上游 bug: 真全屏(fullscreen:2)时 IME 候选窗不渲染 (hyprwm/Hyprland#16010, 0.57.2 未修)
hl.bind(mod .. " + SHIFT + F", hl.dsp.window.fullscreen({ mode = "fullscreen" }))    -- 真全屏 (视频/游戏; 中文候选窗有上述已知问题)
hl.bind(mod .. " + SHIFT + SPACE", hl.dsp.window.float())                            -- i3: floating toggle
hl.bind(mod .. " + E", hl.dsp.layout("togglesplit"))                                 -- i3: toggle split
-- $mod+w: 一键合并当前 workspace 平铺窗口为一组 (≈i3 layout tabbed); 已有组时解散
-- 合并用 group:add 直接入组 (源码确认: 不走方向查询, 零焦点/光标副作用;
--   目标窗跨 ws 时自动迁到组的 ws; 已在组 no-op; ws 上有别的组时整组并入 = 一键合并语义)
hl.bind(mod .. " + W", function()
    local active = hl.get_active_window()
    if not active or active.floating or not active.workspace then return end
    local ws = active.workspace
    local wins = ws:get_windows() or {}
    local tiled_n, has_group = 0, false
    for _, w in ipairs(wins) do
        if not w.floating and not w.hidden then
            tiled_n = tiled_n + 1
            if w.group then has_group = true end
        end
    end
    if tiled_n == 0 or (has_group == false and tiled_n == 1) then return end

    if has_group then
        -- 解散 (runtime API)
        for _, w in ipairs(wins) do
            if not w.floating and not w.hidden and w.group then w.group:remove(w) end
        end
        return
    end

    -- 合并: active 成组 → 其余平铺窗口按列表顺序追加到组尾
    hl.dispatch(hl.dsp.group.toggle())
    local g = active.group
    if not g then return end
    for _, w in ipairs(ws:get_windows() or {}) do
        if not w.floating and not w.hidden and w.group ~= g then
            g:add(w, g.size + 1) -- 显式末尾 index, 行为对 insert_after_current 配置免疫
        end
    end
end)
hl.bind(mod .. " + SHIFT + P", hl.dsp.window.pseudo())                               -- Hyprland 特有 (i3 无对应)
-- 说明: i3 的 $mod+s (stacking) / $mod+space (focus mode_toggle) / $mod+a (focus parent)
--       在 Hyprland 无等价功能, 未绑定

-- --- 焦点移动 (vim 风格 + 方向键) ---
-- binds.movefocus_cycles_groupfirst: 组内窗口优先切换 (≈i3 tabbed 下 $mod+h/l 切 tab),
--   到组边界才跳出组; $mod+j/k (上下) 行为不变
hl.config({ binds = { movefocus_cycles_groupfirst = true } })
hl.bind(mod .. " + H", hl.dsp.focus({ direction = "left" }))
hl.bind(mod .. " + L", hl.dsp.focus({ direction = "right" }))
hl.bind(mod .. " + K", hl.dsp.focus({ direction = "up" }))
hl.bind(mod .. " + J", hl.dsp.focus({ direction = "down" }))
hl.bind(mod .. " + left",  hl.dsp.focus({ direction = "left" }))
hl.bind(mod .. " + right", hl.dsp.focus({ direction = "right" }))
hl.bind(mod .. " + up",    hl.dsp.focus({ direction = "up" }))
hl.bind(mod .. " + down",  hl.dsp.focus({ direction = "down" }))

-- --- 移动窗口 (i3 tabbed 语义: 组内 h/l/←/→ = 重排 tab 顺序; j/k/↑/↓ = 拉出组; 非组 = 普通方向移动) ---
-- group.move_window({forward=}): 与组内前/后一个窗口换位 (官方 0.57 code-snippets 写法; 字符串参数会被忽略, 必须表形式)
local function i3_tab_move(dir)
    return function()
        local a = hl.get_active_window()
        if a and a.group then
            if dir == "left" or dir == "right" then
                hl.dispatch(hl.dsp.group.move_window({ forward = dir == "right" }))
            else
                hl.dispatch(hl.dsp.window.move({ out_of_group = true }))
            end
        else
            hl.dispatch(hl.dsp.window.move({ direction = dir }))
        end
    end
end
hl.bind(mod .. " + SHIFT + H",     i3_tab_move("left"))
hl.bind(mod .. " + SHIFT + L",     i3_tab_move("right"))
hl.bind(mod .. " + SHIFT + K",     i3_tab_move("up"))
hl.bind(mod .. " + SHIFT + J",     i3_tab_move("down"))
hl.bind(mod .. " + SHIFT + left",  i3_tab_move("left"))
hl.bind(mod .. " + SHIFT + right", i3_tab_move("right"))
hl.bind(mod .. " + SHIFT + up",    i3_tab_move("up"))
hl.bind(mod .. " + SHIFT + down",  i3_tab_move("down"))

-- --- 工作区 1-10 ---
-- 迁移窗口: 组内先拉出组再迁 (Hyprland 默认整组跟随迁走; 拉出后只迁当前 tab, ≈i3 move container to workspace)
-- 落地后若目标 ws 已有组, group:add 直接并入成新 tab (≈i3 tabbed ws 接收新窗口; 仅普通数字 ws, 浮动窗不做)
-- 注意: 不能用 get_workspace_windows (硬筛 mapped, 非活跃 ws 的组拿不到 = 曾致合并静默失效);
--       get_windows 表查询不带 mapped 字段 → 不过滤, 拿全量
local function move_tab_to(ws)
    return function()
        local a = hl.get_active_window()
        if a and a.group then
            hl.dispatch(hl.dsp.window.move({ out_of_group = true }))
        end
        hl.dispatch(hl.dsp.window.move({ workspace = ws }))

        if type(ws) ~= "number" or not a or a.floating then return end
        for _, x in ipairs(hl.get_windows({ workspace = ws }) or {}) do
            if x.address ~= a.address and not x.floating and x.group then
                -- size+1 (1-based) = 追加为最后一个 tab; 不传 index 会插在目标组当前 tab 后 (insert_after_current)
                x.group:add(a, x.group.size + 1)
                break
            end
        end
    end
end
for i = 1, 10 do
    local key = i % 10   -- 10 映射到按键 0
    hl.bind(mod .. " + " .. key,         hl.dsp.focus({ workspace = i }))
    hl.bind(mod .. " + SHIFT + " .. key, move_tab_to(i))
end

-- 鼠标滚动切工作区
hl.bind(mod .. " + mouse_down", hl.dsp.focus({ workspace = "e+1" }))
hl.bind(mod .. " + mouse_up",   hl.dsp.focus({ workspace = "e-1" }))

-- 下拉终端特殊工作区
hl.bind(mod .. " + SHIFT + grave", move_tab_to("special:dropterm"))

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

-- --- 截图 (替代 flameshot) ---
hl.bind(mod .. " + SHIFT + S", hl.dsp.exec_cmd("~/.config/hypr/script/screenshot.sh region"))
hl.bind(mod .. " + SHIFT + A", hl.dsp.exec_cmd("~/.config/hypr/script/screenshot.sh full"))

-- --- 剪贴板历史 (i3 无对应; Super+C 已对齐 i3 留给 slack) ---
hl.bind(mod .. " + SHIFT + V", hl.dsp.exec_cmd("~/.config/hypr/script/clipboard.sh"))

------------------
---- 子模式 ----
------------------

-- i3 风格 window_split 模式: $mod+p 进入; j=水平分割, l=垂直分割
hl.bind(mod .. " + P", hl.dsp.submap("window_split"))
hl.define_submap("window_split", function()
    hl.bind("j", hl.dsp.layout("preselect r"))
    hl.bind("l", hl.dsp.layout("preselect d"))
    hl.bind("RETURN", hl.dsp.submap("reset"))
    hl.bind("Escape", hl.dsp.submap("reset"))
    hl.bind(mod .. " + P", hl.dsp.submap("reset"))
end)

-- i3 风格 resize 模式: $mod+r 进入 (j/k/l/分号/方向键, 同 i3)
hl.bind(mod .. " + R", hl.dsp.submap("resize"))
hl.define_submap("resize", function()
    local function rz(x, y)
        return hl.dsp.window.resize({ x = x, y = y, relative = true })
    end
    hl.bind("j",         rz(-40, 0),  { repeating = true })
    hl.bind("k",         rz(0, 40),   { repeating = true })
    hl.bind("l",         rz(0, -40),  { repeating = true })
    hl.bind("semicolon", rz(40, 0),   { repeating = true })
    hl.bind("left",      rz(-40, 0),  { repeating = true })
    hl.bind("down",      rz(0, 40),   { repeating = true })
    hl.bind("up",        rz(0, -40),  { repeating = true })
    hl.bind("right",     rz(40, 0),   { repeating = true })
    hl.bind("RETURN",    hl.dsp.submap("reset"))
    hl.bind("Escape",    hl.dsp.submap("reset"))
    hl.bind(mod .. " + R", hl.dsp.submap("reset"))
end)

------------------
---- 窗口规则 ----
------------------
hl.window_rule({
    name  = "float-copyq",
    match = { class = "^(copyq)$" },
    float = true,
})
hl.window_rule({
    name  = "float-pavucontrol",
    match = { class = "^(pavucontrol)$" },
    float = true,
})
hl.window_rule({
    name  = "float-nm-connection-editor",
    match = { class = "^(nm-connection-editor)$" },
    float = true,
})
-- 下拉终端: 浮动 + 顶部 60% + 归入特殊工作区
hl.window_rule({
    name  = "dropterm",
    match = { class = "^(dropterm)$" },
    float = true,
    size  = "100% 60%",
    move  = "0 0",
    workspace = "special:dropterm silent",
})
