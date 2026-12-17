-- 窗口类快捷键: 窗口操作 / 焦点移动 / 移动窗口 (组内重排+拉出)

local common = require("./conf/common")
local mod = common.mod

-- --- 窗口 ---
hl.bind(mod .. " + Q", hl.dsp.window.close())                                        -- killactive
hl.bind(mod .. " + F", hl.dsp.window.fullscreen_state({ internal = 1, client = 2 })) -- ≈i3 fullscreen; client 认为全屏+内部最大化
                                     -- 规避上游 bug: 真全屏(fullscreen:2)时 IME 候选窗不渲染 (hyprwm/Hyprland#16010, 0.57.2 未修)
hl.bind(mod .. " + SHIFT + F", hl.dsp.window.fullscreen({ mode = "fullscreen" }))    -- 真全屏 (视频/游戏; 中文候选窗有上述已知问题)
hl.bind(mod .. " + SHIFT + SPACE", hl.dsp.window.float())                            -- i3: floating toggle
hl.bind(mod .. " + E", hl.dsp.layout("togglesplit"))                                 -- i3: toggle split
hl.bind(mod .. " + SHIFT + P", hl.dsp.window.pseudo())                               -- Hyprland 特有 (i3 无对应)
-- 说明: i3 的 $mod+s (stacking) / $mod+space (focus mode_toggle) / $mod+a (focus parent)
--       在 Hyprland 无等价功能, 未绑定
-- 窗口组 (super+W 合并/解散) 在 conf/keybinds/groups.lua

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
