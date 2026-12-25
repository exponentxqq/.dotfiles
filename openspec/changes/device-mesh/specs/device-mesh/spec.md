## Purpose

让家里与公司的多台设备经同一 Tailscale tailnet 互连：节点按别名组网、SSH 别名由 dotfiles 统一提供并与各机器既有配置共存、桌面互控零服务端直连，以及覆盖入网回填与 WSL 常驻保障的接入手册。

## ADDED Requirements

### Requirement: Tailnet 组网与节点命名

六个节点（company-arch、company-win、home-win、home-wsl、macbook-arch、macbook-macos）SHALL 加入同一 Tailscale tailnet 并以稳定的 100.x 地址互通，全部以 `--accept-dns=false` 入网。

每个节点 SHALL 以对应别名作为设备名（命令行用 `--hostname=<别名>`，GUI 客户端改设备名并关闭 Use Tailscale DNS），使 `tailscale status` 与 `tailscale ping <别名>` 可按名直呼。

SHALL NOT 启用子网路由；company-arch、home-win、home-wsl 三个无人值守节点 SHALL 在管理台关闭密钥过期；SHALL NOT 要求修改各设备的 mihomo 配置。

#### Scenario: 节点按别名直呼

- **WHEN** 在任一已入网的 Arch 节点执行 `tailscale status` 与 `tailscale ping -c 3 home-wsl`
- **THEN** 节点列表以别名显示各设备（而非操作系统主机名），且 ping 按别名解析到 100.x 地址并成功返回

#### Scenario: Tailscale 不接管系统 DNS

- **WHEN** 节点执行入网命令
- **THEN** 系统 DNS 配置未被 Tailscale 改写，各设备的 mihomo 仍是唯一解析器，既有代理行为不变

#### Scenario: 不开启子网路由

- **WHEN** 执行任一节点的入网命令
- **THEN** 命令不带 `--advertise-routes`，其它节点访问不到该节点所在局域网中未入网的设备

### Requirement: tailnet 别名文件与回填

`ssh/tailnet.conf` SHALL 定义 home-win、home-wsl、company-arch、company-win、macbook-arch、macbook-macos 六个 Host 别名，每个含 HostName、User、IdentityFile、`ServerAliveInterval 60` 与 `StrictHostKeyChecking accept-new`；公共参数 SHALL 逐块重复，SHALL NOT 使用 `Host *` 或 `Match`。

HostName SHALL 以 tailnet 100.x 地址为锚，SHALL NOT 依赖 MagicDNS 或主机名解析；未知的地址与用户名以占位符入库，回填完成后 SHALL NOT 残留任何占位符。

#### Scenario: 回填前静态可解析

- **WHEN** 执行 `ssh -G -F ssh/tailnet.conf home-wsl`
- **THEN** 输出 `hostname 100.x.x.x`、`user xuqinqin`、`serveraliveinterval 60`、`stricthostkeychecking accept-new`，且文件不含 `Host *`

#### Scenario: 回填后无占位且地址唯一

- **WHEN** 六个节点入网并把各自的 `tailscale ip -4` 与用户名回填进文件
- **THEN** 文件不含 `100.x.x.x` 与 `CHANGE_ME_`，六个 HostName 互不相同且均落在 100.64.0.0/10 内

#### Scenario: 不影响既有配置

- **WHEN** `~/.ssh/config` 已含其它 Host 块
- **THEN** 引入别名文件前后，连接这些既有主机时的解析结果一致

### Requirement: ssh 安装器幂等且与既有配置共存

`ssh/install.sh` SHALL 以 POSIX sh 幂等完成三步：创建 `~/.ssh` 与 `~/.ssh/config.d`（权限均为 700）；把 `~/.ssh/config.d/tailnet.conf` 软链到仓内 `ssh/tailnet.conf`；在 `~/.ssh/config` 首行前注入且仅保留一条 `Include ~/.ssh/config.d/*.conf`（去重大小写不敏感；文件不存在时创建并 chmod 600）。

安装器 SHALL NOT 改动 `~/.ssh/config` 既有 Host 块；任一步失败 SHALL 以非 0 退出且不报告完成；`~/.ssh/config` 为目录时 SHALL 报错退出且不改变其权限。根 `install.sh` SHALL 调用 `ssh/install.sh`。

#### Scenario: 首次安装并保留既有配置

- **WHEN** `~/.ssh/config` 已含 Host 块时执行 `sh ssh/install.sh`
- **THEN** 退出码为 0，`~/.ssh/config` 首行为 `Include ~/.ssh/config.d/*.conf` 且该行恰好出现一次，既有 Host 块原样保留，`~/.ssh/config.d/tailnet.conf` 指向仓内文件

#### Scenario: 重复执行幂等

- **WHEN** 连续第二次执行 `sh ssh/install.sh`
- **THEN** 退出码为 0，`Include` 行计数仍为 1，文件内容不再变化

#### Scenario: 失败不报告完成

