# code-design.md — hyprland-multi-machine 代码级蓝图（阶段 1.7，串行单线）

> 变更名：2026-12-16-hyprland-multi-machine｜目标仓：`/home/xuqinqin/develop/dotfiles`（根仓，无子仓）
> 上游输入：`explore.md`、`decisions.md`（收敛留痕不重开，仅代码级落位）
> 行号基准：当前工作区 `HEAD=f32a22c`，工作区仅 `dsh/profiles/web/*` 3 个既有脏文件（不触达）
> 生成时间：2026-12-16

## ① 触达面清单

全部位于 dotfiles 根仓；无子仓改动。

| # | 文件（绝对路径） | 改动意图 | 关键改动点 |
|---|---|---|---|
| 1 | `/home/xuqinqin/develop/dotfiles/hypr/hyprland.lua` | 一份配置两机自适应（仅改条件分支，不动外观/动画/69 键位/窗口规则） | 顶部新增纯 Lua 机器检测函数（A: `io` 读 DMI；B: `dofile ~/.config/hypr/machine.lua`；C: `error` 显式上浮）；monitor 段按 `is_macbook` 二选一；`XCURSOR_SIZE` env、`input.touchpad` + 三指手势、`XF86MonBrightnessUp/Down` 绑定四处条件包裹；头注释机型说明更新 |
| 2 | `/home/xuqinqin/develop/dotfiles/hypr/install.sh` | 按 DMI 分支装包/启服务，并幂等生成兜底 `machine.lua` | 新增 `detect_machine()`（返回 `macbook`/`desktop`）；包列表拆 共同/机型专属（MacBook: `vulkan-radeon brightnessctl tlp` + AUR `mbpfan`；桌面机: `vulkan-intel`）；`sudo systemctl enable` 按机型裁剪 `tlp mbpfan`；`link_config` 之后新增 `write_machine_lua()`（幂等写入 `$BASEDIR/machine.lua`） |
| 3 | `/home/xuqinqin/develop/dotfiles/.gitignore` | 防止本机生成的兜底数据污染仓库脏状态 | 追加 `hypr/machine.lua` 忽略条目（未生成时无副作用） |
| 4 | `/home/xuqinqin/develop/dotfiles/hypr/README.md` | 补双机说明与机器差异/回退路径 | 顶部简介改为双机支持；新增「机型差异与自适应」章节（DMI 检测、A→B→C 兜底、双屏拓扑改动指引、`install.sh` 机型分支表、SDDM 手选 + i3 回退）；组件表 `hyprland.conf` 修正为 `hyprland.lua`（既有失实）；T1 章节（第 28 行起）逐字保留 |
| 5 | `/home/xuqinqin/develop/dotfiles/hypr/waybar/config.jsonc` | **不预改**（decisions R2：冒烟实测后再定） | 仅在组3 记录 battery 模块无电池机实测表现；若不可接受再上浮处理方式。本阶段零改动 |

**明确不触达**：`i3/`、`software/`、`system/`、SDDM 系统配置、`hypr/hypridle.conf`（R3 保持禁用不触达）、`hypr/hyprlock.conf`、`hypr/hyprpaper.conf`、`hypr/mako/*`、`hypr/fuzzel/*`、`hypr/script/*`、`dsh/*`、根 `install.sh`（是否接入见待决问题 Q1）、`openspec/*`（落档归后续阶段）。

## ② 证据锚

| 模块 | file:line 代码事实 |
|---|---|
| `hypr/hyprland.lua` 机型假设 | `hypr/hyprland.lua:2` 头注释写死 `MacBook Pro 2016 15" (MacBookPro14,2)`（与 README 更正矛盾，仅注释）；`:3` 键位参考 `i3/config` |
| 显示器段（待分支） | `hypr/hyprland.lua:12-17` 仅声明 `output = "eDP-1", mode = "2880x1800@60", position = "0x0", scale = 1.2`；`:10-11` 注释示例外接 `DP-1` |
| env 段（待分支） | `hypr/hyprland.lua:22-29` 四条 fcitx env + `:27` `hl.env("XCURSOR_SIZE", "24")` + `:29` ELECTRON 提示 |
| 自启动段（两机共用，不改） | `hypr/hyprland.lua:34-44` 启动 waybar/mako/hyprpaper/hypridle/fcitx5/polkit/cliphist |
| 输入段（待分支） | `hypr/hyprland.lua:104-116` `input.touchpad` 四键；`:119` `hl.gesture({ fingers = 3, ... })` |
| 亮度键（待分支） | `hypr/hyprland.lua:202-203` `XF86MonBrightnessUp/Down` → `brightnessctl`；`:198-201` 音量键不改 |
| 其他键位/子模式/窗口规则（不改） | `hypr/hyprland.lua:129-210` 绑定、`:217-243` 子模式、`:248-271` 窗口规则 |
| `hypr/install.sh` 现有单机包列表 | `hypr/install.sh:13-20` 同行混装 `vulkan-radeon intel-media-driver ... brightnessctl tlp rtkit`；`:23` 无条件 `sh $BASEDIR/../tool.sh mbpfan`（AUR） |
| `hypr/install.sh` 现有服务 | `hypr/install.sh:38` `sudo systemctl enable sddm tlp mbpfan rtkit-daemon upower`（两台机都装/启 tlp/mbpfan） |
| `hypr/install.sh` 软链幂等模式 | `hypr/install.sh:44-58` `link_config()`（已指向则 `skip`，旧配置 `.bak.<时间戳>`）；`:60-65` 5 条软链，`:60` `~/.config/hypr -> $BASEDIR`（因此 `~/.config/hypr/machine.lua` 实际落盘到仓库目录，需 gitignore） |
| `hypr/install.sh` AUR 通道 | `hypr/install.sh:22-23` 注释「AUR 包（tool.sh 内部统一走 yay）」；`tool.sh:11-19` 对 Arch 用 `pacman -T` 判缺再 `yay -S --noconfirm --needed`，天然幂等 |
| 根 `install.sh` 未接 hypr | `/home/xuqinqin/develop/dotfiles/install.sh:22-34` 依次调用 13 个子模块 install.sh，无 `hypr/install.sh`（现状事实，见待决 Q1） |
| `hypr/waybar/config.jsonc` | `hypr/waybar/config.jsonc:15` `modules-right` 含 `"battery"`；`:91-101` battery 模块配置（format `{icon} {capacity}%`，无 `format-no-battery`） |
| `hypr/hypridle.conf` | `hypr/hypridle.conf:24-31` 30min 挂起 listener 已注释禁用（R3 不触达依据） |
| `hypr/hyprpaper.conf` | `hypr/hyprpaper.conf:8` 壁纸绝对路径 `/home/xuqinqin/develop/dotfiles/i3/wallpaper/...`（两机同路径，不改依据） |
| `hypr/README.md` 单机视角 | `hypr/README.md:3` 仅描述 MacBook；`:13` 组件表仍写 `hyprland.conf`（实际文件名 `hyprland.lua`，既有失实）；`:22-26` 安装指令只有一行 `sh install.sh`；`:28` 起为 T1 全章（263 行中大幅内容，不得删改） |
| `.gitignore` 现有风格 | `.gitignore:8-13` 以注释分组追加路径规则的先例（本变更按同风格追加） |

