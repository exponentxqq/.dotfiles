# design.md — device-mesh

> 本设计逐断言承载规划期产物 `code-design.md`（本目录副本为权威）的深度契约六字段：①触达面 ②证据锚 ③接口与数据形状 ④决策记录 ⑤逐任务组实现要点 ⑥假设与未决项。收敛留痕见同目录 `decisions.md`（含「阶段 1.72 修订」）。

## Context

动机见 proposal.md「Why」。现状：`~/.ssh/config` 是设备私有的 6 个 Host 块（含 frp / Cloudflare 穿透别名与云主机跳板），不在 dotfiles 管理；本机（公司 Arch 主力机，主机名 `xuqinqin-company`）已装 openssh 并运行 sshd，但 tailscale 与 rustdesk 均未安装；全部电脑跑 mihomo（TUN + fake-ip，由 mioctl 管理订阅），手机跑「狗狗加速」。

关键代码事实（证据锚，行号基准 = 2026-12-25 当前工作区；完整表见 `code-design.md` ②）：

| 模块 | file:line 事实 |
|---|---|
| ssh 现状 | `~/.ssh/config:1-37`：6 个设备私有 Host 块（含大写 `HOST company-local` 写法），权限 644，无同名 Host、无 `Host *`、无 `Match`——新别名不会与既有块穿透 |
| ensure_link 先例 | `zsh/install.sh:44-51` 以 `readlink -f` 判幂等、否则 `rm -rf` 后 `ln -s`（其 `rm -rf` 对目录无保护，本设计改为 `rm -f` + 目录拒替） |
| zsh 自动加载 | `zsh/.zshrc:73` `ZSH_CUSTOM=~/develop/dotfiles/zsh/custom`；`zsh/install.sh:22` 注明 oh-my-zsh 自动 source `$ZSH_CUSTOM/*.zsh`；`zsh/custom/aliases.zsh:7` 为 `(( $+commands[fastfetch] ))` 存在性保护写法 |
| Arch 包安装 | `tool.sh:9-17`：Arch 分支 `pacman -T` 判缺后 `yay -S --noconfirm --needed`；`hypr/install.sh:44,56` 以 `sh $BASEDIR/../tool.sh` 调用 |
| Linux 系统安装 | `system/linux/install.sh:12-14` mihomo hook、`:16-20` capability 自愈、`:22-24` Done 输出——20 行 `}` 与 22 行 `echo` 之间有空位 |
| 根安装入口 | `install.sh:22-35`：24 `zsh`、25 `taskit`、32 `dsh`、34 `system/linux`、35 `hypr` |
| 模块清单 | `CLAUDE.md:9-20` Repository Structure 无 `ssh/` 条目（15 与 19 行为重复的 `software/`，既有瑕疵，不动）；`README.md:1` 仅 `# configs` |
| dsh 容器可见性 | docker `compose/tools.yml:154` identity 挂载 `${HOST_PROJECT_PATH}`（即 `/home/xuqinqin/develop`）→ 容器内可解析指向 dotfiles 仓内的软链；`:177` `~/.ssh` 是**目录**只读挂载（`:176` 注释「需重建才生效」只适用于 `:174` 的 `.gitconfig` 单文件挂载） |
| 外部行为 | Tailscale：`--hostname=<name>` 自定义设备名、flag 不跨次持久（漏带会告警重置）、`up` 属写操作需 root 或 operator。WSL：`.wslconfig` 的 `[wsl2] vmIdleTimeout`（默认 60000）与 `[general] instanceIdleTimeout`（默认 15000，-1 禁用自动关停）。RustDesk：`direct-server` 默认关闭、`direct-access-port` 默认 21118、无外网亦可直连 |

## Goals / Non-Goals

**Goals：**

- 6 个节点（company-arch、company-win、home-win、home-wsl、macbook-arch、macbook-macos）加入同一 tailnet，以别名作设备名、以 100.x 为锚互连，不依赖 Tailscale DNS。
- dotfiles 统一提供 tailnet ssh 别名并幂等安装，与各机器既有的设备私有配置共存（不入库、不覆盖）。
- 桌面互控零服务端：RustDesk 直接 IP 访问，不部署任何自托管服务器。
- 家里 WSL 常驻保障成为有验收的必做项，而非手册提醒。

**Non-Goals：**

- 不改 cloudflared / dsh-pocket / 既有 frp 与 Cloudflare 穿透别名（保留为降级路与手机轻量入口）。
- 不要求修改任何设备的 mihomo 配置、不改 mioctl；不启用子网路由、exit node、Tailscale SSH。
- 不为 Windows 原生侧与 macOS 做 dotfiles 安装器改造（仅手册指引）；不触碰 docker 仓。
- 不修 `CLAUDE.md` 既有的重复条目等与本变更无关的瑕疵。

