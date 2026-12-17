-- 工作区: 切换 1-10 + 迁移窗口 (组语义对齐 i3) + 鼠标滚动 + 下拉终端迁窗

local common = require("./conf/common")
local mod = common.mod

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

-- 下拉终端特殊工作区 (dropterm 全套配置见 conf/dropterm.lua)
hl.bind(mod .. " + SHIFT + grave", move_tab_to("special:dropterm"))
