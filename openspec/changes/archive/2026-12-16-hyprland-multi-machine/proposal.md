# hyprland-multi-machine

## Why

桌面机（Arch + SDDM + Intel UHD 630 双屏）当前只能用 X11/i3 会话；而 dotfiles 的 `hypr/` 配置仅适配 MacBook Pro 2016（写死 eDP-1 Retina、Mac 键盘与笔记本包/服务）。需要让桌面机可以在 SDDM 手选 Hyprland 会话，且一份配置两机共用、机器差异自适应，i3 保留随时回退。

## What Changes

- `hypr/hyprland.lua`：顶部新增机器检测（A: lua `io` 读 DMI → B: `dofile machine.lua` 兜底 → C: 显式报错上浮）；monitor/`XCURSOR_SIZE`/touchpad+三指手势/亮度键四段按 `is_macbook` 条件化；其余 69 键位、外观、动画、窗口规则原样共用。桌面分支输出名用 DRM connector 名（`HDMI-A-1`/`DP-1`，sysfs 实证，非 X11 的 `HDMI-1`）
- `hypr/install.sh`：新增 `detect_machine()`（DMI 前缀 `MacBookPro`）；包列表拆共同/机型专属（MacBook: `vulkan-radeon brightnessctl tlp` + AUR `mbpfan`；桌面: `vulkan-intel`）；服务 enable 按机型裁剪；共同包补装 `upower`（原 enable 却未装包）；幂等生成兜底数据 `hypr/machine.lua`
- 根 `install.sh`：末尾接入 `sh $BASEDIR/hypr/install.sh`（新机一键部署覆盖 Hyprland；用户 2026-12-17 裁定接入）
- `.gitignore`：忽略 `hypr/machine.lua`（install.sh 按本机 DMI 生成的部署态数据，不入库）
- `hypr/README.md`：新增「双机支持」章节（机型差异表、A→B→C 检测链、SDDM 手选会话与 i3 回退、SDDM 记住上次会话的行为说明、双屏拓扑改动指引、新机先跑 `hypr/install.sh`）；修正组件表既有失实（`hyprland.conf`→`hyprland.lua`、`Retina 2x`→`scale 1.2`、`30min 挂起`→已禁用）；T1 固件章节逐字保留
- 不触达：`i3/`、`hypr/hypridle.conf`（两机均保持 30min 挂起禁用）、`hypr/hyprlock.conf`、`hypr/hyprpaper.conf`、`waybar/config.jsonc`（battery 模块桌面表现留冒烟实测后再定）、SDDM 系统配置（不切默认会话）

## Capabilities

### New Capabilities

- `hyprland-desktop`: Hyprland Wayland 桌面的多机部署与运行能力——install.sh 按机器 DMI 分支装包/启服务并生成兜底数据，hyprland.lua 单文件按机型自适应（显示器拓扑、输入设备、环境变量），SDDM 手选会话进入且 i3 保留回退路径。

### Modified Capabilities

（无——现有 specs 均为 agent skills 域，与本次变更无交集）

## Impact

- 触达文件（全部在 dotfiles 根仓）：`hypr/hyprland.lua`、`hypr/install.sh`、根 `install.sh`、`.gitignore`、`hypr/README.md`（共 5 文件；`hypr/machine.lua` 为生成的忽略文件不计触达）
- 系统侧（执行期）：经 `tool.sh`/yay 安装 hyprland 全家桶（两机共同 ~29 包 + 机型专属）、`sudo systemctl enable sddm rtkit-daemon upower`（桌面机）；本机已具备 mesa/vulkan-intel/fcitx5/kitty/sddm/pipewire-pulse
- 风险：Hyprland lua 运行时是否允许 `io` 读 DMI 无法在线查证（网络拦截）——执行期首验，兜底链 A→B→C 预定义；MacBook 无真机回归，仅静态核对
