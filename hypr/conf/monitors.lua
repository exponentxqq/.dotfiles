-- 显示器: 机型分支
-- MacBook 内屏 eDP-1 Retina 2880x1800 缩放 1.2x; 桌面机 HDMI-A-1 (左, 0x0) + DP-1 (右, 1920x0)

local common = require("./conf/common")
local is_macbook = common.is_macbook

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
