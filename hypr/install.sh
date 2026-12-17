#!/bin/sh

BASEDIR=$(
  cd "$(dirname "$0")"
  pwd
)

echo --------------------------------------------------------
echo ---- install hyprland and config in $BASEDIR...... ----
echo --------------------------------------------------------

# 机型检测：直接读 DMI（不信任 machine.lua 残留），缺失默认 desktop
detect_machine() {
  product=
  if [ -r /sys/class/dmi/id/product_name ]; then
    product=$(cat /sys/class/dmi/id/product_name 2>/dev/null)
  fi
  case "$product" in
  MacBookPro*) echo macbook ;;
  *) echo desktop ;;
  esac
}

MACHINE=$(detect_machine)
echo "machine: $MACHINE"

# 按机型追加的包 / AUR 包 / 系统服务
case "$MACHINE" in
macbook)
  EXTRA_PKGS="vulkan-radeon brightnessctl tlp"
  EXTRA_AUR="mbpfan"
  SERVICES="sddm tlp mbpfan rtkit-daemon upower"
  ;;
*)
  EXTRA_PKGS="vulkan-intel"
  EXTRA_AUR=
  SERVICES="sddm rtkit-daemon upower"
  ;;
esac

# 1) 依赖包（官方仓库; kitty/mako/fuzzel 等; 字体含 JetBrainsMono Nerd Font; 末尾按机型追加）
#    注意: grim/slurp 是 xdg-desktop-portal-hyprland Screenshot 的运行时硬依赖
#    (portal 以 shell 方式调用 grim 抓屏, flameshot 截图链路必需), 不可卸载
sh $BASEDIR/../tool.sh \
  hyprland waybar hyprlock hypridle hyprpaper fuzzel \
  grim slurp wl-clipboard cliphist mako kitty libnotify \
  hyprpolkitagent xdg-desktop-portal-hyprland \
  mesa intel-media-driver upower sddm \
  fontconfig noto-fonts ttf-dejavu noto-fonts-cjk ttf-jetbrains-mono-nerd \
  fcitx5 fcitx5-gtk fcitx5-configtool fcitx5-chinese-addons \
  pipewire-pulse pavucontrol rtkit \
  $EXTRA_PKGS

# AUR 包（仅 MacBook 需要; tool.sh 内部统一走 yay）
if [ -n "$EXTRA_AUR" ]; then
  sh $BASEDIR/../tool.sh $EXTRA_AUR
fi

# 1.1) Touch Bar 说明 (本机为 T1 机型, 2016/2017):
#   T1 固件存放于 ESP 的 EFI/APPLE/EMBEDDEDOS/, 全盘安装 Linux 会将其擦除。
#   擦除后 iBridge 以 05ac:1281 (recovery) 出现, Touch Bar/摄像头/ALS 全部失效,
#   且任何 Linux 驱动都无法工作 (均要求 05ac:8600)。只能由 macOS 重写固件修复。
#   检查: lsusb | grep 05ac   (8600=正常, 1281=固件缺失)
#   若固件正常, 可装 DKMS 驱动点亮 Touch Bar:
#     yay -S --needed dkms linux-headers
#     git clone https://github.com/AJ-dev-i60/t1-touchbar && cd t1-touchbar && sudo ./install.sh

# 2) 音频：pipewire-pulse 作为 pulseaudio 兼容层（pactl/pavucontrol 依赖）
systemctl --user enable --now pipewire-pulse.socket pipewire-pulse.service 2>&1

# 3) 系统服务（需要 sudo 密码; 注意 rtkit 的单元名是 rtkit-daemon；按机型）
sudo systemctl enable $SERVICES 2>&1

# 4) 字体缓存（JetBrainsMono Nerd Font 刚安装后刷新）
fc-cache -f >/dev/null 2>&1

# 5) 备份式软链：已指向正确目标则跳过（幂等），旧配置先备份为 *.bak.<时间戳>
link_config() {
  target=$1
  link_path=$2
  if [ -L "$link_path" ] && [ "$(readlink "$link_path")" = "$target" ]; then
    echo "skip  : $link_path 已指向 $target"
    return 0
  fi
  if [ -e "$link_path" ] || [ -L "$link_path" ]; then
    backup="$link_path.bak.$(date +%Y%m%d%H%M%S)"
    mv "$link_path" "$backup"
    echo "backup: $link_path -> $backup"
  fi
  ln -s "$target" "$link_path"
  echo "link  : $link_path -> $target"
}

link_config "$BASEDIR" ~/.config/hypr
link_config "$BASEDIR/waybar" ~/.config/waybar
link_config "$BASEDIR/mako" ~/.config/mako
link_config "$BASEDIR/fuzzel" ~/.config/fuzzel
# kitty 复用 software/kitty 配置（不跑 X11 向的 software/install.sh）
link_config "$BASEDIR/../software/kitty" ~/.config/kitty

# 5.1) 机型兜底数据 machine.lua（无条件幂等生成，供 hyprland.lua 读 DMI 失败时兜底）
write_machine_lua() {
  if [ "$MACHINE" = "macbook" ]; then
    is_macbook=true
  else
    is_macbook=false
  fi
  lua_file="$BASEDIR/machine.lua"
  header="-- 由 hypr/install.sh 自动生成（兜底数据，勿手改；见 .gitignore）"
  body="return { is_macbook = $is_macbook }"
  if [ -f "$lua_file" ] &&
    grep -qxF -e "$header" "$lua_file" &&
    grep -qxF -e "$body" "$lua_file"; then
    echo "skip  : $lua_file 已是最新 ($body)"
    return 0
  fi
  printf '%s\n%s\n' "$header" "$body" >"$lua_file"
  echo "write : $lua_file ($body)"
}

write_machine_lua

# 6) 脚本执行位兜底（压缩包/其他方式分发时 x 位可能丢失）
chmod +x "$BASEDIR"/script/*.sh

echo --------------------------------------------------------
echo ---- Done. 重启后于 SDDM 选择 Hyprland 会话 ----
echo --------------------------------------------------------
