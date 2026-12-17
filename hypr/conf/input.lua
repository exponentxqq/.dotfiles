-- 输入 (键盘/触摸板/手势) + 截图权限

local common = require("./conf/common")
local is_macbook = common.is_macbook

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

-- 截图免权限确认: flameshot → portal-hyprland → 每次 shell 调 grim 抓屏 (screencopy 协议)
hl.permission("/usr/(bin|local/bin)/grim", "screencopy", "allow")

