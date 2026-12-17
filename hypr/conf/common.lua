-- 共享变量模块: 各模块 require("./conf/common") 取用 mod / is_macbook
-- (标准 require 缓存: 多模块引用只执行一次; reload 时 Hyprland 清 loaded 后重执行)
-- 机型检测 detect_is_macbook(): A 读 DMI product_name -> B ~/.config/hypr/machine.lua -> C error() 上浮

local M = {}

M.mod = "SUPER"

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
    error("[conf/common] 无法识别机型: io 读 DMI 失败且 machine.lua 不可用；请运行 hypr/install.sh 或上浮重议")
end
M.is_macbook = detect_is_macbook()

return M