- **WHEN** `~/.ssh` 不可写，或 `~/.ssh/config` 是一个目录
- **THEN** 安装器以非 0 退出且不输出完成提示，目录型 `~/.ssh/config` 的权限保持不变

#### Scenario: 已有等价的大写关键字不重复注入

- **WHEN** `~/.ssh/config` 已含 `INCLUDE ~/.ssh/config.d/*.conf`
- **THEN** 安装器跳过注入，Include 行计数仍为 1

### Requirement: Tailscale 启用与只读快捷命令

`system/linux/tailscale.sh` SHALL 仅在 Arch 系通过 `tool.sh` 幂等安装 tailscale 并执行 `sudo systemctl enable --now tailscaled`（失败以非 0 退出），SHALL NOT 自动执行 `tailscale up`（登录与入网由手册指引手工完成），由 `system/linux/install.sh` 调用。

`zsh/custom/net.zsh` SHALL 仅在 `tailscale` 命令存在时定义 `ts`、`tsp`、`tsi` 三个只读别名，SHALL NOT 定义 `tailscale up`/`set` 类写操作别名，且 SHALL NOT 修改 `.zshrc`。

#### Scenario: Arch 上安装并启用服务

- **WHEN** 在 Arch 设备执行 `sh system/linux/tailscale.sh`
- **THEN** `pacman -Q tailscale` 成功，`systemctl is-enabled tailscaled` 输出 `enabled`，再次执行输出 `all packages satisfied` 且结果不变

#### Scenario: 非 Arch 系跳过

- **WHEN** 在没有 pacman 的系统执行该脚本
- **THEN** 输出 skip 提示并以 0 退出，不尝试安装

#### Scenario: 未安装时静默

- **WHEN** 在未安装 tailscale 的机器上启动 zsh
- **THEN** 加载 `net.zsh` 不报错，`ts` 等别名未定义

#### Scenario: 无写操作别名

- **WHEN** 在已安装 tailscale 的机器上执行 `zsh -ic 'alias ts tsp tsi'`
- **THEN** 恰好输出 `ts='tailscale status'`、`tsp='tailscale ping'`、`tsi='tailscale ip -4'` 三行，且不存在 `tailscale up` 类别名

### Requirement: RustDesk 桌面互控零服务端直连

桌面互控 SHALL 采用 RustDesk 直接 IP 访问：SHALL NOT 部署 hbbs/hbbr 自托管服务器，SHALL NOT 依赖 RustDesk 公共服务器。

每个被控端 SHALL 启用「允许 IP 直接访问」（端口 21118）、设置固定密码，并把 IP 白名单限定为 `100.64.0.0/10`；控制端 SHALL 以目标节点的 100.x 地址发起连接。

手册 SHALL 写明 Wayland 被控端的实验性限制（采集需有人在受控端确认）并据此限定验收方向。

#### Scenario: 从 tailnet 内直连被控端

- **WHEN** 从 tailnet 内节点向 home-win 的 100.x 地址的 21118 端口发起连接
- **THEN** 端口可达，RustDesk 以该地址建立会话并完成一次桌面控制

#### Scenario: 无自托管服务端

- **WHEN** 检查各节点与 docker 仓
- **THEN** 未运行任何 hbbs/hbbr 容器，docker 仓未新增 RustDesk 服务

#### Scenario: Wayland 被控限制已写明

- **WHEN** 查阅 `ssh/README.md` 的桌面互控章节
- **THEN** 包含 Wayland 被控端的限制说明，验收方向限定为「公司机控家里」与「iPhone 控家里」

### Requirement: 接入手册与 WSL 常驻保障

`ssh/README.md` SHALL 覆盖设备矩阵、模块安装、密钥约定、带 `--hostname` 的入网与 100.x/用户名回填、各平台接入步骤、RustDesk 直连配置、mihomo 共存说明、可选项（出站代理、子网路由补开）与验证/降级路。

家里 WSL（home-wsl）常驻保障 SHALL 作为必做项写入手册：`.wslconfig` 设 `vmIdleTimeout=-1` 与 `instanceIdleTimeout=-1`，并由 Windows 计划任务在开机/登录时拉起；验收 SHALL 包含关闭全部 WSL 终端 5 分钟后及 Windows 重启后 home-wsl 仍在线。

`CLAUDE.md` 与 `README.md` SHALL 同步本次新增模块条目。

#### Scenario: 手册内容齐备

- **WHEN** 逐项检索手册中的入网命令、回填步骤、直连端口、白名单网段、WSL 常驻配置项与降级路别名
- **THEN** 每一项均能检索到

#### Scenario: WSL 常驻验收

- **WHEN** 关闭家里 Windows 上的全部 WSL 终端并等待 5 分钟，随后重启该 Windows
- **THEN** 两次之后 `tailscale ping -c 3 home-wsl` 均成功，home-wsl 保持在线

#### Scenario: 模块清单同步

- **WHEN** 查看 `CLAUDE.md` 与 `README.md`
- **THEN** 均包含 `ssh/`、`zsh/custom/net.zsh`、`system/linux/tailscale.sh` 的条目