## ③ 接口与数据形状

### 3.1 `hypr/hyprland.lua` 机器检测函数（新建于文件顶部）

```lua
-- 机器检测：A) io 读 DMI；B) dofile(~/.config/hypr/machine.lua)；C) 报错上浮
-- 返回: boolean is_macbook
local function detect_is_macbook()
    -- A: 优先读 DMI product_name；io 被沙箱剥离时 pcall 捕获而非崩溃
    local ok, f = pcall(function() return io.open("/sys/class/dmi/id/product_name", "r") end)
    if ok and f then
        local name = f:read("*l") or ""
        f:close()
        if #name > 0 then
            return name:match("^MacBookPro") ~= nil
        end
    end
    -- B: 兜底读 install.sh 生成的纯数据 machine.lua
    local home = "/home/xuqinqin"            -- 两机同用户名（假设 2），os 不可用时仍可定位
    pcall(function() home = os.getenv("HOME") or home end)
    local ok2, m = pcall(dofile, home .. "/.config/hypr/machine.lua")
    if ok2 and type(m) == "table" and type(m.is_macbook) == "boolean" then
        return m.is_macbook
    end
    -- C: 两者皆不可用，显式报错触发上浮重议（不静默猜机型）
    error("[hyprland.lua] 无法识别机型: io 读 DMI 失败且 machine.lua 不可用；请运行 hypr/install.sh 或上浮重议")
end

local is_macbook = detect_is_macbook()
```

- 判据契约：Lua 侧 `name:match("^MacBookPro")` 与 install.sh 侧 `case "$product" in MacBookPro*)` 同一前缀语义；空串/读失败走 B。
- `io`/`os`/`dofile` 全部经 `pcall` 包住，任一被沙箱移除均落到下一档，不会以 `attempt to index nil` 之外的形式炸栈。

### 3.2 `hyprland.lua` 分支决策表（仅四段条件化）

| 段 | 条件 | 产出值 |
|---|---|---|
| monitor | `is_macbook == true` | `hl.monitor({ output="eDP-1", mode="2880x1800@60", position="0x0", scale=1.2 })`（与现状逐值一致） |
| monitor | `else` | `hl.monitor({ output="HDMI-A-1", mode="preferred", position="0x0", scale=1 })` 与 `hl.monitor({ output="DP-1", mode="preferred", position="1920x0", scale=1 })`（主屏左置，DP-1 紧随其右；**输出名用 DRM connector 名 `HDMI-A-1`**——sysfs `/sys/class/drm/card1-HDMI-A-1` 实证，xrandr 的 `HDMI-1` 是 X11 别名；以 2C `hyprctl monitors -j` 实测为准，实测异名则按实测修正）【1.72 修正 A1】 |
| env `XCURSOR_SIZE` | 仅 macbook | `hl.env("XCURSOR_SIZE", "24")` |
| `input.touchpad` + 手势 | 仅 macbook | `input.touchpad = { natural_scroll=true, tap_to_click=true, clickfinger_behavior=true, disable_while_typing=true }`（组装进 `input` 表后再 `hl.config`）；`hl.gesture({ fingers = 3, direction = "horizontal", action = "workspace" })` |
| 亮度键 | 仅 macbook | `XF86MonBrightnessUp/Down` 两条 `hl.bind` 原样保留 |

其余 4 条 fcitx env、自启动、外观/动画、69 键位、子模式、窗口规则均无条件不变。

### 3.3 `hypr/machine.lua` 数据形状（install.sh 生成，git 忽略）

```lua
-- 由 hypr/install.sh 自动生成（兜底数据，勿手改；见 .gitignore）
return { is_macbook = false }   -- 桌面机；MacBook 侧为 true
```

- 唯二键：`is_macbook: boolean`（决策 Q1「纯数据 is_macbook 布尔」）。
- 落盘位置：`$BASEDIR/machine.lua`；因 `~/.config/hypr` 软链指向 `$BASEDIR`（`hypr/install.sh:60`），运行时等价于 `~/.config/hypr/machine.lua`。

### 3.4 `hypr/install.sh` 函数与包清单契约（POSIX sh，不用 `local`/数组）

