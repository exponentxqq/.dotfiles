-- 窗口组: super+W 一键合并当前 workspace 平铺窗口为一组 (≈i3 layout tabbed) / 解散
-- 组内切换/重排/拉出/迁移的键位分别在 conf/keybinds/windows.lua (i3_tab_move) 与 workspaces.lua (move_tab_to)

local common = require("./conf/common")
local mod = common.mod

hl.bind(mod .. " + W", function()
    local active = hl.get_active_window()
    if not active or active.floating or not active.workspace then return end
    local keep = active.address -- 焦点保持: 记录原窗口 (合并 add 会推走组当前 tab, 解散 detach 链路会转移焦点)
    local ws = active.workspace
    local wins = ws:get_windows() or {}
    local tiled_n, has_group = 0, false
    for _, w in ipairs(wins) do
        if not w.floating and not w.hidden then
            tiled_n = tiled_n + 1
            if w.group then has_group = true end
        end
    end
    if tiled_n == 0 or (has_group == false and tiled_n == 1) then return end

    if has_group then
        -- 解散 (runtime API)
        for _, w in ipairs(wins) do
            if not w.floating and not w.hidden and w.group then w.group:remove(w) end
        end
        -- 收尾: focus 拉回原窗口 (remove 的 detach/switchTargets 副作用会转移焦点)
        hl.dispatch(hl.dsp.focus({ window = "address:" .. keep }))
        return
    end

    -- 合并: active 成组 → 其余平铺窗口按列表顺序追加到组尾
    -- 合并用 group:add 直接入组 (源码确认: 不走方向查询, 零焦点/光标副作用;
    --   目标窗跨 ws 时自动迁到组的 ws; 已在组 no-op; ws 上有别的组时整组并入 = 一键合并语义)
    -- 注意: CGroup::add 三个分支都把组当前 tab 推到新成员 (源码 Group.cpp), 循环后当前 tab = 最后加入的窗口
    hl.dispatch(hl.dsp.group.toggle())
    local g = active.group
    if not g then return end
    for _, w in ipairs(ws:get_windows() or {}) do
        if not w.floating and not w.hidden and w.group ~= g then
            g:add(w, g.size + 1) -- 显式末尾 index, 行为对 insert_after_current 配置免疫
        end
    end
    -- 收尾: focus 拉回原窗口 (组头); focus 组内成员预期联动 setCurrent 切回该 tab
    hl.dispatch(hl.dsp.focus({ window = "address:" .. keep }))
end)
