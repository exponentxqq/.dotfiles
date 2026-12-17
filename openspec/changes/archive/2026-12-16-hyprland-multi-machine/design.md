# design.md — hyprland-multi-machine

> 本设计逐断言承载规划期产物 `code-design.md`（本目录副本为权威）的深度契约六字段：①触达面 ②证据锚 ③接口与数据形状 ④决策记录 ⑤逐任务组实现要点 ⑥假设与未决项。

## Context

`hypr/` 目录现有 Hyprland 配置仅适配 MacBook Pro 2016 15"（eDP-1 Retina、touchpad、MacBook 包/服务），桌面机（Intel UHD 630，DRM 双屏 `HDMI-A-1`+`DP-1`）未装 Hyprland（`pacman -Q hyprland` not found）。SDDM 0.21 已运行、能发现 wayland 会话文件。动机见 proposal.md。

关键代码事实（证据锚，行号基准 `HEAD=f32a22c`）：

| 模块 | file:line 事实 |
|---|---|
| hyprland.lua 机型假设 | `hypr/hyprland.lua:2` 注释写死 MacBook；`:12-17` 仅 `eDP-1 2880x1800@60 scale=1.2`；`:27` `XCURSOR_SIZE 24`；`:104-116` touchpad；`:119` 三指手势；`:202-203` 亮度键；`:129-271` 键位/子模式/窗口规则（不改） |
| install.sh 单机假设 | `hypr/install.sh:13-20` 混装 `vulkan-radeon ... tlp`；`:23` 无条件 AUR `mbpfan`；`:38` 两机均 enable `tlp mbpfan`；`:44-58` `link_config()` 幂等备份；`:60` `~/.config/hypr → $BASEDIR` 软链 |
| 根 install.sh 缺口 | 根 `install.sh:22-34` 调 13 个子模块（含 i3），无 hypr |
| tool.sh 幂等 | `tool.sh:11-19` Arch 分支 `pacman -T` 判缺再 `yay -S --needed` |
| waybar | `hypr/waybar/config.jsonc:15` modules-right 含 battery；`:91-101` 无 format-no-battery |
| hypridle | `hypr/hypridle.conf:24-31` 30min 挂起已注释禁用（MacBook amdgpu 睡眠死机） |
| README 失实 | `hypr/README.md:13` `hyprland.conf`/Retina 2x；`:15` 30min 挂起；`:28` 起 T1 全章（保留） |
| DRM 输出名 | sysfs `/sys/class/drm/card1-HDMI-A-1`、`card1-DP-1` 均 connected；xrandr 的 `HDMI-1` 是 X11 别名 |

## Goals / Non-Goals

**Goals：**
- 一份 `hyprland.lua` 两机自适应（MacBook 原值逐字保全 + 桌面分支正确生效）
- `install.sh` 按 DMI 机型分支（包/服务/兜底数据），根 `install.sh` 接入 hypr
- SDDM 手选 Hyprland、i3 保留回退，不修改任何 SDDM 系统配置

**Non-Goals：**
- 不改 waybar 配置（battery 桌面表现留冒烟实测后定，decisions R2）
- 不触达 `hypridle.conf`（两机均保持挂起禁用，decisions R3）、`hyprlock.conf`、`hyprpaper.conf`、`i3/`
- 不做新键位/美化；不修 `tool.sh` 既有 bashism（`[[ =~ ]]` 在 Arch 的 `/bin/sh`=bash 下可运行，属既有事实）

## ① 触达面清单（全部 dotfiles 根仓）

| # | 文件 | 意图与关键改动点 |
|---|---|---|
| T1 | `hypr/hyprland.lua` | 顶部插入 `detect_is_macbook()`（A→B→C 检测链）；monitor/env/输入+手势/亮度键四段条件包裹；头注释机型说明更新。仅条件化，不改外观/动画/69 键位/窗口规则 |
| T2 | `hypr/install.sh` | `detect_machine()` + `MACHINE` case 拆包与服务；`write_machine_lua()` 幂等生成兜底数据；AUR 仅 MacBook 调用 |
| T3 | 根 `install.sh` | 末尾（system/linux 行后）追加 `sh $BASEDIR/hypr/install.sh`（用户 2026-12-17 裁定接入） |
| T4 | `.gitignore` | 注释分组追加 `hypr/machine.lua` 忽略条目（未生成时无副作用） |
| T5 | `hypr/README.md` | 双机支持章节 + 组件表三处失实修正；T1 章节逐字保留 |
| — | `hypr/waybar/config.jsonc` | **不改动**（冒烟观察 battery 表现后另议，decisions R2） |

