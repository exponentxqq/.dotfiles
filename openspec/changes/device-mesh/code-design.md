# device-mesh — 代码级蓝图（code-design.md，阶段 1.72 修订版）

> 角色：代码设计线（阶段 1.7）产物，主会话按阶段 1.72 质疑结论与用户翻案裁决修订｜日期：2026-12-25
> 路由：设计线 `deepseek/deepseek-flash`（映射 design 键 `deepseek-official/deepseek-flash`，OpenCode 宿主换算）；质疑线见文末附录。
> 行号基准：根仓 `/home/xuqinqin/develop/dotfiles` 以 2026-12-25 当前工作区内容为准（7 个在途改动——`dsh/` 下 5 个、`.gitignore`、`nvim/lua/config/options.lua`——均不在触达面内）。**docker 仓本修订版不再触达**，其文件仅作证据引用（以当前工作区为准）。
> 上游权威输入：`explore.md`、`decisions.md`（含「阶段 1.72 修订」D2-R/D5-R/D8-R/D11/D12/D13）。

## 修订说明（相对 1.7 初稿）

- **删**：T10–T14（docker 仓 RustDesk 服务）、原 R4（自托管服务）、原组4 与「先提交 docker 在途工作」前置门禁——用户裁决 D2-R（零服务端直连）。
- **改**：`ssh/install.sh` 失败路径（A3）；入网命令带 `--hostname`（A4）；`net.zsh` 去 `tsup`（A4/A5）；mihomo 要求删 `*.ts.net`（A7，D8-R）；任务分组按依赖重排（A10）；验证句按前提修正（A11）。
- **增**：WSL 常驻保障（A2，D12）；被控端直连配置（D13）；关闭长期节点密钥过期（A12）；Wayland 被控限制（A13）；dsh known_hosts 实时可见（A14）。
- 验证句已在隔离 HOME 下预跑通过（`/tmp/opencode/device-mesh-scratch/`，21 条断言），草案与验证句自洽。

## ① 触达面清单

### 触达文件（T1–T9，一文件一条，全部在根仓 dotfiles）

| T 编号 | 所属仓 | 文件路径 | 性质 | 改动意图 | 关键改动点 |
|---|---|---|---|---|---|
| T1 | dotfiles | `ssh/install.sh` | 新建 | POSIX sh 幂等安装 ssh 别名模块 | 新建 `~/.ssh`（700）与 `~/.ssh/config.d`（700）；软链 `~/.ssh/config.d/tailnet.conf` → 仓内 `ssh/tailnet.conf`；向 `~/.ssh/config` 首行前注入一次 `Include ~/.ssh/config.d/*.conf`；**任一步失败即非 0 退出**；目录型 `~/.ssh/config` 报错退出；Include 去重大小写不敏感 |
| T2 | dotfiles | `ssh/tailnet.conf` | 新建 | 全设备通用 tailnet ssh 别名文件 | 6 个完整 Host 块（home-win、home-wsl、company-arch、company-win、macbook-arch、macbook-macos）；`HostName 100.x.x.x` 占位；用户名占位 `CHANGE_ME_*` 两处；公共参数逐块重复（不用 `Host *`）；执行期回填 |
| T3 | dotfiles | `ssh/README.md` | 新建 | 全平台接入与运维手册 | 设备矩阵、安装、密钥约定、入网（`--hostname`）与回填、各平台步骤（含 WSL 常驻保障）、RustDesk 直连配置、mihomo 共存说明、可选项（出站代理/子网路由）、验证与降级路 |
| T4 | dotfiles | `zsh/custom/net.zsh` | 新建 | Tailscale 只读快捷命令 | `ts` / `tsp` / `tsi` 三个别名；`(( $+commands[tailscale] ))` 存在性保护；**不含写操作别名**；依赖 oh-my-zsh 自动 source `$ZSH_CUSTOM/*.zsh`，不改 `.zshrc` |
| T5 | dotfiles | `system/linux/tailscale.sh` | 新建 | Arch 系安装并启用 tailscaled | 仅 Arch（`command -v pacman`）走 `tool.sh tailscale`；`sudo systemctl enable --now tailscaled`（失败非 0）；**不执行 `tailscale up`**，提示带 `--hostname=<别名>` 的入网命令 |
| T6 | dotfiles | `system/linux/install.sh` | 修改 | 将 tailscale 启用接入 Linux 系统安装 | 在 mihomo 自愈段 `}` 之后、`Done` 输出之前追加 `sh "$BASEDIR/tailscale.sh"` |
| T7 | dotfiles | `install.sh` | 修改 | 根安装入口接入 ssh 模块 | 在 `sh $BASEDIR/zsh/install.sh` 之后、`taskit/install.sh` 之前追加 `sh $BASEDIR/ssh/install.sh`（沿用根脚本无 `set -e` 风格） |
| T8 | dotfiles | `CLAUDE.md` | 修改 | 模块清单补充 | Repository Structure 增加 `ssh/`、`system/linux/tailscale.sh`、`zsh/custom/net.zsh` 条目；**不改既有条目**（既有重复的 `software/` 行不在本次范围） |
| T9 | dotfiles | `README.md` | 修改 | 根 README 增补本次模块条目 | 当前仅 `# configs`；**只增补本次新增的三个条目及一句话职责，不展开其它模块**（避免写出未经核对的模块描述） |

### 不触达清单

- `~/.ssh/config` 既有 6 个设备私有 Host 块（不编辑、不入库；仅由 T1 在首行前注入 Include）。
- `zsh/.zshrc`（`.zshrc:73` 的 `ZSH_CUSTOM` 已指向仓内，自动 source）；`zsh/install.sh`（只借鉴 `ensure_link` 写法）；`zsh/custom/aliases.zsh`（只参考存在性保护写法）。
- `system/linux/pacman/hooks/mihomo.hook`、各设备 mihomo 配置（**本次不要求改 mihomo**，D8-R）、mioctl。
- `dsh/`、`hypr/`、`i3/`、`software/`、`nvim/`、`opencode/`、`agent/`、`codex/`、`taskit/`、`tmux/`、`vim/`、`grub/`、`git/`、`tools/`、`openspec/` 既有 specs。
- **docker 仓全部文件**（零服务端方案下不新增服务；`bin/cloudflared`、cloudflared 命名隧道、dsh-pocket 保留为降级路）。
- `.gitignore`（不产生需忽略的生成物；回填写入 `ssh/tailnet.conf` 本身）。

## ② 证据锚

