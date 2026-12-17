-- 下拉终端 (dropterm) 全套配置: super+` 呼出/收起 + 首次自动呼出事件 + 动画 + 窗口规则
-- 对应 i3 时代的 tdrop; 原本散落 动画/快捷键/窗口规则 多个段落, 为维护内聚单独成模块
-- super+SHIFT+` 迁窗入 dropterm 的绑定在 conf/keybinds/workspaces.lua (move_tab_to)

local common = require("./conf/common")
local mod = common.mod

-- 动画: special ws 垂直滑动, -100% 翻转偏移方向 = 从顶部向下推出
-- (默认 slide 是水平方向判定 → 曾出现从右滑入; 速查 discussion #1757)
hl.animation({ leaf = "specialWorkspace", enabled = true, speed = 3, bezier = "default", style = "slidevert -100%" })

-- super+grave 呼出/收起 special:dropterm
-- 原生实现替代旧 script/dropterm.sh (脚本 sleep 0.4 有竞态: kitty 冷启动超时 → toggle 空组被 close_special_on_empty 关掉 = 曾致按键无反应)
-- toggle_special 参数是位置字符串 (源码 lua_tostring, 非 table)
hl.bind(mod .. " + grave", function()
    local has = false
    for _, w in ipairs(hl.get_windows({ class = "dropterm" }) or {}) do
        has = true
        break
    end
    if has then
        hl.dispatch(hl.dsp.workspace.toggle_special("dropterm"))
    else
        hl.dispatch(hl.dsp.exec_cmd("kitty --class dropterm"))
    end
end)
-- 首次创建: 窗口 open (openLate, 规则已生效) 后自动呼出
hl.on("window.open", function(w)
    if w and w.class == "dropterm" then
        hl.dispatch(hl.dsp.workspace.toggle_special("dropterm"))
    end
end)

-- 窗口规则: 浮动 + 顶部 60% + 归入特殊工作区
-- size/move 必须用表达式语法 (lua 层无 % 百分比语法, "100% 60%" 会被丢弃 → 窗口落到 kitty 默认尺寸+居中)
hl.window_rule({
    name  = "dropterm",
    match = { class = "^(dropterm)$" },
    float = true,
    size  = { "monitor_w", "monitor_h * 0.6" },
    move  = { 0, 0 },
    workspace = "special:dropterm silent",
})