## ① 触达面清单（全部 dotfiles 根仓，一文件一条）

| # | 文件 | 性质 | 意图与关键改动点 |
|---|---|---|---|
| T1 | `ssh/install.sh` | 新建 | POSIX sh 幂等安装器：`~/.ssh` 与 `~/.ssh/config.d`（700）→ 软链 `tailnet.conf` 到仓内 → `~/.ssh/config` 首行前注入且仅保留一条 `Include ~/.ssh/config.d/*.conf`；任一步失败非 0 退出；目录型 config 报错退出；去重大小写不敏感 |
| T2 | `ssh/tailnet.conf` | 新建 | 6 个 Host 别名（home-win、home-wsl、company-arch、company-win、macbook-arch、macbook-macos）；`HostName 100.x.x.x` 占位、`CHANGE_ME_*` 用户名占位；公共参数逐块重复 |
| T3 | `ssh/README.md` | 新建 | 接入手册九章：设备矩阵、安装、密钥约定、入网与回填、各平台步骤（含 WSL 常驻保障）、RustDesk 直连、mihomo 共存、可选项、验证与降级路 |
| T4 | `zsh/custom/net.zsh` | 新建 | 仅在 tailscale 存在时定义 `ts` / `tsp` / `tsi` 三个只读别名；不含写操作别名 |
| T5 | `system/linux/tailscale.sh` | 新建 | 仅 Arch 经 `tool.sh` 安装 tailscale 并 `sudo systemctl enable --now tailscaled`；不执行 `tailscale up`，提示带 `--hostname=<别名>` 的入网命令 |
| T6 | `system/linux/install.sh` | 修改 | 自愈段之后、Done 之前追加 `sh "$BASEDIR/tailscale.sh"` |
| T7 | `install.sh` | 修改 | 24 行（zsh）之后追加 `sh $BASEDIR/ssh/install.sh` |
| T8 | `CLAUDE.md` | 修改 | Repository Structure 增 `ssh/`、`system/linux/tailscale.sh`、`zsh/custom/net.zsh` 三条 |
| T9 | `README.md` | 修改 | 只增补本次三个模块条目，不展开其它模块 |

**不触达**：`~/.ssh/config` 既有块、`zsh/.zshrc`、`zsh/install.sh`、`zsh/custom/aliases.zsh`、mihomo 配置与 hook、mioctl、`dsh/`、`hypr/`、`i3/`、`.gitignore`、docker 仓全部文件。

## ③ 接口与数据形状（契约形；可直接落地的完整草案见 `code-design.md` ③）

**`ssh/install.sh`**（POSIX sh，三个函数 + 主流程）：`ensure_ssh_dir()`（`mkdir -p` + 两个 `chmod 700`，任一失败 `return 1`）；`ensure_link <链路径> <仓内目标>`（`readlink -f` 等值则跳过；非软链目录拒替；`rm -f` 后 `ln -s … || return 1`）；`ensure_include()`（目录 → 报错返回 1；不存在 → 创建并 `chmod 600`；`grep -qiE` 命中有效 Include → 跳过；否则同目录临时文件前置一行后 `mv` 原子替换并 `chmod 600`）。主流程三步全链 `|| exit 1`，成功才打印 Done。

**`ssh/tailnet.conf`**（每个块）：

```
Host <别名>
  HostName 100.x.x.x            # 占位，执行期回填为 tailscale ip -4
  User <xuqinqin | CHANGE_ME_*>
  IdentityFile ~/.ssh/id_ed25519
  ServerAliveInterval 60
  StrictHostKeyChecking accept-new
```

**`zsh/custom/net.zsh`**：`if (( $+commands[tailscale] )); then alias ts='tailscale status'; alias tsp='tailscale ping'; alias tsi='tailscale ip -4'; fi`

**`system/linux/tailscale.sh`**：非 Arch（无 `pacman`）输出 skip 并 `exit 0`；`sh "$BASEDIR/../../tool.sh" tailscale`；`sudo systemctl enable --now tailscaled`（均失败非 0）；末尾打印状态与带 `--hostname` 的入网提示（仅 echo）。

**Requirement 划分**：`device-mesh` 六条——R1 Tailnet 组网与节点命名、R2 tailnet 别名文件与回填、R3 ssh 安装器幂等且与既有配置共存、R4 Tailscale 启用与只读快捷命令、R5 RustDesk 桌面互控零服务端直连、R6 接入手册与 WSL 常驻保障（正文见 `specs/device-mesh/spec.md`）。

## ④ 决策记录

> 完整论证（含被否方案与反例）见 `code-design.md` ④ C1–C12 与 `decisions.md`；本节录结论。

### 栈识别（writer skill 接线）