| T 编号 | 文件 | 证据锚（file:line，均经主会话打开核对） | 核实到的代码事实 |
|---|---|---|---|
| T1 | `ssh/install.sh` | 新建；参照 `zsh/install.sh:1-6`、`:44-51`、`:59-60` | `BASEDIR` 取脚本目录；`ensure_link()` 用 `readlink -f "$1" = "$2"` 判幂等否则 `rm -rf` 后 `ln -s`（其 `rm -rf` 对目录无保护，T1 改为 `rm -f` + 目录拒替） |
| T2 | `ssh/tailnet.conf` | 新建；`~/.ssh/config:1-37` | 既有 37 行、6 个设备私有 Host 块（含大写 `HOST company-local` 写法），权限 644，无同名 Host、无 `Host *`、无 `Match`——新别名不会与既有块穿透 |
| T3 | `ssh/README.md` | 新建；docker `compose/tools.yml:154`、`:176-177`（当前工作区） | `:154` identity 挂载 `${HOST_PROJECT_PATH}`（= `/home/xuqinqin/develop`）→ dsh 容器内可解析指向 dotfiles 仓内的软链；`:177` `~/.ssh` 是**目录**只读挂载（`:176` 注释「需重建才生效」仅适用于 `:174` 的 `.gitconfig` 单文件挂载——目录挂载实时可见，A14） |
| T4 | `zsh/custom/net.zsh` | 新建；`zsh/custom/aliases.zsh:7`、`zsh/.zshrc:73`、`zsh/install.sh:22` | `aliases.zsh:7` `(( $+commands[fastfetch] )) && alias s='fastfetch'`；`.zshrc:73` `ZSH_CUSTOM=~/develop/dotfiles/zsh/custom`；`zsh/install.sh:22` 注释「oh-my-zsh 会自动 source `$ZSH_CUSTOM/*.zsh`」 |
| T5 | `system/linux/tailscale.sh` | 新建；`tool.sh:9-17`、`hypr/install.sh:44,56`、`system/linux/install.sh:16-20` | `tool.sh:9` Arch 分支、`:14` `pacman -T` 判缺、`:17` `yay -S --noconfirm --needed`；`hypr/install.sh:44,56` 以 `sh $BASEDIR/../tool.sh` 调用；`system/linux/install.sh:18-19` 的 `sudo` + `systemctl` 写法 |
| T6 | `system/linux/install.sh` | `:12-14`、`:16-20`、`:22-24` | 12-14 mihomo hook 软链；16-20 capability 自愈；22-24 Done 输出——20 行 `}` 与 22 行 `echo` 之间有空位 |
| T7 | `install.sh` | `:22-35` | 24 `zsh`、25 `taskit`、32 `dsh`、34 `system/linux`、35 `hypr`——24 行后可插入 |
| T8 | `CLAUDE.md` | `:9-20` | `## Repository Structure` 列表 11-20 行，无 `ssh/` 条目；15 与 19 行为重复的 `software/`（既有瑕疵，不动） |
| T9 | `README.md` | `:1` | 仅一行 `# configs` |
| 外部事实 | — | Tailscale 官方 `tailscale up` 页与 kb/1241；微软 `.wslconfig` 文档；RustDesk 官方 FAQ 与 advanced-settings | `--hostname=<name>` 自定义设备名、flag 不跨次持久（漏带会告警重置）、`up` 属写操作需 root 或 operator；`.wslconfig` 的 `[wsl2] vmIdleTimeout`（默认 60000）与 `[general] instanceIdleTimeout`（默认 15000，-1 禁用自动关停）；RustDesk `direct-server` 默认 N、`direct-access-port` 默认 21118、无外网亦可直连 |

## ③ 接口与数据形状

### 3.1 `ssh/install.sh`（T1，POSIX sh，幂等；已预跑通过）

```sh
#!/bin/sh

BASEDIR=$(
  cd "$(dirname "$0")"
  pwd
)

echo --------------------------------------------------------
echo ---- install ssh config in $BASEDIR...... ----
echo --------------------------------------------------------

# 1) 目录：~/.ssh 700、~/.ssh/config.d 700（不存在则创建）；任一步失败即退出
ensure_ssh_dir() {
  mkdir -p "$HOME/.ssh/config.d" || return 1
  chmod 700 "$HOME/.ssh" || return 1
  chmod 700 "$HOME/.ssh/config.d" || return 1
}

# 2) 软链（仿 zsh/install.sh ensure_link）：已指向目标则跳过；目录拒绝替换；ln 失败返回非 0
ensure_link() {
  if [ "$(readlink -f "$1" 2>/dev/null)" = "$2" ]; then
    echo "软链已存在: $1 -> $2"
    return 0
  fi
  if [ -d "$1" ] && [ ! -L "$1" ]; then
    echo "错误: $1 是目录，拒绝替换" >&2
    return 1
  fi
  rm -f "$1"
  ln -s "$2" "$1" || return 1
  echo "软链: $1 -> $2"
}

# 3) Include 注入：
#    ~/.ssh/config 是目录 -> 报错退出；不存在 -> 创建（600）；
#    已含有效 Include（大小写不敏感，注释行不算）-> 跳过；否则首行前注入（临时文件原子替换，600）
ensure_include() {
  cfg="$HOME/.ssh/config"
  inc='Include ~/.ssh/config.d/*.conf'
  pat='^[[:space:]]*Include[[:space:]]+~/.ssh/config\.d/\*\.conf([[:space:]]|$)'
  if [ -d "$cfg" ]; then
    echo "错误: $cfg 是目录，无法写入 Include" >&2
    return 1
  fi
  if [ ! -e "$cfg" ] && [ ! -L "$cfg" ]; then
    printf '%s\n' "$inc" > "$cfg" || return 1
    chmod 600 "$cfg" || return 1
    echo "创建: $cfg（$inc）"
    return 0
  fi
  if grep -qiE "$pat" "$cfg" 2>/dev/null; then
    echo "跳过: $cfg 已含 Include 行"
    return 0
  fi
  tmp=$(mktemp "${cfg}.tmp.XXXXXX") || return 1
  { printf '%s\n' "$inc"; cat "$cfg"; } > "$tmp" || { rm -f "$tmp"; return 1; }
  chmod 600 "$tmp" || { rm -f "$tmp"; return 1; }
  mv "$tmp" "$cfg" || { rm -f "$tmp"; return 1; }
  echo "更新: $cfg 首行前注入 Include"
}

ensure_ssh_dir || exit 1
ensure_link "$HOME/.ssh/config.d/tailnet.conf" "$BASEDIR/tailnet.conf" || exit 1
ensure_include || exit 1

echo --------------------------------------------------------
echo ---- Done. ssh tailnet alias installed. ----
echo --------------------------------------------------------
```