```sh
# 返回 "macbook" 或 "desktop"；DMI 文件缺失默认 desktop
detect_machine() {
  product=

  [ -r /sys/class/dmi/id/product_name ] && product=$(cat /sys/class/dmi/id/product_name)
  case "$product" in
    MacBookPro*) printf 'macbook' ;;
    *) printf 'desktop' ;;
  esac
}
MACHINE=$(detect_machine)

# 机型专属包/服务变量（由 case 赋值，供后续步骤消费）
case "$MACHINE" in
  macbook)
    EXTRA_PKGS="vulkan-radeon brightnessctl tlp"
    EXTRA_AUR="mbpfan"
    SERVICES="sddm tlp mbpfan rtkit-daemon upower"
    ;;
  desktop)
    EXTRA_PKGS="vulkan-intel"
    EXTRA_AUR=""
    SERVICES="sddm rtkit-daemon upower"
    ;;
esac

# 幂等写入兜底数据（固定 3 行输出，已是目标值时 skip）
write_machine_lua() {
  case "$MACHINE" in
    macbook) value=true ;;
    *) value=false ;;
  esac
  machine_file="$BASEDIR/machine.lua"
  if [ -f "$machine_file" ] && grep -q "is_macbook = $value" "$machine_file"; then
    echo "skip  : $machine_file (is_macbook = $value)"
    return 0
  fi
  printf -- '-- 由 hypr/install.sh 自动生成（兜底数据，勿手改；见 .gitignore）\nreturn { is_macbook = %s }\n' "$value" > "$machine_file"
  echo "write : $machine_file (is_macbook = $value)"
}
```

包集合划分（依据 `hypr/install.sh:13-23` 现状拆分）：

- 共同包（两机都装）：`hyprland waybar hyprlock hypridle hyprpaper fuzzel grim slurp wl-clipboard cliphist mako kitty libnotify hyprpolkitagent xdg-desktop-portal-hyprland mesa intel-media-driver upower sddm fontconfig noto-fonts ttf-dejavu noto-fonts-cjk ttf-jetbrains-mono-nerd fcitx5 fcitx5-gtk fcitx5-configtool fcitx5-chinese-addons pipewire-pulse pavucontrol rtkit` + `$EXTRA_PKGS`（`upower` 由 1.72 修正 A3 补入：原 `hypr/install.sh:38` enable 却未装包，本机实测 `pacman -Q upower` not found）
- 注意：原第 17 行 `intel-media-driver` 对 MacBook（Intel HD530）本就存在，保留在共同包避免回归；`upower` 原第 38 行服务两机都 enable，保留在 `SERVICES`。
- AUR：`[ -n "$EXTRA_AUR" ] && sh $BASEDIR/../tool.sh $EXTRA_AUR`（仅 MacBook 为 `mbpfan`；桌面机不调用）。
- 服务：`sudo systemctl enable $SERVICES`（`SERVICES` 见上表）。
- 调用时序：`write_machine_lua` 放在 `link_config` 第 60 行 `~/.config/hypr` 软链之后（其实例写 `$BASEDIR` 路径，顺序只影响可读性）。

### 3.5 `.gitignore` 追加条目

```gitignore
# hypr 机器兜底数据（由 hypr/install.sh 按本机 DMI 生成，不入库）
hypr/machine.lua
```

## ④ 决策记录

| # | 决策 | 被否方案与理由（含反例） |
|---|---|---|
| D1 | **栈识别结论**：writer skill（spring-writer/nuxt-writer）未命中——触达面为 Hyprland 0.57 Lua DSL + POSIX sh + jsonc + markdown，非 Spring/Nuxt/纯文档。用户已于 2026-12-16 确认**豁免本次加载，仅本次有效**；本设计不加载任何 skill。 | 被否：强行套用 spring/nuxt 规范——无 Java/Vue 代码可管，纯属噪音；反例：若对 `hyprland.lua` 套 Spring 分层命名只会制造无意义包装。 |
| D2 | 机器检测严格沿用收敛的 **A→B→C 链**：A `io` 读 DMI 首选；B `dofile machine.lua` 兜底；C `error()` 显式上浮；不推翻 decisions Q1。 | 被否 1：直接以 install.sh 生成 machine.lua 为主方案——放弃 io 已大概率可用（awesome-wm 先例），平白多一份部署态数据；反例：若将来 dotfiles 裸拷未跑 install.sh，B 主方案直接失效，A 主方案仍能工作。被否 2：双声明 monitor + 注释切换——只解决 monitor 段，touchpad/手势/亮度键仍需条件，且 unknown-output 行为未查证。 |
| D3 | 兜底 `machine.lua` 由 `hypr/install.sh` **无条件幂等生成**（`$BASEDIR/machine.lua`，内容确定性 3 行，匹配即 skip）；主配置仍只把 B 当第二档，不改链顺序。同步在 `.gitignore` 忽略。 | 被否 1：等 A 实测失败后再临时改 install.sh 加生成逻辑——多一轮「改脚本→重跑→再进会话」往返，首验现场应急改脚本风险高；反例：A 失败时用户正卡在会话进不去，运维路径越长越容易退化为手写配置。被否 2：生成到 `~/.config/hypr` 以外路径（如 `~/.local/share/hypr/machine.lua`）——偏离 decisions 约定路径且需改 dofile 寻址。注意：因 `~/.config/hypr` 是仓内软链（`hypr/install.sh:60`），不忽略会在每台机产生永久 untracked 文件，故必须配 `.gitignore`。 |
| D4 | 桌面机 monitor 用 `mode="preferred"` + 绝对位置 `position="1920x0"`（HDMI-1 在 0x0，DP-1 在右）。 | 被否：写死 `1920x1080@60`——换不同 EDID/刷新率面板即黑屏；`preferred` 由 Hyprland 协商原生模式；反例：用户未来把左屏换成 2560 宽屏，写死 mode 立即不可用。位置 1920x0 的偏移假设在待决 Q3/README 注明。 |
| D5 | `hypr/install.sh` 独立实现 `detect_machine()`（直接读 DMI），不读 `machine.lua`。 | 被否：复用 machine.lua 作为唯一真源——install.sh 本就要在生成 machine.lua 之前完成分支，且 machine.lua 可能是旧机型残留（如仓库跨机拷贝）；反例：MacBook 搬了磁盘到新机，残留 `is_macbook=true` 会让 install.sh 装错 GPU 包，直接读 DMI 不会。 |
| D6 | 四段分支用 lua `if is_macbook then ... end` 条件包裹，保持单文件一份配置。 | 被否：拆两份 `hyprland-macbook.lua`/`hyprland-desktop.lua` 由安装脚本选软链——违背「一份配置两机共用」已定方向，公共 69 键位双份维护必漂移；反例：i3 只有单机配置，不存在第二份参照，拆双份后无同步保障。 |
| D7 | waybar/config.jsonc **本阶段零改动**，battery 无电池机显示留组3 冒烟观察后定。 | 被否：预先移除 battery 或给 install.sh 加 waybar config 分支——为未知表现引入双份配置，且 MacBook 直接失去电量显示；反例：waybar 新版可能自动隐藏无电池模块，预改属无据返工（遵循 decisions Q2，不重开）。 |
| D8 | `hypridle.conf` 不触达，两机均保持 30min 挂起禁用。 | 被否：桌面机单独启用挂起——hypridle 静态 conf 不支持条件，必须 install.sh 生成两份配置；反例：桌面机 6min 息屏已够省电，为小收益引入配置分叉不值（遵循 decisions Q3，不重开）。 |
| D9 | README 采用「顶部简介改写 + 插入双机差异章节 + 修正组件表文件名」最小手术，T1 章节原样保留。 | 被否：整篇重写/重排——T1 故障排查是事故一手资料，重写极易丢细节；反例：`t1-revive` 的 `acpi_call` 前置与 `.0002/.0003` 编号坑只有该章有记录。 |
| D10 | 检测失败时 `error()` 显式报错，不默认落 `home=desktop` 静默兜底。 | 被否：静默默认 desktop——MacBook 会按 HDMI-1/DP-1 拓扑加载，屏幕黑/输出不存在且无报错线索，定位成本极高；反例：MacBook 若不慎没跑 install.sh 且 io 被禁，静默 desktop 比显式报错难查十倍。 |

