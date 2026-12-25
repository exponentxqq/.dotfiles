# device-mesh — proposal

## Why

家里与公司的多台设备（两台 Arch、家里 Windows + WSL、公司 Win11 笔记本、MacBook 双系统、iPhone）需要互相做 SSH 登录与桌面互控，但现状只有几条零散的穿透通道（frp、Cloudflare 隧道）通到个别设备，没有一个覆盖全部设备的网络，连接配置也散落在各机器本地、未纳入版本管理。

## What Changes

- **Tailscale tailnet 组网**：6 个节点加入同一 tailnet，全部以 `--accept-dns=false` 入网、以对应别名作为设备名（`--hostname=<别名>`），使节点可按别名直呼；不启用子网路由、exit node 与 Tailscale SSH。
- **dotfiles 新增 `ssh/` 模块**：全设备通用的 tailnet 别名文件 `ssh/tailnet.conf`（6 个 Host 别名，地址以 100.x 为锚）与幂等安装器 `ssh/install.sh`（软链到 `~/.ssh/config.d/` 并向 `~/.ssh/config` 注入一行 `Include`，既有设备私有配置原地不动、不入库）；根 `install.sh` 接入。
- **只读快捷命令与 tailscaled 启用**：`zsh/custom/net.zsh` 提供 `ts` / `tsp` / `tsi`；`system/linux/tailscale.sh` 在 Arch 系安装并启用 tailscaled（不自动执行 `tailscale up`），由 `system/linux/install.sh` 调用。
- **RustDesk 桌面互控走零服务端直连**：不部署 hbbs/hbbr，被控端启用「允许 IP 直接访问」+ 固定密码 + IP 白名单 `100.64.0.0/10`，控制端以目标 100.x 直连。
- **接入手册** `ssh/README.md`：设备矩阵、密钥约定、入网与 100.x 回填、各平台步骤（含家里 WSL 常驻保障）、直连配置、mihomo 共存说明、可选项与验证/降级路；`CLAUDE.md`、`README.md` 同步新增模块条目。
- **不改**：cloudflared 命名隧道与 dsh-pocket（保留为降级路与手机轻量入口）、`~/.ssh/config` 既有 6 个 Host 块、各设备 mihomo 配置、mioctl、docker 仓（规划期曾评估自托管 RustDesk 服务，经质疑后否决）。

## Capabilities

### New Capabilities

- `device-mesh`: 家里与公司多设备经 Tailscale tailnet 互连的个人环境能力——节点组网与命名、由 dotfiles 统一提供并幂等安装的 SSH 别名、tailscaled 启用与只读快捷命令、RustDesk 零服务端桌面直连，以及覆盖回填与 WSL 常驻保障的接入手册。

### Modified Capabilities

（无——现有 specs 均为 agent skills 与 Hyprland 桌面域，与本次变更无交集）

## Impact

- **触达文件（9 个，全部在 dotfiles 根仓）**：新建 `ssh/install.sh`、`ssh/tailnet.conf`、`ssh/README.md`、`zsh/custom/net.zsh`、`system/linux/tailscale.sh`；修改根 `install.sh`、`system/linux/install.sh`、`CLAUDE.md`、`README.md`。
- **系统侧（执行期，宿主操作）**：各 Arch 设备经 `tool.sh` 安装 tailscale 并启用 tailscaled；全部设备安装 Tailscale 客户端与 RustDesk 并入网；管理台关闭三个无人值守节点的密钥过期；家里 Windows 侧配置 `.wslconfig` 与开机拉起任务。
- **用户可见变化**：`ssh <别名>` 可直达各节点；`tailscale status` 显示别名；RustDesk 输入 100.x 即可互控；`~/.ssh/config` 顶部多一行 `Include`，其余内容不变。
- **无破坏性变更**：不改任何既有 Host 块、不新增对外暴露端口、不改 mihomo 规则；回退 = 删除 `~/.ssh/config` 首行 `Include` 与 `~/.ssh/config.d/tailnet.conf` 软链，既有穿透通道始终保留。
