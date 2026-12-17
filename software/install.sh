#!/bin/sh

BASEDIR=$(
  cd "$(dirname "$0")"
  pwd
)

echo --------------------------------------------------------
echo ---- install tool softwares and config in $BASEDIR...... ----
echo --------------------------------------------------------

sh $BASEDIR/../tool.sh kitty copyq flameshot
if [ -d ~/.config/kitty ]; then
  rm -rf ~/.config/kitty
fi
ln -s $BASEDIR/kitty ~/.config/kitty

# flameshot 截图配置 (整目录软链; ini 已去 X11 legacy 模式, Hyprland/Wayland 走 portal)
if [ -d ~/.config/flameshot ]; then
  rm -rf ~/.config/flameshot
fi
ln -s $BASEDIR/flameshot ~/.config/flameshot

sh $BASEDIR/../tool.sh tdrop

# ~/Documents/captures: flameshot 默认保存目录 (flameshot.ini 的 savePath)
mkdir -p ~/Documents/captures

sh $BASEDIR/../tool.sh albert

sh $BASEDIR/../tool.sh alsa-utils
if [ -d ~/.asoundrc ]; then
  rm -rf ~/.asoundrc
  ln -s $BASEDIR/amixer/asoundrc ~/.asoundrc
fi

sh "$BASEDIR/ranger/install.sh"

# wireplumber 未安装时跳过（全新机器上 pipewire-pulse 由 i3/install.sh 稍后安装）
command -v wireplumber >/dev/null 2>&1 && sh "$BASEDIR/wireplumber/install.sh"
