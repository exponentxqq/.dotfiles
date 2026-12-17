# hyprland-desktop 规格（delta）

## Purpose

让 dotfiles 的 Hyprland 桌面配置支持多机部署：install.sh 按机器 DMI 分支安装包与启用服务，hyprland.lua 单份配置按机型自适应加载（显示器、输入设备、环境变量），SDDM 手选进入 Hyprland 且保留 i3 回退路径。

## ADDED Requirements

### Requirement: 配置按机型自适应加载

hyprland.lua SHALL 在加载时识别当前机型（MacBook vs 桌面机）并只应用对应机器的配置段：MacBook 应用 eDP-1 2880x1800@60 scale 1.2 显示器、触摸板（自然滚动/点击）、三指横滑切工作区手势、亮度键与 `XCURSOR_SIZE=24`；桌面机应用 `HDMI-A-1`（preferred，0x0，主屏）+ `DP-1`（preferred，1920x0）双屏且不应用触摸板/手势/亮度键。其余配置（键位、外观、动画、自启动、窗口规则）两机 SHALL 完全一致。

机型识别 SHALL 按固定顺序降级：优先运行时读取 DMI；失败时使用 install.sh 预生成的机型数据文件（`hypr/machine.lua`，含 `is_macbook` 布尔）；两者均不可用时 SHALL 显式报错阻止静默错误机型加载，不得默认任一机型。

#### Scenario: 桌面机加载桌面分支

- **WHEN** 在桌面机（DMI 非 `MacBookPro*`）启动 Hyprland 会话
- **THEN** `hyprctl monitors -j` 显示 `HDMI-A-1` 位于 0x0、`DP-1` 位于 1920x0，无触摸板手势生效，且无配置错误输出

#### Scenario: MacBook 原值保全

- **WHEN** MacBook（DMI `MacBookPro*`）加载改造后的 hyprland.lua
- **THEN** eDP-1 2880x1800@60 scale 1.2、touchpad 四项、三指手势、XF86MonBrightness 亮度键的配置值与改造前逐字一致

#### Scenario: 机型识别全部失败时报错

- **WHEN** lua 运行时无法读 DMI 且 `machine.lua` 缺失或不可读
- **THEN** 配置加载显式报错（含指引用信息），不按任一默认机型静默加载

### Requirement: install.sh 按机型分支部署

hypr/install.sh SHALL 依据 DMI `product_name` 前缀 `MacBookPro` 判定机型并分支：MacBook 安装 `vulkan-radeon`、`brightnessctl`、`tlp` 与 AUR `mbpfan`，启用 `sddm tlp mbpfan rtkit-daemon upower`；桌面机安装 `vulkan-intel`，启用 `sddm rtkit-daemon upower`（不安装/启用 `tlp`、`mbpfan`、`brightnessctl`、`vulkan-radeon`）。共同包（含 `upower`、`intel-media-driver`）两机 SHALL 均安装。

install.sh SHALL 幂等：重复执行时不重装已满足的包、不重复写已等值的 `machine.lua`、软链已指向正确目标时跳过；并 SHALL 每次按本机 DMI 生成机型数据文件 `hypr/machine.lua`（仅含 `is_macbook` 布尔），该文件 SHALL 被 git 忽略不入库。

#### Scenario: 桌面机安装走桌面分支

- **WHEN** 在桌面机执行 `sh hypr/install.sh`
- **THEN** 安装 `vulkan-intel` 且 `vulkan-radeon`/`tlp`/`mbpfan` 未安装，`sddm`/`rtkit-daemon`/`upower` 为 enabled，`hypr/machine.lua` 含 `is_macbook = false` 且 `git status` 不显示该文件

#### Scenario: 重复执行幂等

- **WHEN** 连续两次执行 `sh hypr/install.sh`
- **THEN** 第二次输出包含「包已满足」语义与 `machine.lua`/软链的 skip 记录，且退出码为 0

### Requirement: SDDM 会话可选且保留回退

变更 SHALL NOT 修改 SDDM 默认会话配置（`/etc/sddm.conf*`）：Hyprland 安装后登录界面 SHALL 出现 Hyprland 会话项供手动选择，i3 会话项 SHALL 保留可用。README SHALL 说明 SDDM 会记住上次所选会话、随时可切回 i3 的行为。

#### Scenario: 会话项出现且默认不变

- **WHEN** Hyprland 包装成后查看 `/usr/share/wayland-sessions/` 与 `/usr/share/xsessions/`
- **THEN** 前者含 `hyprland.desktop`，后者仍含 `i3.desktop`，且 `/etc/sddm.conf` 与 `/etc/sddm.conf.d/` 无本次新增的会话配置

### Requirement: 根安装入口接入 Hyprland

根 `install.sh` SHALL 调用 `sh $BASEDIR/hypr/install.sh`，使新机执行根安装脚本即完成 Hyprland 的机器分支部署（含机型数据文件生成）；接入行 SHALL 不因 hypr 子脚本的失败中断根脚本其余模块的执行（沿用根脚本现有无 `set -e` 语义）。

#### Scenario: 根脚本一键覆盖 Hyprland

- **WHEN** 在新机执行根 `install.sh`
- **THEN** 执行流包含 `hypr/install.sh` 调用（输出可见其安装与 machine.lua 生成记录），且其后模块（若有）照常执行

### Requirement: 双机差异与运维指引文档化

hypr/README.md SHALL 新增双机支持说明：两机型号与差异表、机型识别降级链、install.sh 机型分支包/服务、SDDM 手选与 i3 回退、双屏拓扑变更时需手改 lua monitor 段的指引、新机须先运行 `hypr/install.sh` 重新生成机型数据的提示；并 SHALL 修正组件表既有失实（`hyprland.conf`→`hyprland.lua`、Retina 缩放实际为 1.2、30min 挂起已禁用）。T1 固件章节 SHALL 逐字保留不变。

#### Scenario: 双机章节存在且 T1 保留

- **WHEN** 阅读改造后的 hypr/README.md
- **THEN** 含「双机支持」章节与上述运维指引，组件表无 `hyprland.conf` 残留失实，T1 章节内容与改造前逐字一致