要点：主流程三步全链 `|| exit 1`，失败不打印 `Done`；`[ -d "$cfg" ]` 先于创建分支，目录型 config 不会被 `chmod 600`；去重用 `grep -qiE`（ssh 关键字大小写不敏感，既有 config 已有大写 `HOST` 写法）；Include 通配目标不存在或目录为空时 ssh 静默忽略（无副作用）。

### 3.2 `ssh/tailnet.conf`（T2，完整 6 Host 块；`ssh -G` 已验证 6 块全过）

```sshconfig
# device-mesh tailnet 主机别名（由 dotfiles ssh/install.sh 软链为 ~/.ssh/config.d/tailnet.conf）
# 说明：
#   - 所有节点 --accept-dns=false，ssh 以 100.x 地址为锚，不依赖 MagicDNS
#   - 节点名（入网时 --hostname=）与本文件的别名一致，tailscale status / tailscale ping 可按名直呼
#   - HostName 的 100.x.x.x 是占位：各设备入网后执行 `tailscale ip -4`，回填到对应块并提交
#   - 公共参数逐块重复，不使用 Host *，避免影响 ~/.ssh/config 既有设备私有 Host 块
#   - User 占位 CHANGE_ME_* 须执行期按本机实际用户名回填
#   - company-win 须先在 Win11 启用 OpenSSH Server（可选项）；占位未回填前该别名不可用属预期

Host home-win
  # 回填：家里 Windows 的 tailscale ip -4
  HostName 100.x.x.x
  User xuqinqin
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new

Host home-wsl
  # 回填：家里 WSL 的 tailscale ip -4（WSL 独立节点）
  HostName 100.x.x.x
  User xuqinqin
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new

Host company-arch
  # 回填：公司 Arch 主力机的 tailscale ip -4
  HostName 100.x.x.x
  User xuqinqin
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new

Host company-win
  # 回填：公司 Win11 笔记本的 tailscale ip -4；用户名需回填
  HostName 100.x.x.x
  User CHANGE_ME_company_win
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new

Host macbook-arch
  # 回填：MacBook Pro 2016 Arch 侧的 tailscale ip -4
  HostName 100.x.x.x
  User xuqinqin
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new

Host macbook-macos
  # 回填：MacBook Pro 2016 macOS 侧的 tailscale ip -4；用户名需回填
  HostName 100.x.x.x
  User CHANGE_ME_macbook_macos
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new
```

- `company-win` 保持为**有效 Host 块**（不注释）：占位本身已阻止误连，整块注释易在回填后漏取消；`ssh -G company-win` 仍可静态核对。
- `StrictHostKeyChecking accept-new`：避免 dsh 容器只读挂载 `~/.ssh` 时首次连接卡在交互确认；宿主首次连接写入 known_hosts 后**容器内即时可见**（目录挂载，无需重建容器）。
- 未回填的占位 `100.x.x.x` 不是合法 IP，`ssh` 会直接报解析错误而不会连到别处（mihomo fake-ip 只作用于域名，不作用于这种字面量）。

### 3.3 `zsh/custom/net.zsh`（T4）

```zsh
# Tailscale 快捷命令；未安装 tailscale 的机器不定义别名（参考 aliases.zsh 的 $+commands 写法）
# 节点名须与 ssh/tailnet.conf 的别名一致（入网时 --hostname=<别名>），tsp 才能按名直呼
# 只放只读命令：tailscale up/set 属写操作需 root，入网命令见 ssh/README.md
if (( $+commands[tailscale] )); then
  alias ts='tailscale status'
  alias tsp='tailscale ping'
  alias tsi='tailscale ip -4'
fi
```

`ts`：节点与在线状态；`tsp <别名>`：到目标节点的直连/中继（按节点名在 peer 列表匹配）；`tsi`：本机 100.x（回填时直接用）。**无 `tsup`**：`tailscale up` 属写操作需 root，且重复执行不带既有 flag 会告警并重置（如 `--hostname`）。

### 3.4 `system/linux/tailscale.sh`（T5 新建 + T6 调用）

```sh
#!/bin/sh

BASEDIR=$(
  cd "$(dirname "$0")"
  pwd
)

echo --------------------------------------------------------
echo ---- install and enable tailscale in $BASEDIR...... ----
echo --------------------------------------------------------

# 仅 Arch 系（公司 Arch 主力机、MacBook-Arch）：走 dotfiles 的 tool.sh（pacman -T / yay）
if ! command -v pacman >/dev/null 2>&1; then
  echo "skip: 非 Arch 系统，请按 ssh/README.md 手工安装 tailscale" >&2
  exit 0
fi

sh "$BASEDIR/../../tool.sh" tailscale || {
  echo "错误: tailscale 安装失败" >&2
  exit 1
}

# 幂等：已 enabled/active 时 systemctl enable --now 不产生变更
sudo systemctl enable --now tailscaled || {
  echo "错误: tailscaled 启用失败" >&2
  exit 1
}

echo "tailscaled: $(systemctl is-enabled tailscaled 2>/dev/null || true) / $(systemctl is-active tailscaled 2>/dev/null || true)"
echo "提示: 登录与入网为写操作，请在 ssh/README.md 指引下手工执行，例如："
echo "      sudo tailscale up --accept-dns=false --hostname=<本机别名>"
```

`system/linux/install.sh` 修改位置（20 行 `}` 之后、22 行 `echo ----` 之前插入）：

```sh

# Tailscale（Arch 系）：安装并启用 tailscaled（幂等；登录/入网手工执行）
sh "$BASEDIR/tailscale.sh"
```

非 Arch 直接 `skip` 并退出 0；两台 Arch（公司机、MacBook-Arch）都走 `tool.sh` 的 Arch 分支；脚本只负责「装好 + 开机自启」，不执行 `tailscale up`。

### 3.5 根 `install.sh` 接入（T7）

在 `install.sh:24`（`sh $BASEDIR/zsh/install.sh`）之后插入一行：

```sh
sh $BASEDIR/ssh/install.sh
```

位置仅表示「先于 dsh 模块」的阅读顺序；`~/.ssh` 是目录挂载，不存在「须先于 dsh 容器启动」的运行时依赖。

### 3.6 `ssh/README.md` 章节骨架与必含内容（T3）

