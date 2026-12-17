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
