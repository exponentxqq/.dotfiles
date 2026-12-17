-- 环境变量 (输入法等)

local common = require("./conf/common")
local is_macbook = common.is_macbook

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