```markdown
# ssh — tailnet 主机别名与设备接入手册
## 一、它解决什么        （设备矩阵表：6 节点 + iPhone；别名 ↔ 节点名）
## 二、安装              （Arch 跑根 install.sh 或 sh ssh/install.sh；WSL 内同样可跑 sh ssh/install.sh）
## 三、密钥约定          （按设备一把 id_ed25519；安装脚本不生成、不代传私钥）
## 四、节点入网与回填    （sudo tailscale up --accept-dns=false --hostname=<别名>；GUI 客户端改设备名并关闭 Use Tailscale DNS；tailscale ip -4 回填）
## 五、各平台接入
## 六、RustDesk 桌面互控（直连，无服务器）
## 七、与 mihomo 共存
## 八、可选项            （出站代理 127.0.0.1:7897；子网路由补开命令）
## 九、验证与故障排查    （含降级路 home-win-frp / home-win-cf）
```

各章必含要点（括号内为验证句使用的字面量锚点，撰写时须原样出现）：

1. **安装**：`~/.ssh` 700、`~/.ssh/config` 600、软链指向仓内、`Include ~/.ssh/config.d/*.conf` 首行注入；既有 6 个 Host 块不动。
2. **密钥约定**：`ssh-keygen -t ed25519`、分发公钥步骤（`id_ed25519`）。
3. **入网与回填**：逐设备 `sudo tailscale up --accept-dns=false --hostname=<别名>`（字面量 `tailscale up --accept-dns=false`、`--hostname=`）；Windows/macOS/iOS GUI：设备名改为别名、关闭「`Use Tailscale DNS`」；`tailscale ip -4` 取址回填 `ssh/tailnet.conf` 并提交，其它 Arch 机器 `git pull`；WSL 侧靠 `--hostname` 避免与 Windows hostname 撞名。
4. **各平台步骤**：
   - 公司 Arch（`company-arch`）：`sh system/linux/tailscale.sh`（含 `systemctl enable --now tailscaled`）→ 入网；管理台**关闭密钥过期**（`密钥过期`）。
   - 家里 Windows（`home-win`）：官方客户端；既有 OpenSSH Server 已在；RustDesk 被控配置见第六章。
   - 家里 WSL（`home-wsl`）：**常驻保障**——`%UserProfile%\.wslconfig` 写 `[wsl2] vmIdleTimeout=-1` 与 `[general] instanceIdleTimeout=-1`（字面量 `vmIdleTimeout`、`instanceIdleTimeout`），`wsl --shutdown` 后生效；Windows 任务计划程序在开机/登录时执行一次 `wsl.exe -d <distro> --exec true` 拉起；`/etc/wsl.conf` 的 `[boot] systemd=true`；安装 tailscale、`sudo systemctl enable --now tailscaled`、入网 `--hostname=home-wsl`；WSL 内 sshd 启用；`sh ssh/install.sh`；管理台关闭密钥过期。验收：关闭全部 WSL 终端 5 分钟后、以及 Windows 重启后，`tailscale ping home-wsl` 仍通。
   - 公司 Win11（`company-win`）：官方客户端 + RustDesk；`OpenSSH Server` 为可选项，启用后回填别名。
   - MacBook（`macbook-arch` / `macbook-macos`）：Arch 侧复用 dotfiles 安装器（`hypr/install.sh` 的 DMI 机制自动区分机型）；macOS 侧手工安装、开「远程登录」、RustDesk 授权屏幕录制/辅助功能。两节点同一时刻至多一个在线。
   - iPhone：Tailscale app + RustDesk + SSH 客户端；与「狗狗加速」VPN 互斥按需切换；首次直连若失败，在「隐私与安全性 → 本地网络」里允许 RustDesk。
5. **RustDesk 直连（第六章）**：被控端「设置 → 安全 → 启用直接 IP 访问」（端口 `21118`）+ 设置固定密码 + IP 白名单 `100.64.0.0/10`；控制端在 ID 栏输入目标 100.x（不能填主机名）；不依赖任何服务器；**限制**：Hyprland/`Wayland` 被控为实验性支持，经 portal 采集需有人在受控端确认，无人值守场景不可行——验收方向定为「公司控家里」「iPhone 控家里」。
6. **mihomo 共存（第七章）**：全设备不解析 ts.net、别名以 100.x 为锚，**无需改 mihomo**；Linux 上 Tailscale 策略路由先于 mihomo TUN，tailnet 流量不进 TUN；既有 `100.64.0.0/10 → DIRECT` 规则保持；其它平台若 `tailscale ping` 不通，再查路由与防火墙（排查提示，非要求）。
7. **可选项（第八章）**：出站代理——仅当 `tailscale netcheck` 显示控制面/DERP 不通时，`sudo systemctl edit tailscaled` 加 `HTTP_PROXY`/`HTTPS_PROXY=http://127.0.0.1:7897`（字面量 `7897`）并重启，附撤销方法，注明随版本实测；`子网路由`补开命令与管理台审批步骤（默认不开）。
8. **验证与排查（第九章）**：`ssh -G`、`tailscale status`、`tailscale ping`、dsh 容器内别名可用、降级路 `home-win-frp` / `home-win-cf` 保留；本变更不启用 Tailscale SSH。

### 3.7 capability 与 Requirement 划分（与 `specs/device-mesh/spec.md` 一致，落档后以 spec 为权威）

capability 名：**`device-mesh`**（单能力，纯 dotfiles 交付）。为守住 `--strict` 的正文篇幅上限，ssh 相关拆为「别名文件」与「安装器」两条，共 6 条：

