-- 外观 (gaps/边框/圆角/模糊/阴影) + 基础动画
-- 下拉终端的 specialWorkspace 动画在 conf/dropterm.lua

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

hl.curve("easeOut", { type = "bezier", points = { {0.16, 1}, {0.3, 1} } })
hl.animation({ leaf = "windows",    enabled = true, speed = 5, bezier = "easeOut" })
hl.animation({ leaf = "windowsOut", enabled = true, speed = 5, bezier = "default", style = "popin 80%" })
hl.animation({ leaf = "fade",       enabled = true, speed = 5, bezier = "default" })
hl.animation({ leaf = "workspaces", enabled = true, speed = 4, bezier = "easeOut", style = "slide" })
hl.animation({ leaf = "layers",     enabled = true, speed = 3, bezier = "default" })