## ⑤ 逐任务组实现要点

### 组1 配置改造（dotfiles 内，落档前完成）

理由：与 explore 组1 对齐；按文件拆 3 个可并行子项，共享契约在 ③ 冻结（DMI 前缀 `MacBookPro`、`machine.lua` 形状、`MACHINE` 枚举值）后互不阻塞。

- **1A `hyprland.lua`**：按 3.1 插入 `detect_is_macbook()` + `is_macbook`；按 3.2 改 monitor/env/input+gesture/brightness 四段；更新文件头第 2 行机型注释为「MacBookPro13,3 / 桌面机 Intel UHD 630 双屏」；不改其余行。
  - 验证断言：
    - `grep -q 'local function detect_is_macbook' hypr/hyprland.lua && grep -q 'io.open("/sys/class/dmi/id/product_name"' hypr/hyprland.lua && grep -q 'machine.lua' hypr/hyprland.lua`
    - `grep -qF 'path_placeholder'` 不适用，改为原值保全检查：
      `for p in 'output   = "eDP-1"' 'mode     = "2880x1800@60"' 'scale    = 1.2' 'XCURSOR_SIZE", "24"' 'natural_scroll = true' 'tap_to_click = true' 'clickfinger_behavior = true' 'disable_while_typing = true' 'fingers = 3' 'XF86MonBrightnessUp' 'XF86MonBrightnessDown'; do grep -qF "$p" hypr/hyprland.lua || exit 1; done`（exit 0）
    - `grep -qF 'output   = "HDMI-A-1"' hypr/hyprland.lua && grep -qF 'output   = "DP-1"' hypr/hyprland.lua && grep -qF 'position = "1920x0"' hypr/hyprland.lua`
    - `grep -c 'is_macbook' hypr/hyprland.lua` ≥ 5（检测函数局部 + 四段分支）
- **1B `hypr/install.sh` + `.gitignore`**：按 3.4 拆包/服务/函数；`EXTRA_AUR` 非空才调 AUR；`write_machine_lua()` 在软链步骤后调用；`.gitignore` 追加 3.5 两条。
  - 验证断言：
    - `sh -n hypr/install.sh` 退出码 0
    - `grep -q 'detect_machine()' hypr/install.sh && grep -q 'write_machine_lua()' hypr/install.sh && grep -q 'MacBookPro\*)' hypr/install.sh`
    - MacBook 专属包都不在共同列表行中：`grep -n 'vulkan-radeon\|mbpfan\|tlp\|brightnessctl' hypr/install.sh` 仅出现在 `macbook)` case 分支与 `EXTRA_AUR` 条件调用行（人工目视 + 行号核对）
    - 桌面机包存在：`grep -q 'vulkan-intel' hypr/install.sh`；`intel-media-driver` 仍在共同包行
    - `grep -q '^hypr/machine.lua$' .gitignore`
    - `git diff --check` 无空白错误