触达面为 POSIX sh、ssh config 文本、zsh 与 markdown，未命中 Spring、Nuxt，也非纯文档/技能类；**用户 2026-12-25 裁定豁免本次 writer skill 加载（仅本次有效）**，不加载任何 writer skill。

### 已定决策

| # | 决策 | 被否方案与理由 |
|---|---|---|
| 1 | 桌面互控 = **RustDesk 零服务端直连 tailnet IP**（阶段 1.72 翻案，用户裁决） | 自托管信令放家里 WSL：可用性绑在「home-win 开机 + WSL 常驻」上且信令是单点；放公司机：假期/重启期间全部不可用。tailnet 内两端本就互通，ID 服务器无必要。退路：日后需通讯录再加自建服务器 |
| 2 | 网络骨干 Tailscale、**IP 为锚**：全设备 `--accept-dns=false`，别名与直连地址均写 100.x | MagicDNS：与 mihomo 的 DNS 接管正面冲突，且全设备跑 mihomo；可读性由 ssh 别名补回 |
| 3 | **节点名落地**：入网统一 `--hostname=<别名>`，GUI 客户端改设备名并关闭 Use Tailscale DNS | 沿用 OS 主机名：`tailscale status` 与别名对不上、`tailscale ping <别名>` 落到 mihomo fake-ip；WSL 与 Windows hostname 撞名 |
| 4 | ssh 模块 = **Include 共存**：只提供全设备通用的别名文件，既有设备私有块原地不动、不入库 | 整体接管入库：覆盖风险；公网地址与穿透细节入库；各设备 config 本就不同 |
| 5 | 安装器**失败即非 0 退出**；目录型 config 报错且不改权限；Include 去重大小写不敏感（阶段 1.72 修正） | 初稿只对软链一步判错：只读 HOME 下仍 exit 0 并打印 Done；目录型 config 被 `chmod 600`；大写 `INCLUDE` 被二次注入 |
| 6 | **不改 mihomo**（阶段 1.72 修订，用户接受）：不追加 `*.ts.net`、不加 `route-exclude-address`；出站代理为可选 | 初稿要求每台电脑改 `fake-ip-filter`：全设备不解析 ts.net，属无效操作；Linux 上 Tailscale 策略路由先于 mihomo TUN |
| 7 | **WSL 常驻保障为必做项**并纳入验收：`.wslconfig` 两项 -1 + Windows 计划任务开机拉起 | 仅作手册提醒：home-wsl 是 ssh 目标，WSL 空闲即关停会让别名间歇失效且无本地提示；只设 `vmIdleTimeout=-1` 时实例仍会终止 |
| 8 | `net.zsh` **只保留只读别名**（`ts`/`tsp`/`tsi`） | `tsup='tailscale up …'`：写操作需 root，普通用户被拒；重复 `up` 不带既有 flag 会告警并重置 `--hostname` |
| 9 | capability = `device-mesh`（单能力，纯 dotfiles） | `tailscale-mesh`（绑定单一产品，漏掉桌面互控）；`remote-access`（过宽）。docker 仓有自己的 openspec，本次不触达故无跨仓规格问题 |
| 10 | 验证句原则：具体命令或断言，且**在所述前提下必须可执行并必然成立**；脚本类验证句须含负例 | 要求 6 台电脑同时在线（MacBook 双系统至多一个节点在线）；依赖未加载的 `.env` 变量 |

- 执行环境：直用主工作区。隔离判据第 1 条命中（主工作区有 7 个无关脏文件：`dsh/` 下 5 个、`.gitignore`、`nvim/lua/config/options.lua`）但被活系统部署特性否决——`~/.ssh/config.d/tailnet.conf` 与 `~/.zshrc` 等软链指向仓内绝对路径，worktree 收尾删树会致软链断链、别名静默失效；脏文件与触达面路径不相交（触达面内 0 个），批次提交定向 add 不卷入（用户 2026-12-25 裁定）；创建于 2026-12-25

**阶段 1.72 方案质疑结论**（详见 `code-design.md` 附录）：部分修正——15 个攻击点（翻案级 1 / 修正级 10 / 记录级 4），方向性决策全部幸存。翻案级 A1（自托管信令在 tailnet 之上并非必要）经上浮，用户追问稳定性与速度后裁决为零服务端直连；规格归属 A8 随之作废。修正级已并入本设计（安装器失败路径、`--hostname`、去 `tsup`、删 mihomo 无效要求、任务分组按依赖重排、验证句按前提修正），记录级（关闭长期节点密钥过期、Wayland 被控限制、dsh known_hosts 实时可见）并入 Risks 与手册要点。修订版未复跑 1.72。

**阶段 1.75 界面演示判定**：未触发——C1 不成立（纯配置/脚本/文档变更，无界面产出），命中 ui-demo 排除表第一行（判定事实与留痕见 `code-design.md` 附录）。