| # | Requirement 标题 | 要点（正文见 spec delta） |
|---|---|---|
| R1 | `### Requirement: Tailnet 组网与节点命名` | 6 节点同一 tailnet、全部 `--accept-dns=false` 入网；以别名作设备名（`--hostname=<别名>` / GUI 改名并关 Use Tailscale DNS）；不开子网路由；三个无人值守节点关闭密钥过期；不要求改 mihomo |
| R2 | `### Requirement: tailnet 别名文件与回填` | `ssh/tailnet.conf` 六个别名及公共参数（逐块重复，不用 `Host *`/`Match`）；HostName 以 100.x 为锚；占位符入库、回填后无残留且地址唯一 |
| R3 | `### Requirement: ssh 安装器幂等且与既有配置共存` | `ssh/install.sh` 三步幂等（700 目录、软链、首行 Include 且仅一条、大小写不敏感去重）；不改既有 Host 块；失败非 0 且不报告完成；目录型 config 报错且不改权限；根 `install.sh` 调用 |
| R4 | `### Requirement: Tailscale 启用与只读快捷命令` | `system/linux/tailscale.sh` 仅 Arch 经 `tool.sh` 安装并 `enable --now tailscaled`，不自动 `tailscale up`，由 `system/linux/install.sh` 调用；`net.zsh` 仅在 tailscale 存在时定义 `ts`/`tsp`/`tsi`，无写操作别名，不改 `.zshrc` |
| R5 | `### Requirement: RustDesk 桌面互控零服务端直连` | 不部署 hbbs/hbbr、不依赖公共服务器；被控端启用直接 IP 访问（21118）+ 固定密码 + 白名单 `100.64.0.0/10`；控制端以 100.x 直连；手册写明 Wayland 被控限制并限定验收方向 |
| R6 | `### Requirement: 接入手册与 WSL 常驻保障` | 手册覆盖九章内容；WSL 常驻为必做项（`.wslconfig` 两项 -1 + 开机拉起）并纳入验收（关终端 5 分钟后、Windows 重启后仍在线）；`CLAUDE.md` 与 `README.md` 同步模块条目 |

## ④ 决策记录

| # | 决策 | 被否方案与理由（反例） |
|---|---|---|
| C1 | **栈识别与 writer skill 豁免**：触达面为 POSIX sh、ssh config、zsh、markdown，未命中 Spring、Nuxt，也非纯文档/技能类；**用户 2026-12-25 裁定豁免本次 writer skill 加载（仅本次有效），不加载任何 writer skill** | 被否：机械加载 `spring-writer`/`nuxt-writer`——无对应栈，规则不适用。反例：用 Java 注解检查项审 `ssh/install.sh`，却漏掉 `ln -s` 失败仍 `exit 0` 这类真实缺陷 |
| C2 | **桌面方案 = RustDesk 零服务端直连 tailnet IP**（阶段 1.72 翻案，用户裁决 D2-R）：不部署 hbbs/hbbr，docker 仓不触达 | 被否：a 自托管·家里 WSL（桌面互控可用性绑在「home-win 开机 + WSL 常驻」上，信令是单点；WSL 默认空闲即关停）；c 自托管·公司机（假期/重启期间全部不可用，含家里设备之间）。反例：信令容器所在 WSL 实例关停后，两端都在线且 tailnet 通，桌面连接仍全失败。保留退路：日后需 ID 通讯录再加自建服务器（加一个 compose 服务 + 客户端改填服务器地址） |
| C3 | **capability = `device-mesh`（单能力，纯 dotfiles）**；更正 1.7 初稿的事实错误——docker 仓有自己的 openspec（`openspec/config.yaml`、已归档 `add-devportal`），本次不触达该仓故无跨仓规格问题 | 被否：`tailscale-mesh`（绑定单一产品，漏掉桌面互控）；`remote-access`（过宽）。反例：命名为 `tailscale-mesh` 后，「RustDesk 直连配置」这条 Requirement 名不副实 |
| C4 | **别名占位与回填形态**：6 个完整 Host 块入库；`100.x.x.x` 占位；未知用户名 `CHANGE_ME_*`；公共参数逐块重复；`company-win` 保持有效块 | 被否：MagicDNS 名（D7 已定 IP 为锚）；`Host *`（Include 在首行，会先于既有私有块生效改变其行为）；按机器生成不同文件（破坏「软链到仓内单一文件」）。反例：`Host *` 写在顶部会让既有 `home-win-cf` 的连接也被套上 `StrictHostKeyChecking accept-new` |
| C5 | **节点名落地**：入网统一 `sudo tailscale up --accept-dns=false --hostname=<别名>`；GUI 客户端改设备名并关闭 Use Tailscale DNS | 被否：沿用 OS hostname（`tailscale status` 显示 `xuqinqin-company` 等机器名，与别名对不上，`tailscale ping <别名>` 失效并落到 mihomo fake-ip；WSL 的 hostname 默认等于 Windows hostname，home-win 与 home-wsl 撞名）。反例：验证句「`tailscale status` 含 `company-arch`」在未带 `--hostname` 时必然失败 |
| C6 | **mihomo 共存 = 不改 mihomo**（阶段 1.72 修订 D8-R）：规则层既有 `100.64.0.0/10 → DIRECT` 保持；不追加 `*.ts.net`、不加 `route-exclude-address`；其它平台给排查提示；出站代理为可选 | 被否：要求每台电脑改 `fake-ip-filter`（全设备不解析 ts.net，属无效操作且要动订阅配置）；默认注入出站代理（tailscaled 可用性被绑到 mihomo 进程）。依据：Linux 上 Tailscale 策略路由（5210–5270）先于 mihomo TUN（9000+）——源码与本机路由推断，**未实机验证**，执行期以 `tailscale ping` 实测为准 |
| C7 | **执行环境 = 直用主工作区**（单仓 dotfiles）：`~/.ssh/config.d/tailnet.conf`、`~/.zshrc` 等软链指向仓内绝对路径，worktree 收尾删树会断链；dotfiles 在途脏文件（`dsh/` 下 5 个、`.gitignore`、`nvim/lua/config/options.lua`）均不在触达面内，无需前置门禁 | 被否：隔离 worktree（断链）；docker 仓参与（随 C2 取消，其 16 项在途改动不再是前置条件）。反例：在 worktree 里跑 `ssh/install.sh` 后删树，`Include` 通配目标消失、别名静默失效 |
| C8 | **Include 注入与软链实现**（阶段 1.72 修订 A3）：三步全链 `|| exit 1`；`[ -d ]` 先判；`grep -qiE` 去重；临时文件 + `mv` 原子替换；`rm -f` + 目录拒替 | 被否：`sed -i '1i'`（重复执行重复插入，GNU/BSD 参数不一）；照抄 `zsh/install.sh` 的 `rm -rf`（目录被误删）；大小写敏感去重（既有 config 已有大写 `HOST` 写法，`INCLUDE` 行会被二次注入）。反例：初稿在只读 HOME 下 `mkdir`/`ln` 均报错仍 `exit 0` 并打印 Done；`~/.ssh/config` 为目录时被 `chmod 600` 致不可访问 |
| C9 | **WSL 常驻保障**（阶段 1.72 新增 D12）：`.wslconfig` 两项设 -1 + Windows 计划任务开机/登录拉起；列为手册必做项并进验收 | 被否：仅作「手册提醒」不验收（home-wsl 是 ssh 目标，WSL 空闲即关停会让别名间歇失效且无任何本地提示）；systemd user 的 `keepwsl.service`（WSL 未启动时不会运行，解不了开机自启）。反例：只设 `vmIdleTimeout=-1` 时 VM 常驻但实例仍会在最后一个终端关闭后终止 |
| C10 | **`net.zsh` 只保留只读别名**（阶段 1.72 修订 A4/A5）：`ts`/`tsp`/`tsi`；无 `tsup` | 被否：`tsup='tailscale up --accept-dns=false'`（写操作需 root，普通用户报 `Access denied`；重复 `up` 不带既有 flag 会告警并重置 `--hostname`）；`sudo tailscale set --operator=$USER` 后免 sudo（operator 可 logout/advertise-routes，安全权衡应由用户决定，不作默认） |
| C11 | **验证句设计原则**：具体命令或断言、第三方可复跑；且**在所述前提下必须可执行并必然成立**（设备未在线、变量未加载、名字未落地时不能当断言）；脚本类验证句须含负例 | 被否：「已实现」「工作正常」；要求 6 台电脑同时在线（MacBook 双系统至多一个节点在线）；`${HOST_UID}:${HOST_GID}` 未 `source .env` 展开为 `:`。反例：初稿 6.4 的「6 台在线且两两 ping 通」在 MacBook 任一时刻必然不成立 |
| C12 | **降级路与边界保留**：cloudflared、dsh-pocket、`home-win-frp`/`home-win-cf` 不动；不启用 Tailscale SSH、不启用 exit node | 被否：用 tailnet 替换既有通道（破坏已验证的降级路径）；启用 Tailscale SSH（iPhone 客户端不支持，不能作唯一通道） |