- **1C `hypr/README.md`**：顶部第 3 行改双机描述；组件表第 13 行 `hyprland.conf` → `hyprland.lua` 并补「机器自适应」一句；在组件表后/`## T1 固件` 前插入「## 双机支持」章节，内容含：两机型号、检测链 A→B→C、四段差异表、`install.sh` 机型分支包/服务表、SDDM 手动选会话与 i3 回退、双屏拓扑改动时改 lua monitor 段指引；保留第 28 行起 T1 原章。
  - 验证断言：
    - T1 章等值：`A=$(sed -n '/^## T1 固件/,/^## 其他硬件备注/p' hypr/README.md | sha256sum); B=$(git show HEAD:hypr/README.md | sed -n '/^## T1 固件/,/^## 其他硬件备注/p' | sha256sum); [ "$A" = "$B" ]`（退出码 0；注意 `其他硬件备注` 也在其后，若新增章节插在 T1 前不影响该区间；若插在 `## T1 固件` 之后则必须调整）
    - `grep -q '^## 双机支持' hypr/README.md && grep -q 'hyprland.lua' hypr/README.md && ! grep -q 'hyprland.conf' hypr/README.md`（组件表已修正且全文无残留 `hyprland.conf`；若正文引用旧名需改为 lua/脚本说明）
    - `grep -q 'SDDM' hypr/README.md && grep -q 'machine.lua' hypr/README.md && grep -q 'HDMI-A-1' hypr/README.md && grep -q 'DP-1' hypr/README.md`（README 中桌面输出名用 DRM 名 `HDMI-A-1`【1.72 修正 A1】；1C 章节内容中的双屏拓扑表述同步用 DRM 名，并注明「SDDM 会记住上次所选会话，可随时在会话菜单切回 i3」【1.72 记录级 A5】；组件表顺手修正 `Retina 2x 缩放`→`scale 1.2`、`30min 挂起`→`已禁用（amdgpu 睡眠死机）` 两处既有失实【1.72 记录级 A6】）

组内并行性：1A/1B/1C 三路可并行（文件不相交，契约已冻结）；1B 依赖 3.4 冻结但无需等 1A 完成。

### 组2 本机部署与 A 首验（桌面机执行）

理由：对齐 explore 组2；强顺序依赖（装包→软链与生成→会话内验证）。

- **2A 装包**：桌面机执行 `sh /home/xuqinqin/develop/dotfiles/hypr/install.sh`（需 sudo 交互输入密码）。预期走 `desktop` 分支，装 `vulkan-intel`、不装/不启 `tlp mbpfan`。
  - 验证断言：`pacman -Q vulkan-intel vulkan-radeon tlp mbpfan 2>&1` 中 `vulkan-intel` 存在，`vulkan-radeon/tlp/mbpfan` 输出 `error: package '...' was not found`（未装）；`systemctl is-enabled tlp mbpfan 2>&1` 均非 `enabled`；`systemctl is-enabled sddm upower rtkit-daemon` 均 `enabled`。
- **2B 软链与 machine.lua 校验**：同脚本步骤 5/6 已执行。
  - 验证断言：`[ "$(readlink -f ~/.config/hypr)" = "/home/xuqinqin/develop/dotfiles/hypr" ] && [ "$(readlink -f ~/.config/waybar)" = "/home/xuqinqin/develop/dotfiles/hypr/waybar" ]`；`cat ~/.config/hypr/machine.lua` 输出含 `return { is_macbook = false }`；`git -C /home/xuqinqin/develop/dotfiles status --short hypr/machine.lua` 为空（已忽略）；再次执行 `sh hypr/install.sh` 输出包含 `all packages satisfied`（tool.sh `tool.sh:19`）且 `skip  : /home/xuqinqin/develop/dotfiles/hypr/machine.lua (is_macbook = false)` 与各 `skip  : ~/.config/...` 软链行（幂等证明）。
- **2C A 首验（首验决定是否触发 B/C）**：重启 → SDDM 手选 Hyprland 会话（不从默认改）进入后执行验证。
  - 验证断言：
    - 配置无错：`hyprctl configerrors` 输出为空（无 `Config error`/`error` 行）
    - 桌面分支生效（证明 A 读 DMI 成功且取到 desktop）：`hyprctl monitors -j | jq -r '.[].name' | sort | tr '\n' ' '` 为 `DP-1 HDMI-A-1 `；`hyprctl monitors -j | jq -c '.[] | {name,x,y,width,height,scale}'` 中 `HDMI-A-1` 为 `x:0,y:0,width:1920,height:1080`，`DP-1` 为 `x:1920,y:0`（输出名以本断言实测为准；若实测仍为 `HDMI-1` 则按实测回改 lua monitor 段【1.72 修正 A1 兜底】）
    - 反向判据：若 `hyprctl configerrors`/会话日志出现 `[hyprland.lua] 无法识别机型` 或配置加载失败 → A 失败，转入 **B 分支**（`machine.lua` 已由 2B 生成）：重载 `hyprctl reload` 后仍报错 → B 也失败 → 触发 **C 上浮**：停止执行，记录日志并回报用户重议（选项含 install.sh 直生成部署态主配置，牺牲一份配置纯净性）
    - 触控板/手势/亮度键在桌面机不生效（`hyprctl getoption input:touchpad:natural_scroll` 不适用时以 `hyprctl configerrors` + 无触摸板设备为由人工确认，不列为阻塞断言）
    - `journalctl --user -b -t hyprland 2>&1 | tail -50` 无 lua 报错栈

组内并行性：2A→2B→2C 严格串行；2B 内软链校验与幂等重跑可在 2C 前完成。

### 组3 冒烟验证（桌面机全量 + MacBook 静态回归）

理由：对齐 explore 组3；3A 会话内人工/命令核对、3B MacBook 侧仅静态回归（无真机）可在组2 后并行启动。

