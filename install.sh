#!/bin/sh

BASEDIR=$(
  cd "$(dirname "$0")"
  pwd
)

echo --------------------------------------------------------
echo ---- start install and config in root: $BASEDIR ----
echo --------------------------------------------------------

if [ ! -d ~/bin ]; then
  mkdir ~/bin
fi
if [ ! -d ~/.config ]; then
  mkdir ~/.config
fi

command -v curl >/dev/null 2>&1 || { sh $BASEDIR/tool.sh curl >&2; }
command -v wget >/dev/null 2>&1 || { sh $BASEDIR/tool.sh wget >&2; }

sh $BASEDIR/software/install.sh
sh $BASEDIR/i3/install.sh
sh $BASEDIR/zsh/install.sh
sh $BASEDIR/taskit/install.sh
sh $BASEDIR/tmux/install.sh
sh $BASEDIR/docker/install.sh
sh $BASEDIR/vim/install.sh
sh $BASEDIR/agent/install.sh
sh $BASEDIR/opencode/install.sh
sh $BASEDIR/codex/install.sh
sh $BASEDIR/dsh/install.sh
sh $BASEDIR/grub/install.sh
sh $BASEDIR/system/linux/install.sh
sh $BASEDIR/hypr/install.sh
