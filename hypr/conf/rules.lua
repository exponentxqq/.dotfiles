-- 窗口规则 (dropterm 的规则在 conf/dropterm.lua)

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

-- flameshot 选区覆盖层: 浮动 (lua window_rule 不支持 suppressevent, float 为 wiki 推荐核心)
hl.window_rule({
    name  = "flameshot-overlay",
    match = { class = '^(org\\.flameshot\\.Flameshot)$' },
    float = true,
})