## ⑤ 任务组实现要点（与 tasks.md 分组一一对齐）

- **组1 dotfiles ssh 模块**（1.1 T2 / 1.2 T1 / 1.3 T7）：三文件写范围不相交可并行；安装器用隔离 HOME 自测（正例、幂等、三类负例、空 HOME），不依赖别名文件同时落盘；联动断言放组9。
- **组2 只读别名与 tailscaled 启用**（2.1 T4 / 2.2 T5 / 2.3 T6）：写范围不相交；T4 的验证句前提是文件已在仓内 `zsh/custom/` 位置（`.zshrc:73` 自动 source）；T5 的宿主侧断言放组4。
- **组3 dotfiles 文档**（3.1 T3 / 3.2 T8 / 3.3 T9）：只写 markdown；T3 的验证句以字面量锚点约束必含内容。
- **组4 公司机入网与首验**（4.1，宿主操作）：依赖组1–组3 落盘；`--hostname=company-arch`；验证节点名、服务状态、Include 计数与既有块保留。
- **组5 家里 Windows 入网与被控配置**（5.1，宿主操作）：与组4 可并行（不同设备）；RustDesk 被控端三件事；端口可达断言放组9（回填后才可用别名取址）。
- **组6 家里 WSL 常驻保障、入网与 sshd**（6.1，宿主操作）：`.wslconfig` 改后需 `wsl --shutdown`，与 WSL 内操作合并为一条任务避免互相打断；常驻验收放组9。
- **组7 其余设备入网**（7.1，宿主操作）：company-win、MacBook 两节点、iPhone；验证按「至少一个 MacBook 节点在线」表述。
- **组8 回填**（8.1，范围 `ssh/tailnet.conf`）：依赖组4–组7 的 100.x；与组1 的 T2 同文件，故不同组；回填后提交并由其它 Arch 机器拉取。
- **组9 验收与 delta 一致性**（9.1 / 9.2 / 9.3）：依赖前面全部；端到端断言对未启用 sshd 的 company-win 与未启动的 macbook 一侧豁免。

## ⑥ 假设与未决项

**Risks / Trade-offs：**

- [iPhone 与「狗狗加速」VPN 互斥，同一时刻只能激活一个] → 按需切换（用户已接受）；AI 轻量场景继续走 dsh-pocket，不受影响
- [RustDesk 直连在 iOS 端未真机验证，社区有零散断连报告] → 组9 实测并记录；不理想再评估自托管（决策可逆：加一个服务 + 客户端改填地址）
- [Hyprland(Wayland) 作为被控端是实验性支持，经 portal 采集需有人在受控端确认] → 手册写明；验收方向限定为「公司机控家里」「iPhone 控家里」
- [WSL 双层 NAT 可能降低跨网直连率、落到海外 DERP 导致桌面卡顿] → 组9 以 `tailscale ping` 实测；经常走中继再考虑自建 DERP（本次不做）
- [「Linux 上 tailnet 流量不进 mihomo TUN」为源码推断，其它平台未验证] → 组9 实测；其它平台在手册给出排查提示而非要求
- [WSL 常驻依赖 `.wslconfig` 的 `instanceIdleTimeout`（较新版 WSL 才有）] → 执行期核对 WSL 版本；不支持时仅靠计划任务拉起
- [Tailscale 节点密钥默认 180 天过期，无人值守节点到期后静默失联] → 入网时在管理台关闭 company-arch、home-win、home-wsl 的密钥过期
- [MacBook 双系统两节点至多一个在线] → 验收与 ssh 断言对未启动一侧豁免并记录
- [各设备入网与回填依赖用户逐台操作，周期可能较长] → 组4–组8 为宿主操作，step 模式按组停留，节奏由用户掌握
- [`preflight-plan.mjs` 调用的 `openspec list --all` 在 CLI 1.12.0 不可用] → 本次人工兜底核对；修复不在本变更范围

**Migration / 回退**：部署顺序 = 组4 → 组8 逐台入网后回填；回退 = 删除 `~/.ssh/config` 首行 `Include` 与 `~/.ssh/config.d/tailnet.conf` 软链（既有配置与 frp / Cloudflare 穿透通道始终保留），`sudo systemctl disable --now tailscaled` 并卸载 tailscale，各被控端关闭 RustDesk 直接 IP 访问。

**执行期才能确定的事项**（不改变规格、方案与任务拆分）：各节点实际 100.x 与两处用户名；家里 WSL 的发行版与 `.wslconfig` 选项支持情况；公司机 tailscaled 是否需经 `127.0.0.1:7897` 出站；跨网直连率；RustDesk 直连在 iPhone 端与 Hyprland 被控端的实际表现。