## ⑤ 逐任务组实现要点

> 分组满足：有先后依赖的任务不同组；组内写范围不相交；每组任务数 ≤ `parallelism`（映射文件现值 8）。组1–3 共 9 条、两两写范围不相交，auto 模式可同窗并发。**组4 起为宿主操作（装软件、浏览器认证、管理台设置），由用户执行，子代理只跑验证句核对。** 全部任务行引用 ① 的 T 编号。

### 组1：dotfiles ssh 模块（3 条；T2、T1、T7）

- **1.1（T2）** 新建 `ssh/tailnet.conf`（3.2 草案原样）。
  验证：`test "$(grep -c '^Host ' ssh/tailnet.conf)" = 6`，且 6 个别名逐一 `ssh -G -F ssh/tailnet.conf <名> | grep -q '^hostname 100\.x\.x\.x$'`，且 `ssh -G -F ssh/tailnet.conf home-wsl` 输出含 `serveraliveinterval 60`、`stricthostkeychecking accept-new`、`identityfile ~/.ssh/id_ed25519`、`user xuqinqin`，且 `grep -q '^Host \*' ssh/tailnet.conf` 退出 1，且 `test "$(grep -c '^  User CHANGE_ME_' ssh/tailnet.conf)" = 2`。
- **1.2（T1）** 新建 `ssh/install.sh`（3.1 草案原样）。
  验证：`sh -n ssh/install.sh` 退出 0；隔离 HOME 正例（软链目标、`~/.ssh` 700、Include 计数 1、首行、既有 `Host keep` 保留）与二次执行幂等（计数仍 1）；三类负例均 `exit≠0`——只读 HOME（且不打印 Done）、`~/.ssh/config` 为目录（且其权限不变）、大写 `INCLUDE` 不二次注入；空 HOME 分支创建的 `~/.ssh/config` 权限 600。
- **1.3（T7）** 根 `install.sh` 在 24 行后插入一行。
  验证：`sh -n install.sh` 退出 0；`grep -cFx 'sh $BASEDIR/ssh/install.sh' install.sh` = 1；`awk` 行号断言：位于 `sh $BASEDIR/zsh/install.sh` 之后、`sh $BASEDIR/dsh/install.sh` 之前。

### 组2：只读别名与 tailscaled 启用（3 条；T4、T5、T6）

- **2.1（T4）** 新建 `zsh/custom/net.zsh`（3.3 草案原样）。
  验证：`zsh -n zsh/custom/net.zsh` 退出 0；在仓内位置下（`.zshrc:73` 自动 source）用假 `tailscale`（临时目录放一个空脚本并前置到 PATH）跑 `zsh -ic 'alias ts tsp tsi'`，输出恰含 `ts='tailscale status'`、`tsp='tailscale ping'`、`tsi='tailscale ip -4'` 三行；`zsh -ic 'alias tsup'` 退出≠0；`grep -q 'commands\[tailscale\]' zsh/custom/net.zsh`。
- **2.2（T5）** 新建 `system/linux/tailscale.sh`（3.4 草案原样）。
  验证：`sh -n system/linux/tailscale.sh` 退出 0；`grep -q 'command -v pacman'`、`grep -q 'systemctl enable --now tailscaled'`、`grep -q -- '--hostname='`；`tailscale up` 仅出现在注释或 `echo` 提示行（`grep 'tailscale up' … | grep -vcE '^\s*(#|echo)'` = 0）。宿主执行后的 `pacman -Q tailscale` / `systemctl is-enabled` 断言放组4。
- **2.3（T6）** `system/linux/install.sh` 在自愈段后追加一行调用。
  验证：`sh -n system/linux/install.sh` 退出 0；`grep -cF 'sh "$BASEDIR/tailscale.sh"' system/linux/install.sh` = 1；出现在 `Done` 行之前（`awk` 行号断言）。

### 组3：dotfiles 文档（3 条；T3、T8、T9）

- **3.1（T3）** 新建 `ssh/README.md`，按 3.6 骨架与必含要点撰写。
  验证：`test -f ssh/README.md`；关键词逐一 `grep -qF`——`Include ~/.ssh/config.d/*.conf`、`tailscale up --accept-dns=false`、`--hostname=`、`tailscale ip -4`、`systemctl enable --now tailscaled`、`id_ed25519`、`21118`、`100.64.0.0/10`、`instanceIdleTimeout`、`vmIdleTimeout`、`Use Tailscale DNS`、`OpenSSH Server`、`home-win-frp`、`密钥过期`、`Wayland`、`7897`、`子网路由`。
- **3.2（T8）** `CLAUDE.md` 的 Repository Structure 增三条。
  验证：`grep -q 'ssh/' CLAUDE.md`、`grep -q 'net.zsh' CLAUDE.md`、`grep -q 'tailscale.sh' CLAUDE.md`；`git diff --check -- CLAUDE.md` 无输出。