**不触达**：`i3/`、`software/`、`system/`、`hypr/hypridle.conf`、`hypr/hyprlock.conf`、`hypr/hyprpaper.conf`、`mako/`、`fuzzel/`、`script/`、`dsh/*`、SDDM 系统配置、`openspec/*`。

## ③ 接口与数据形状

**lua 检测函数**（T1 顶部，全 pcall 包裹）：

```lua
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
    error("[hyprland.lua] 无法识别机型: io 读 DMI 失败且 machine.lua 不可用；请运行 hypr/install.sh 或上浮重议")
end
local is_macbook = detect_is_macbook()
```

**分支决策表**：monitor（macbook: eDP-1 2880x1800@60 0x0 scale1.2；desktop: `HDMI-A-1` preferred 0x0 scale1 + `DP-1` preferred 1920x0 scale1）；`XCURSOR_SIZE`、touchpad 四键+三指手势、`XF86MonBrightness*` 仅 macbook。

**machine.lua 数据形状**（T2 生成，T4 忽略）：

```lua
-- 由 hypr/install.sh 自动生成（兜底数据，勿手改；见 .gitignore）
return { is_macbook = false }
```

**install.sh 函数**（POSIX sh，`detect_machine()` 返回 `macbook`/`desktop`，DMI 缺失默认 `desktop`；`write_machine_lua()` 按内容 grep 判幂等）：共同包 ~29 个（含 1.72 补入的 `upower`）+ `$EXTRA_PKGS`（macbook: `vulkan-radeon brightnessctl tlp`；desktop: `vulkan-intel`）；AUR `$EXTRA_AUR`（仅 macbook `mbpfan`）；`SERVICES`（macbook: `sddm tlp mbpfan rtkit-daemon upower`；desktop: `sddm rtkit-daemon upower`）。

## ④ 决策记录

| # | 决策 | 被否方案与理由（反例） |
|---|---|---|
| D1 | **栈识别结论**：writer skill 未命中（Hyprland lua DSL + POSIX sh + jsonc + markdown，非 Spring/Nuxt/纯文档），用户 2026-12-16 确认豁免本次加载，仅本次有效，不加载任何 skill | 强行套 spring/nuxt 规范——无 Java/Vue 代码，纯噪音 |
| D2 | 机器检测 A→B→C 链（io 读 DMI → dofile machine.lua → error 上浮），沿用 decisions 收敛 | 被否：install.sh 生成为主方案——dotfiles 裸拷未跑 install 时 B 直接失效而 A 仍可用；双声明 monitor——只覆盖 monitor 段且 unknown-output 行为未查证 |
| D3 | machine.lua 由 install.sh **无条件幂等生成**（而非 A 失败后临时加），落 `$BASEDIR/machine.lua` + gitignore（用户 2026-12-17 裁定仓内+gitignore） | 被否：A 失败后现场改脚本——用户正卡在进不了会话，应急改脚本风险高；仓外路径（~/.local/share）——偏离收敛约定路径且难排查 |
| D4 | 桌面 monitor 用 `mode="preferred"` + 绝对位置（用户 2026-12-17 裁定保留）；输出名用 DRM 名 `HDMI-A-1`（1.72 修正 A1，sysfs 实证） | 被否：写死 `1920x1080@60`——换 EDID 即黑屏；`position="auto"`——左右/主从关系不受控，断言变模糊（用户裁定绝对位置） |
| D5 | install.sh 直接读 DMI 判机型（不信任 machine.lua 残留） | 被否：以 machine.lua 为唯一真源——仓库跨机拷贝时残留旧机型会装错 GPU 包 |
| D6 | 四段分支用 lua `if is_macbook` 包裹，单文件一份配置 | 被否：拆双份配置文件——违背「一份配置」方向，公共 69 键位双份维护必漂移 |
| D7 | waybar 零改动，battery 冒烟实测后定（decisions R2） | 被否：预移除/双份 config——为未知表现引入分叉，MacBook 失去电量显示 |
| D8 | hypridle 不触达，两机挂起均禁用（decisions R3） | 被否：桌面机启用挂起——静态 conf 不支持条件须生成两份，小收益大分叉 |
| D9 | README 最小手术：顶部简介改写 + 插双机章节 + 修组件表三处失实；T1 章逐字保留 | 被否：整篇重写——T1 是事故一手资料（acpi_call 前置、编号坑），重写丢细节 |
| D10 | 检测全败时 `error()` 显式报错，不静默默认机型 | 被否：静默默认 desktop——MacBook 误载桌面 monitor 规则致黑屏且无报错线索，难查十倍 |
| D11 | 根 install.sh 接入 hypr（用户 2026-12-17 裁定，采质疑线推荐） | 被否：不接入（设计线原推荐）——交互冲突论据不成立（根脚本已调 tool.sh/sudo 子脚本且无 set -e），新机一键部署会跳过 Hyprland |
| D12 | 1.72 修正 A1-A3 并入：输出名 `HDMI-A-1`、`product=`（去 `;;` 语法错）、共同包补 `upower` | 被否：保留原设计——A1 会让 monitor 规则不命中（2C 断言必失败）；A2 照抄即 `sh -n` 不过；A3 enable 未装的包会报 unit 不存在 |