- **3A 桌面机冒烟（在 Hyprland 会话中逐项；失败项记录 stderr/截图，回退 = SDDM 选 i3）**
  1. SDDM 会话与默认不切：`test -f /usr/share/wayland-sessions/hyprland.desktop && test -f /usr/share/xsessions/i3.desktop`（退出 0）；`sudo grep -Rn 'Session=' /etc/sddm.conf /etc/sddm.conf.d/ 2>/dev/null | grep -i default-session` 不存在且 `grep -Rn 'hyprland' /etc/sddm.conf /etc/sddm.conf.d/ 2>/dev/null` 为空（证明未改系统 SDDM 默认）
  2. 双屏位置：同 2C `hyprctl monitors -j` 断言（HDMI-A-1 在 0x0、DP-1 在 1920x0，窗口可跨屏移动）；3A.1 断言措辞为「**未修改 /etc/sddm.conf\* 默认配置**」并另记 `grep -n 'RememberLastSession' /usr/lib/sddm/sddm.conf.d/default.conf` 的实际值（SDDM 记住上次会话的行为说明，非阻塞）【1.72 记录级 A5】
  3. 输入法：`pidof fcitx5` 存在；`fcitx5-remote -n` 输出非空；在 kitty 中手动切换中文并输入汉字成功（`fcitx5-remote -n` 状态变化）
  4. Xwayland 应用：启动 Chrome/Slack/飞书/JetBrains 各一，`hyprctl clients -j | jq -r '.[].class'` 均出现对应 class 且窗口可聚焦/输入；Electron 应用进程环境 `xargs -0 -L1 -a /proc/$(pgrep -n google-chrome-stable)/environ | grep -q ELECTRON_OZONE_PLATFORM_HINT=auto`（无进程则记失败）
  5. 启动器/截图/剪切板/通知：按 `Super+D` 出现 fuzzel 窗口（`hyprctl clients -j | jq -r '.[].class' | grep -qi fuzzel`）；`test -x ~/.config/hypr/script/screenshot.sh`；按 `Super+Shift+S` 截图后 mako 通知出现且新文件落盘（`ls -t ~/Pictures 2>/dev/null | head` 有新增，按脚本实际输出目录核实）
  6. 锁屏：按 `Super+Ctrl+L` 后 `pidof hyprlock` 存在；解锁恢复
  7. 音量：`pactl get-sink-volume @DEFAULT_SINK@` 记前值 → 按 `XF86AudioRaiseVolume` 键 → 复取值变化 +10%；`pactl info | grep -q 'Server Name: PulseAudio (on PipeWire'`
  8. 网络模块观察（非阻塞）：有线/WiFi 显示可读；记录 `journalctl --user -b | grep -i waybar | grep -i network` 有无异常
  9. **battery 观察（R2 派生，仅记录不预期改动）**：`ls /sys/class/power_supply/` 无 `BAT*`；查看 waybar 右侧 battery 区实际显示（如 `NO BAT`/空白/隐藏），记录 `journalctl --user -b | grep -i waybar | grep -i battery` 输出与显示截图；**可接受则零改动**，显示不佳则上报用户按机器处理方式届时定，不在本设计内预改
  10. hypridle 保持禁用：`grep -n 'systemctl suspend' hypr/hypridle.conf` 仅出现在注释行（`^#`），`systemctl --user status hypridle` active
- **3B MacBook 静态回归（不触达真机；假设 DMI/输出名不变）**
  - 断言：
    - 原值保全循环同 1A（全部 exit 0）
    - `git diff HEAD -- hypr/hyprland.lua` 人工过目：新行仅检测函数、条件壳与桌面分支；原 MacBook 配置行仅缩进/条件包裹变化，数值逐字相同
    - `git show HEAD:hypr/install.sh` 与新版对比：`vulkan-radeon brightnessctl tlp` 与 `mbpfan` 仍在（移入 macbook 分支）；`SERVICES` macbook 行含 `sddm tlp mbpfan rtkit-daemon upower`（与旧 `hypr/install.sh:38` 等值）；`intel-media-driver` 仍在共同包
    - `sh -n hypr/install.sh` 退出 0；`sh -c '. ./hypr/install.sh'` 不直接可跑（会真装包，禁止），改为用 DMI 桩验证分支逻辑：`sed -n '/^detect_machine/,/^}/p' hypr/install.sh` 文本核对 + 在临时副本把 `cat /sys/class/dmi/id/product_name` 替换为 `echo MacBookPro13,3` 跑 `sh -c` 片段断言输出 `macbook`（临时文件放 `/tmp/opencode`，不入仓）
  - 结论口径：MacBook 无法实测，仅声明静态等值通过并登记为假设（见 ⑥ A3）

组内并行性：3A 与 3B 可并行；3A 内 1→10 顺序在会话中执行（单项失败即记缺陷并继续其余项，最后统一判定是否阻塞）。

## ⑥ 设计假设与未决项

**假设（沿用上游 + 本设计新增）**
- A1（上游）：Hyprland lua 运行时允许 `io` 读 DMI；不确定 → 组2 2C 首验，失败走 B，再失败走 C 上浮。
- A2（上游）：两机 dotfiles 路径均为 `/home/xuqinqin/develop/dotfiles`（壁纸绝对路径与 `home` 缺省值成立），且用户名均为 `xuqinqin`。
- A3（上游/新增）：MacBook 侧 DMI 仍为 `MacBookPro13,3`、内屏仍为 `eDP-1 2880x1800@60 scale 1.2`；本变更无法真机实测，仅静态回归（3B），若实际不符需二次修正。
- A4（上游）：SDDM 自动发现 `/usr/share/wayland-sessions/hyprland.desktop` 且手动选择即可进入；不改任何 SDDM 配置。
- A5（上游）：桌面机显示器拓扑稳定为 DRM connector `HDMI-A-1` 左主 1920 宽 + `DP-1` 右（sysfs `card1-HDMI-A-1`/`card1-DP-1` 均已实证 connected）；左屏若变宽，`position = "1920x0"` 需按 README 指引手改。
- A6（新增）：`~/.config/hypr` 软链由 `link_config` 保证指向 `$BASEDIR`，因此生成 `machine.lua` 落在仓库目录并用 `.gitignore` 忽略；若用户曾手工替换为真实目录副本，软链步骤会按既有幂等逻辑备份旧目录再重建，仍成立。
- A7（新增）：`intel-media-driver` 保留共同包不会给桌面机引入冲突（两机均为 Intel 核显/双显卡）。
- A8（新增）：`hyprland.lua` 中 `is_macbook` 仅作读侧判断不影响 0.57 Lua DSL 任何既有 API；条件包裹不改变原配置键求值顺序。