- **3.3（T9）** `README.md` 增补本次三个模块条目（不展开其它模块）。
  验证：`grep -q 'ssh/' README.md`、`grep -q 'net.zsh' README.md`、`grep -q 'tailscale.sh' README.md`；`test "$(wc -l < README.md)" -gt 1`；`git diff --check -- README.md` 无输出。

### 组4：公司 Arch 入网与首验（1 条，宿主操作；依据 T1/T2/T5/T7/T3）

- **4.1** 在公司机主工作区执行 `sh ssh/install.sh`、`sh system/linux/tailscale.sh`，`sudo tailscale up --accept-dns=false --hostname=company-arch` 完成浏览器认证；管理台关闭该节点密钥过期。
  验证：`systemctl is-enabled tailscaled` 输出 `enabled`、`systemctl is-active tailscaled` 输出 `active`；`tailscale status | grep -qw company-arch`；`tailscale ip -4 | grep -Eq '^100\.'`；`test "$(grep -cFx 'Include ~/.ssh/config.d/*.conf' ~/.ssh/config)" = 1`；`readlink -f ~/.ssh/config.d/tailnet.conf` = `/home/xuqinqin/develop/dotfiles/ssh/tailnet.conf`；既有 6 块仍在（`grep -cE '^[Hh][Oo][Ss][Tt] ' ~/.ssh/config` = 6）。

### 组5：家里 Windows 入网与被控配置（1 条，宿主操作；依据 T3）

- **5.1** home-win 安装官方客户端并入网（设备名 `home-win`、关闭 Use Tailscale DNS）；RustDesk：启用直接 IP 访问、设固定密码、IP 白名单 `100.64.0.0/10`。
  验证（在公司机执行）：`tailscale status | grep -qw home-win`。

### 组6：家里 WSL 常驻保障、入网与 sshd（1 条，宿主操作；依据 T3）

- **6.1** 写 `.wslconfig` 两项并 `wsl --shutdown`；建开机/登录计划任务拉起；WSL 内启用 systemd、安装 tailscale、`systemctl enable --now tailscaled`、`--hostname=home-wsl` 入网、启用 sshd、`sh ssh/install.sh`；管理台关闭该节点密钥过期。
  验证（在公司机执行）：`tailscale status | grep -qw home-wsl`；`tailscale ping -c 3 home-wsl` 退出 0。常驻验收（关终端 5 分钟后、Windows 重启后）在组9。

### 组7：其余设备入网（1 条，宿主操作；依据 T3）

- **7.1** company-win、macbook-arch、macbook-macos、iPhone 依次安装客户端入网（GUI 改设备名、关闭 Use Tailscale DNS）；各被控端完成 RustDesk 直连配置。
  验证（在公司机执行）：`tailscale status | grep -qw company-win`；`macbook-arch` 与 `macbook-macos` **至少一个**在线；`tailscale status | grep -qi iphone`。

### 组8：回填 100.x 与用户名（1 条；范围 `ssh/tailnet.conf`；依据 T2/T3）

- **8.1** 把 6 个节点的 `tailscale ip -4` 写入对应 Host 块；按各设备 `whoami` 回填 `company-win`、`macbook-macos` 的 User 并核对 `home-wsl`；提交 dotfiles，其它 Arch 机器 `git pull`。
  验证：`! grep -Eq 'HostName 100\.x\.x\.x|^  User CHANGE_ME_' ssh/tailnet.conf`；6 个别名 `ssh -G -F ssh/tailnet.conf <名> | grep -Eq '^hostname 100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.'`；6 个 HostName 互不相同（`grep '^  HostName ' ssh/tailnet.conf | sort -u | wc -l` = 6）。

### 组9：验收与 delta 一致性（3 条，范围：无）

- **9.1 dotfiles 静态与脚本验收**（覆盖 T1/T2/T4/T5/T6/T7）：`sh -n ssh/install.sh install.sh system/linux/install.sh system/linux/tailscale.sh` 全 0；`zsh -n zsh/custom/net.zsh` 为 0；1.2 的隔离 HOME 全套断言复跑通过；6 个别名 `ssh -G -F ssh/tailnet.conf <名>` 全 0；`systemctl is-enabled tailscaled` = `enabled`。
- **9.2 文档与 spec delta 一致性**（覆盖 T3/T8/T9）：3.1 的关键词断言全过；`CLAUDE.md`/`README.md` 含三个模块条目；`openspec validate device-mesh --strict` 退出 0；`openspec/changes/device-mesh/specs/device-mesh/spec.md` 含 R1–R6 六个 `### Requirement:` 标题；`git diff --check` 无输出。
- **9.3 端到端与回归**（覆盖 T1/T2/T3；与 tasks.md 9.3 逐字一致）：在公司机执行——在线：`company-arch`、`home-win`、`home-wsl` 均在 `tailscale status` 中，且 `macbook-arch` 与 `macbook-macos` **至少一个**在线；连通：`tailscale ping -c 3 home-win` 与 `tailscale ping -c 3 home-wsl` 退出 0（不对自身节点执行 ping）；ssh：`ssh -o BatchMode=yes -o ConnectTimeout=8 home-wsl true` 与 `… home-win true` 退出 0（company-win 未启用 OpenSSH Server、macbook 未启动的一侧记为豁免）；WSL 常驻——关闭全部 WSL 终端 5 分钟后、以及 Windows 重启后，`tailscale ping -c 3 home-wsl` 均退出 0；RustDesk 直连——`timeout 3 bash -c "</dev/tcp/$(ssh -G home-win | awk '/^hostname /{print $2}')/21118"` 退出 0，并由用户执行「公司机控 home-win」「iPhone 控 home-win」各一次、在回执记录结果；回归——`curl -x http://127.0.0.1:7897 -I https://www.google.com` 仍返回 2xx 或 3xx、`ssh -o BatchMode=yes home-win-cf true` 仍退出 0。
  说明：`company-arch` 是执行工作流的那台机器，对其做 `tailscale ping` 与 `ssh` 属自连（本机公钥不在本机 `authorized_keys`），故在线性用 `tailscale status` 断言、ssh 断言不含自身节点；`company-win` 属经常关机的笔记本，在线性在组7 入网时保证，不列入常态验收。

## ⑥ 设计假设与未决项