- 执行环境：直用主工作区。隔离判据第 1 条命中（主工作区有 3 个无关脏文件 `dsh/profiles/web/*`）但被活系统部署特性否决——`~/.config/hypr` 软链指向仓内 `hypr/`、tasks 2.2/2.3 断言硬编码主检出路径，worktree 收尾删树会致已部署软链断裂；脏文件与触达面路径不相交，批次提交定向 add 不卷入（用户 2026-12-17 裁定）；创建于 2026-12-17

**阶段 1.72 方案质疑结论**（详见 code-design.md 附录）：部分修正——7 攻击点（翻案 0/修正 4/记录 3），方向性决策全部幸存；修正级 A1-A3 已并入本设计，A4（根脚本接入）经用户裁定采接入方案；记录级 A5（SDDM RememberLastSession 说明进 README）、A6（组件表失实修正）、A7（machine.lua 跨机残留：README 强调新机先跑 install.sh）作为风险条目落 Risks。

**阶段 1.75 界面演示判定**：未触发——C1 不成立（纯配置/脚本/文档变更，无界面产出），命中 ui-demo 排除表第一行（判定事实与留痕见 code-design.md 附录）。

## ⑤ 任务组实现要点（与 tasks.md 分组一一对齐）

- **组1 配置改造**（1A hyprland.lua / 1B install.sh+.gitignore / 1C README / 1D 根 install.sh 接入）：契约在③冻结后四路文件不相交可并行；每文件验证句见 tasks
- **组2 部署与 A 首验**（2A 装包 → 2B 软链+machine.lua 校验 → 2C 会话内 A 首验）：严格串行；2C 失败按 A→B→C 判据转档（B 由 2B 预生成兜底，B 也败则 C 上浮停止）
- **组3 冒烟与静态回归**（3A 桌面全量冒烟 10 项 / 3B MacBook 静态回归）：可并行；3A 单项失败记录不阻塞其余项

## ⑥ 假设与未决项（含 Risks / Trade-offs）

**Risks / Trade-offs：**
- [lua `io` 可用性无法在线查证（网络拦截）] → 组2 2C 首验；A 败走 B（2B 已预生成），B 败触发 C 上浮停止执行
- [MacBook 无真机回归] → 3B 静态等值核对（原值保全 grep 循环 + git diff 人工过目），登记为假设
- [桌面左屏宽度变化使 `1920x0` 失配] → README 指引一行手改 monitor 段（用户裁定接受）
- [machine.lua 跨机残留误导 B 档]（1.72 A7）→ install 侧直读 DMI 不受影响；README 强调新机先跑 `hypr/install.sh`
- [SDDM 记住上次会话]（1.72 A5）→ 行为说明进 README（「选过 Hyprland 后下次预选它，可随时切回 i3」），非阻塞
- [waybar battery 无电池机显示未知]（decisions R2）→ 3A 第 9 项观察记录，可接受零改动，不佳再议

**Migration / 回退**：部署即组2 顺序（装包→软链→SDDM 手选进会话）；回退 = SDDM 会话菜单选 i3（配置文件软链是新增/幂等备份，不破坏 i3 侧任何文件）；极端回退 = 卸载 hyprland 包并删除软链（`hypr/` 仓内文件不影响 i3 会话）。

**Open Questions：** 无——规划期待决（Q1/Q2/Q3）均已于 2026-12-17 由用户裁定；执行期观察点（waybar battery、A 首验）已内置为任务，不改变方案结构。