**未决项（均已上浮为待决问题，见下节）**
- 根 `install.sh` 未调用 `hypr/install.sh`；本设计按非目标不触达，但属现状缺口。
- `.gitignore` 是否算可接受的第 5 个触达文件（本设计已纳入并给理由）。
- 桌面双屏位置用绝对 `1920x0` 对左屏宽度的硬假设。

## 待决问题

### Q1 根 `install.sh` 是否接入 `hypr/install.sh`
- **问题**：`/home/xuqinqin/develop/dotfiles/install.sh:22-34` 调用 13 个子模块 install.sh，唯独没有 `hypr/install.sh`；新机器需手动进 `hypr/` 执行 `sh install.sh`（README 已有写），本次是否顺手接入？
- **选项**：a) 不接入，保持本变更最小触达面（README 已写明手动命令）；b) 在根 `install.sh:33` 后补 `sh $BASEDIR/hypr/install.sh`。
- **推荐**：a——需求与 explore 触达面均只列 `hypr/` 四文件，根 install.sh 接入属范围外，且 `hypr/install.sh` 含 AUR（yay）与 sudo systemctl 交互，可能与根脚本整体执行流冲突；留待单独小变更评估。**【1.72 质疑 A4 提出对向观点】**：质疑线推荐 b——根脚本本已调用多个交互式子脚本（交互冲突论据不充分），不接入使新机一键安装跳过 Hyprland 全部部署路径；**两线推荐冲突，留落档分歧点由用户裁决**；若用户仍选 a，README 必须写明「根 install.sh 不装 hypr，需手动执行 hypr/install.sh」。
- **影响面**：`install.sh`（根）；若选 b 则组1 新增一文件改动与幂等验证。

### Q2 `hypr/machine.lua` 落盘位置与忽略方式
- **问题**：decisions 约定兜底文件路径为 `~/.config/hypr/machine.lua`，但该路径是仓内软链（`hypr/install.sh:60`），无条件生成会污染工作区；本设计选择写入 `$BASEDIR/machine.lua` + `.gitignore` 加 `hypr/machine.lua`，使触达面多出 `.gitignore`（第 5 个文件）。
- **选项**：a) 按本设计：写 `$BASEDIR/machine.lua` + `.gitignore` 忽略（运行时仍等价 `~/.config/hypr/machine.lua`）；b) 改写路径到仓库外（如 `~/.local/share/hypr/machine.lua`）并改 `hyprland.lua` dofile 寻址——偏离 decisions 路径约定；c) 仅 A 失败后手工生成，不进 `install.sh` 逻辑（运维往返长）。
- **推荐**：a——不改收敛约定的运行时路径、零运维往返、`.gitignore` 改动极小。
- **影响面**：`.gitignore`、`hypr/install.sh`、`hypr/README.md`；若选 b 需调整 `hyprland.lua` 寻址路径。

### Q3 双屏拓扑硬编码程度
- **问题**：桌面机 monitor 分支写为 `HDMI-1 preferred 0x0` + `DP-1 preferred 1920x0`，隐含「左屏宽度 1920」；是否需要更自适应（如 `position = "auto"` 或按分辨率动态算）？
- **选项**：a) 保留绝对 `1920x0`（与 explore 表一致，README 注明换屏手改）；b) 用 `position = "auto"` 左右自动排布（顺序/左右主屏关系可能与现状不一致，需实测确认）；c) 动态探测输出宽高再拼位置（lua 侧无可靠 `hyprctl` 同步探测，复杂度高）。
- **推荐**：a——拓扑稳定且断言明确，风险已在 A5/README 登记；若后续换屏再调。
- **影响面**：`hypr/hyprland.lua` monitor 桌面分支；组2/组3 的双屏位置断言期望值。

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：/tmp/spec-flow/2026-12-16-hyprland-multi-machine/challenge.md
- 路由：challenge=opencode-go/deepseek-v4.1-flash（ROUTE-ACK 自证；原路由 zai-coding-cn/glm-5.4 与 fallback deepseek-official/deepseek-flash 在本环境均不可用 → 三档回退第②档继承会话模型，平台解析为 opencode-go/deepseek-v4.1-flash；主路由失败已实证，fallback 沿用 1.7 实证，均留痕）
- 档位：L2（同 1.7——触达面 5 文件 + 新接口/数据形状，判据见 challenge.md 二）
- 覆盖：触达面 5 项，攻击覆盖 5 项（另覆盖 ③ 3.1–3.5 全部接口/数据形状、④ D1–D10 全部决策）
- 攻击点：7 条（翻案级 0 / 修正级 4 / 记录级 3）
- 关键证据：A1——sysfs `/sys/class/drm/card1-HDMI-A-1`、`card1-DP-1` 均 connected（xrandr 的 `HDMI-1` 是 X11 别名，Hyprland 用 DRM connector 名）；A2——`product= ;;` 离开 case 上下文是 POSIX 语法错误；A3——`pacman -Q upower` not found 但设计 enable 且断言 enabled；A4——根 install.sh:22-34 调 13 个子模块唯独无 hypr
- 结论：**部分修正**——方向性决策（一份配置 + 条件分支、A→B→C 检测链、DMI 分支、SDDM 不写默认、T1 保留）全部幸存，无翻案级
- 处置：修正级 A1（桌面输出名改 `HDMI-A-1`，已改 3.2/1A/1C/2C/3A.2/A5 各处并保留 2C 实测兜底）、A2（`product=`，已改 3.4）、A3（共同包补 `upower`，已改 3.4）已并入本设计落档；A4（Q1 推荐冲突）并入落档分歧点提问由用户裁决（Q1 节已注双视角）；记录级 A5（SDDM RememberLastSession 说明进 README 与 3A.1 措辞，已并入 1C/3A.2 断言注记）、A6（组件表两处既有失实顺手修正，已并入 1C 断言注记）、A7（machine.lua 跨机残留风险：README 强调新机先跑 hypr/install.sh 重新生成）作为风险条目留痕
- 未触发、降档依据：无未触发/降档；L2 全深度执行，路由三档回退第②档已留痕于「路由」行