| # | 假设 | 依据 |
|---|---|---|
| A1 | 公司网络无管控，可安装并常驻 Tailscale | 用户确认 |
| A2 | Tailscale 免费档满足（≤100 设备 / 3 用户） | 设备规模 |
| A3 | 各 Arch 设备共用同一份 dotfiles，`ZSH_CUSTOM` 指向仓内；Windows 原生与 macOS 不跑根 `install.sh`，按手册单模块执行 | `hypr/install.sh` 多机先例、`.zshrc:73` |
| A4 | 用户持有 tailnet 管理权限（审批设备、关闭密钥过期） | 用户语境 |
| A5 | MacBook Pro 2016 按双系统两节点处理，同一时刻至多一个在线 | 用户确认 |
| A6 | 别名用户名：Arch / MacBook-Arch / 家里 Windows 为 `xuqinqin`；公司 Win11 与 macOS 侧执行期回填；`home-wsl` 暂按 `xuqinqin` 并在回填时核对 | 既有 `home-win-frp` 别名 + 用户确认 |
| A7 | `tailscale` 在 Arch extra 仓库（当前 1.106.6），单元名 `tailscaled` | `pacman -Si tailscale` |
| A8 | `ssh/install.sh` 仅在 Linux（Arch / WSL）运行；macOS 侧手工配置 | A3 |
| A9 | 家里 WSL 版本支持 `instanceIdleTimeout`（较新版 WSL）；不支持时仅靠计划任务拉起 | 微软文档；执行期核对 |
| A10 | 各被控端 RustDesk 客户端支持直接 IP 访问（桌面端与 iOS 均有该设置项）；iOS 直连在 tailnet 上可用 | RustDesk 官方文档与社区报告；**未真机验证**，组9 实测 |
| A11 | Linux 上 tailnet 流量不进 mihomo TUN（策略路由优先级），其它平台未验证 | Tailscale 源码推断；组9 以 `tailscale ping` 实测为准 |

| # | 执行期才能确定的事项 | 确认方式 |
|---|---|---|
| X1 | 6 个节点的实际 100.x 地址 | 各设备 `tailscale ip -4` |
| X2 | 公司 Win11 / macOS 的登录用户名；`home-wsl` 的 Linux 用户名 | 各设备 `whoami` |
| X3 | 家里 WSL 发行版名、`/etc/wsl.conf` 的 systemd 状态、`.wslconfig` 是否已支持 `instanceIdleTimeout` | WSL 内 `cat /etc/wsl.conf`；Windows 侧 `wsl --version` |
| X4 | 公司机 tailscaled 控制面/DERP 是否需经 `127.0.0.1:7897` 出站 | `tailscale netcheck`、`tailscale status`；不通时才启用第八章可选项 |
| X5 | 跨网直连率（WSL 双层 NAT）与是否落到 DERP | `tailscale ping` 输出的路径；经常走中继再考虑自建 DERP |
| X6 | RustDesk 直连在 iPhone 端与 Hyprland 被控端的实际表现 | 组9 实测并记录 |

## 待决问题

无（阶段 1.72 上浮的 A1 翻案级与 A8 规格归属已由用户裁决；其余修正级与记录级已并入本修订版）。

## 附：阶段 1.72 方案质疑（结论与处置）

- 产物：/tmp/spec-flow/device-mesh/challenge.md
- 路由：challenge=zhipuai-coding-plan/glm-5.4（ROUTE-ACK 自证；主路由 opencode/gpt-6.2-sol 派发失败——provider 报错 API key 已过期 → 三档回退第①档备用；映射文件 challenge=openai-codex/gpt-6.2-sol、fallback=zai-coding-cn/glm-5.4，OpenCode 宿主换算，均留痕）
- 档位：L2（同 1.7——触达面 14 文件 + 新接口/数据形状，判据见 challenge.md 二）
- 覆盖：触达面 14 项，攻击覆盖 14 项（另覆盖 ③ 3.1–3.10 全部接口/数据形状、④ C1–C10 全部决策）
- 攻击点：15 条（翻案级 1 / 修正级 10 / 记录级 4）
- 关键证据：A3——草案提取到隔离 HOME 实跑，只读 HOME 与目录型 config 两种情形仍 `exit=0` 并打印 Done、大写 `INCLUDE` 二次注入；A4——所有 `tailscale up` 未带 `--hostname`，`tailscale status` 验证句必然失败；A6——`--dry-run` 实证 `--profile manual` 会连带拉起同 profile 的服务；A7——Tailscale 源码 `router_linux.go` 的策略路由 5210–5270 先于 mihomo 9000+；A8——docker `openspec/config.yaml:1` 与已归档 `add-devportal`；A11——MacBook 双系统至多 5 个节点同时在线
- 结论：**部分修正**——翻案 1 条（A1：自托管信令在 tailnet 之上并非必要）；方向性决策（Tailscale 打底 + dotfiles 管 ssh 别名 + Include 共存 + IP 为锚）全部幸存
- 处置：**翻案级 A1** 上浮用户——经「稳定性/速度」两轮追问后裁决 **b 零服务端直连**（D2-R），设计按修订版重做（删 T10–T14 与原 R4，新增 D11/D12/D13）；**A8** 用户裁「留在 dotfiles」，随 D2-R 自动作废。修正级 A2（WSL 常驻列为必做并进验收）、A3（安装器失败路径）、A4（`--hostname` 节点名落地）、A5（去 `tsup`）、A7（删 mihomo 无效要求，用户接受修订 D8-R）、A9（随 C2 取消）、A10（分组按依赖重排）、A11（验证句按前提修正）已并入本设计；A6 随 C2 取消。记录级 A12（关闭长期节点密钥过期）、A13（Wayland 被控限制与验收方向）、A14（dsh known_hosts 实时可见，删「重建容器」说法）、A15（零散项：`build.sh` 已不存在不再列为不触达、T7 位置理由更正、WSL 也可跑 `ssh/install.sh`、占位未回填加验证）已并入 3.6 与 ⑥。**主会话核对另记一项**：T9 收紧为「只增补本次三个模块条目」，不做全量模块表。**修订版未复跑 1.72**（手册口径：翻案后重做不自动复跑，防循环）
- 未触发、降档依据：无未触发/降档；L2 全深度执行，路由三档回退第①档已留痕于「路由」行

## 附：阶段 1.75 界面演示（判定与确认）

1.75 未触发：C1 不成立——本变更触达面为 POSIX sh 安装脚本、ssh config 文本、zsh 别名与 markdown 文档，不含任何页面/组件/弹窗/仪表盘/布局或视觉改版，命中 ui-demo 排除表第一行（纯配置/脚本/文档）。
