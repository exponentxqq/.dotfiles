-- 子模式 (submap): window_split 分割选择 + resize 调整大小

local common = require("./conf/common")
local mod = common.mod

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