## 附：阶段 1.75 界面演示（判定与确认）

1.75 未触发：C1 不成立——本变更触达面为 Hyprland lua 配置 DSL、POSIX shell 安装脚本、jsonc 与 markdown 文档，不含任何页面/组件/弹窗/仪表盘/布局或视觉改版，命中 ui-demo 排除表第一行（纯后端/CLI/数据迁移/配置/脚本）。

## 附：组段终形态（执行期维护，spec-apply；随批次提交入库）

### 组1 配置改造（2026-12-17 完成，4/4 任务核对通过）

实测事实与终形态：
- `hypr/hyprland.lua` 实文件为多行对齐表 DSL 写法；design ③ 的紧凑单行 monitor 示意仅为契约形，落地沿用实文件风格（桌面分支 HDMI-A-1/DP-1 按多行对齐表写，值与契约一致）
- touchpad 条件化实现形态：局部 `input` 表（kb_layout/follow_mouse/sensitivity 两机共用）+ `input.touchpad` 仅 macbook 挂载四键，仍单次 `hl.config({ input = input })` 下发（避免拆两次 hl.config 的 DSL 合并语义不确定；语义等同原单次调用）——1.1 回执偏差项，核对接受
- `machine.lua` 生成步骤落位：link_config 软链之后、chmod 兜底之前；幂等输出 `skip  : <path> 已是最新 (<body>)` / `write : <path> (<body>)`（与 tasks 2.2 断言措辞一致）
- 头注释机型号按 README「机型更正」改 13,3（核对发现 14,2 残留失实——README 明确记载 14,2 是 13" 2017 误记，本机实为 MacBookPro13,3；steer apply-1-1 同实例修复，复验过）
- README「双机支持」章节落位：`## 组件与部署` 后、`## T1 固件` 前；T1 区间（`^## T1 固件`→`^## 其他硬件备注`，覆盖 T1/蓝牙/WiFi 三章）sha256 与 HEAD 等值断言通过（T1-intact）
- 验收数据：4 任务验证句全过（T1.1 五句含 MacBook 原值 grep -F 循环 11 模式、is_macbook 计数 10；T1.2 六句含 machine.lua 忽略与 diff --check；T1.3 结构断言 + sha256 等值；T1.4 单行接入 + sh -n）；`git diff --check` 全程无输出
- 路由核对：五轮派发/续话 ROUTE-ACK 均 deepseek-v4.1-flash，与快照 apply=opencode-go/deepseek-v4.1-flash 一致，派发参数 provider/model 齐备

### 组2 本机部署与 A 首验（2026-12-17 完成，3/3 任务核对通过）

实测事实与终形态：
- 装包（用户执行 install.sh，desktop 分支）：共同+桌面 16 包全装（hyprland 0.57.2-4 等），笔记本专属 `vulkan-radeon/tlp/mbpfan` 未装（=3），`sddm/rtkit-daemon/upower` enabled×3、tlp/mbpfan 非 enabled×2——机型分支正反断言全过
- 幂等：第二遍暴露 R2（`write_machine_lua` 的 grep 模式以 `--` 开头被解析为选项 → 每次重写）；apply-1-2 同实例修复（2 行加 `-e`）；沙盒两遍（write→skip）+ 第三遍端到端（run3：`all packages satisfied` + `skip  : ...machine.lua 已是最新`、grep 报错清零）双证
- **A 首验成功（计划期最大风险解除）**：Hyprland 会话内 `hyprctl configerrors` 空输出——lua `io` 读 DMI 生效，A 档工作，未触发 B/C 兜底；监视器 `DP-1 HDMI-A-1`，HDMI-A-1 x:0,y:0,1920x1080,scale1（主左）、DP-1 x:1920,y:0（右）——1.72 修正 A1 的 DRM 名断言精确命中
- SDDM：`/etc/sddm.conf*` 无 Session= 配置（grep exit 2，路径不存在）——默认会话零改动实证；`/usr/lib/sddm/sddm.conf.d/default.conf:6` Session= 空值、`:85 RememberLastSession=true`、`:91 ReuseSession=true`（内建记住上次会话，A5 README 表述依据）
- journalctl --user -b 无 hyprland error/无法识别机型 输出

### 组3 应用与冒烟（2026-12-17 完成，3/3 任务核对通过）

实测事实与终形态：
- 3.1 会话基础冒烟：SDDM 会话项并存（hyprland.desktop + i3.desktop）、五守护 exec-once 全起（waybar/mako/hyprpaper/hypridle/fcitx5）、`hypridle.conf` suspend 仅注释行；V4 口径修正（R3：hypridle 走配置自启动非 systemd unit）
- 3.2 应用与交互冒烟：fcitx5 汉字 ✓、Chrome/JetBrains 窗口 ✓、fuzzel ✓、截图落盘 ✓（~/Pictures/Screenshots/20261217-095401.png + wl-copy + mako）、锁屏 ✓、音量降 ✓（40%→10% pactl 实证）/升 ✗ → 定位 R4 并修复（$mod+=，用户实测生效 10%→30%）、battery 无电池机零改动（waybar config 含 battery 模块，无 /sys/class/power_supply 数据自动隐藏，两机共用正确行为）、slack/feishu 缺装按「失败项记录不阻塞」处置、keyd 功能键重映射备注（R5）
- 3.3 MacBook 静态回归：原值保全 grep 循环 11 模式过、diff 五 hunk 逐行过目（新增仅检测函数+条件壳+桌面分支+头注释，MacBook 原值仅缩进变化）、DMI 三桩（MacBookPro13,3→macbook / System Product Name→desktop / 空→desktop）全中、sh -n 过
- 音量键修复落位：hyprland.lua 音量段最终形态为 `$mod+=` / `$mod+-` / `$mod+.` 三键（SHIFT+equal 死键删除），注释含 R4 说明
