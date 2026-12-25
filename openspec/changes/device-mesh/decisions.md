# device-mesh — 阶段 1.5 收敛留痕（decisions.md）

> 串行单线；grill-me 前沿分轮；本文件随落档复制入 `openspec/changes/device-mesh/`，落档副本为权威。
> 日期：2026-12-25｜轮次：2｜终态：前沿为空，无未答项。

## 设计树

```
DQ1 设备矩阵（根；事实，仅用户可答）
 |- DQ2  RustDesk 信令/中继部署位置 --> 新事实 F1（docker 仓两处部署）--> 服务启用方式（交设计线）
 |- DQ3  子网路由开不开
 \- WSLx 家里 WSL 接入形态（与 DQ2 互相成全：WSL 独立节点使信令可直落 WSL）
DQ4 ssh 模块接管方式（独立）
DQ5 变更结构与 docker 仓在途工作 / 执行环境（独立）
DQ6 hbbs/hbbr 镜像形态、DQ7 capability 命名（设计线定，给被否理由）
```

## 对话期已拍板（阶段 1 之前，用户原话口径）

| # | 决策 | 结论 |
|---|---|---|
| P1 | 公司网络 | 无管控，可直接装 Tailscale |
| P2 | 桌面方案 | RustDesk 自托管统一 |
| P3 | ECS | 暂不用（不自建 DERP） |
| P4 | 代理环境 | 全部电脑跑 mihomo（mioctl 管理），手机跑「狗狗加速」 |
| P5 | iPhone 互斥 | 接受 VPN 切换 |
| P6 | spec 参数 | 变更名 `device-mesh`、串行单线、根仓 dotfiles |

## 第 1 轮（2026-12-25）

| # | 问题 | 答复 | 结论 | 仍待决 |
|---|---|---|---|---|
| 1-1 | 本机是否即公司 Arch 开发主力机 | 是，本机=公司开发主力机（台式）；**公司另有一台 Windows 11 笔记本** | DQ1 根节点成立；设备清单 +1 | 否 |
| 1-2 | 家里/随身设备清单（多选） | Windows + WSL（家里）；MacBook Pro 2016 **同时勾选「跑 Arch」与「跑 macOS」** | 家里：home-win（Windows+WSL）；MacBook 按**双系统两节点**处理（两种解读下设计相同：两个 tailnet 节点、两套接入步骤） | 否 |
| 1-3 | 非工作时段哪台常开 | 主力机基本都不关机；笔记本经常关机 | 公司机可常驻；笔记本类按漫游/间歇节点处理 | 否 |
| 1-4 | ssh 模块接管方式 | **Include 共存** | D4 成立 | 否 |
| 1-5 | 变更结构与在途工作 | **一个 change + 直用主工作区** | D5 成立；前置条件：开工前用户先提交 docker 仓在途工作 | 否 |

## 第 2 轮（2026-12-25）

| # | 问题 | 答复 | 结论 | 仍待决 |
|---|---|---|---|---|
| 2-1 | RustDesk 信令/中继部署在哪台 | **家里 Windows 的 WSL**——「wsl 中已经跑了 docker，用的配置就是 @docker」 | D2 成立；带出新事实 F1 | 否 |
| 2-2 | 子网路由 | 都不开 | D3 成立 | 否 |
| 2-3 | 家里 WSL 接入形态 | **WSL 作为独立节点** | D6 成立 | 否 |

## 新长出的事实

- **F1 docker 仓两处部署**：公司 Arch 本机与家里 Windows 的 WSL 各跑一份同一 docker 仓（`.env` 各机独立、不入库）。含义：
  - 本次 compose 改动会随 git 同步到家里 WSL 的部署；
  - 信令只需在家里 WSL 运行，公司机不应被 `docker compose up -d` 误启 → 服务启用方式需按机器区分（仓内先例：hermes 的 `profiles: ["manual"]`，见 `compose/tools.yml:54` 与 docker AGENTS 说明「hermes 为 manual profile 需显式启动」）；
  - 家里 WSL 的本地 `.env` 需执行期手工补变量（.env 不入库）。
- **F2 信令直落 WSL 节点**：家里 WSL 作为独立 tailnet 节点拥有自己的 100.x；hbbs/hbbr 在其 docker 内发布端口，客户端 ID 服务器直填该 100.x——**无需经 Windows 宿主转发**，回避了 mirrored 模式对 VPN 虚拟网卡的兼容性不确定与 portproxy 的长期维护。
- **F3 WSL 推荐修正留痕**：对话期曾否决「WSL 内独立跑 tailscaled」，前提是「宿主单节点 + mirrored」。阶段 1.5 重评：三候选（独立节点 / 经宿主转发 / 不直达）中独立节点最稳，用户采信。被否：经宿主转发（mirrored×VPN 网卡兼容性未证、portproxy 在 WSL 重启后需刷新）；不直达（scp/rsync 无法直达 WSL 文件系统）。

## 裁定依据与结论

| # | 决策 | 依据 | 被否方案与理由（反例） |
|---|---|---|---|
| D1 | **设备矩阵（6 个 tailnet 节点）**：`company-arch`（本机，Arch+Hyprland，基本不关机）、`company-win`（公司 Win11 笔记本，经常关机）、`home-win`（家里 Windows，已开 sshd）、`home-wsl`（家里 WSL，跑 docker 全家桶）、`macbook-arch` / `macbook-macos`（MacBook Pro 2016 双系统）、iPhone | 轮 1-1、1-2、2-1 | —（事实） |
| D2 | **RustDesk 信令/中继部署在家里 WSL 的 docker**（同一 docker 仓） | 轮 2-1 + F1/F2 | 被否：公司本机（docker 现成且常开，但用户裁定放家里）；ECS（P3 已排除）；两处都跑（客户端只认一个 ID 服务器，无自动切换） |
| D3 | **子网路由两端都不开**；手册给出补开命令与审批步骤 | 轮 2-2 | 被否：advertise 公司网段（把办公网段接入个人 tailnet）；advertise 家里网段（无既成需求）；两端都开（暴露面最大） |
| D4 | **ssh 模块 = Include 共存**：dotfiles 只提供全设备通用的 tailnet 别名文件（软链 `~/.ssh/config.d/tailnet.conf` → 仓内），`ssh/install.sh` 幂等向 `~/.ssh/config` 注入 `Include`；既有 6 个设备私有 Host 块原地不动、不入库 | 轮 1-4；E4；dsh 容器内 `~/develop` 可见（软链可解析） | 被否：整体接管入库（覆盖风险；公网 IP、RDS 域名、ProxyCommand 绝对路径入库；各设备 config 本就不同需按机器分叉） |
| D5 | **一个 change、两仓任务分组、直用主工作区**；前置条件：开工前用户先提交 docker 仓在途工作（15 文件，与触达面 4 文件重叠 E11） | 轮 1-5；E9（软链指向仓内，worktree 收尾删树断链）；E15/E16 | 被否：隔离 worktree（收尾合并仍被主工作区未提交改动挡住，冲突只是推后；dotfiles 软链理由）；拆两个 change（范围/提交解耦但流程跑两遍，耦合本就很弱） |
| D6 | **家里 WSL 作为独立 tailnet 节点**：WSL 内 tailscaled（systemd 自启），别名 `home-wsl` 直达 | 轮 2-3；F2/F3 | 被否：经宿主转发；不直达 |
| D7 | **IP 为锚**（全设备 `--accept-dns=false`，别名与中继地址写 100.x） | P4；E7/E8 | 被否：MagicDNS（100.100.100.100 与 mihomo `dns-hijack any:53` 正面冲突）；可读性由 ssh `Host` 别名补回 |
| D8 | **mihomo 纯放行 + 出站借力**：规则层零改动（E7 已 DIRECT）；`fake-ip-filter` 追加 `*.ts.net`（顶层键，订阅不覆盖 E8）；TUN 路由按实测决定是否加 `route-exclude-address`；tailscaled 出站可走 `127.0.0.1:7897`（验证驱动） | P4；E7/E8 | 被否：深度集成 MagicDNS（需动 mihomo dns 段逐设备调）；放任冲突 |
| D9 | **cloudflared / dsh-pocket / `home-win-frp`、`home-win-cf` 保留**为降级路与手机轻量入口 | E5；P3 语境 | 被否：用 tailnet 替换既有通道（破坏已验证的降级路径） |
| D10 | **公司 Win11 笔记本**：入 tailnet + RustDesk 客户端；OpenSSH Server 列为手册可选项 | 轮 1-1 | — |

## 交设计线定的项（非用户决策）

| # | 项 | 约束 |
|---|---|---|
| H1 | RustDesk 服务在两处部署下的启用方式 | 倾向 compose `profiles`（仓内 hermes 先例）；须保证公司机 `docker compose up -d` 不误启、家里 WSL 显式启动即成 |
| H2 | hbbs/hbbr 镜像形态（单容器 `rustdesk-server-s6` vs 双容器） | 给被否理由；key 持久化到 bind 目录 |
| H3 | 数据目录表达（`/data/rustdesk` 硬编码 vs `${DATA_PATH}/rustdesk`） | 两处部署均须成立；bind source 预创建 |
| H4 | capability 命名（倾向 `device-mesh` 单能力） | 与既有 kebab-case 风格一致 |
| H5 | 别名文件的占位与回填形态（100.x 入网前未知） | 6 节点别名；Windows/macOS 用户名执行期回填 |
| H6 | 公司机 tailscaled 是否配出站代理（D8 验证驱动） | 作为手册可选步骤而非默认配置 |

## 阶段 1.72 修订（2026-12-25，质疑线回执后用户裁决）

> 质疑线对 D1–D10 的既定结论提出 15 条攻击（翻案级 1 / 修正级 10 / 记录级 4）。下表为其中改变收敛结论的部分；原表 D1–D10 保留为历史留痕，与下表冲突时以下表为准。

| # | 被修订条目 | 修订 | 依据 |
|---|---|---|---|
| D2-R | D2 | **翻案（用户裁决 b）**：RustDesk 桌面互控改为**零服务端、直连 tailnet IP**，不部署 hbbs/hbbr。被否：a 维持家里 WSL（桌面互控的可用性绑在「home-win 开机 + WSL 常驻」上，信令是单点，WSL 默认空闲即关停）；c 信令改放公司机（假期/重启期间全部不可用，含家里设备之间）。裁决过程：用户追问稳定性与速度——b 依赖链最短且无单点；三者数据面同源（都跑在 tailnet 链路上），b 握手最少、回落仍是端到端。**可逆**：日后需要 ID 通讯录再加自建服务器（加一个 compose 服务 + 客户端改填服务器地址） | 质疑 A1（翻案级·存疑）→ 上浮 → 用户裁决 |
| D5-R | D5 | **docker 仓不再触达**（原 T10–T14 删除）→ 变更为纯 dotfiles 单仓；「开工前先提交 docker 仓在途工作」的前置条件**取消**；执行环境仍为直用主工作区（dotfiles 在途脏文件均在 `dsh/` 下，与触达面不相交） | D2-R 连锁 |
| D8-R | D8 | **删除**「各电脑 mihomo 追加 `*.ts.net`」与 `route-exclude-address` 两项要求：全设备不解析 ts.net；Linux 上 Tailscale 策略路由（优先级 5210–5270）先于 mihomo TUN（9000+），tailnet 流量不进 TUN（源码与本机路由推断，未实机验证）。保留：规则层既有 `100.64.0.0/10 → DIRECT` 不动；H6 出站代理为可选；其它平台若 tailnet 不通再查路由（排查提示） | 质疑 A7 → 用户接受修订 |
| D11 | 新增 | **节点名落地**：各节点入网统一 `sudo tailscale up --accept-dns=false --hostname=<别名>`；GUI 客户端（Windows/macOS/iOS）把设备名改为对应别名并关闭「Use Tailscale DNS」。使 `tailscale status` 与 `tailscale ping <别名>` 可按名直呼，并避免 WSL 与 Windows hostname 撞名 | 质疑 A4 |
| D12 | 新增 | **WSL 常驻保障为必做**（与 D2-R 无关：home-wsl 本身是 ssh 目标）：`.wslconfig` 设 `[wsl2] vmIdleTimeout=-1` 与 `[general] instanceIdleTimeout=-1`，并用 Windows 计划任务在开机/登录时拉起一次；验收 = 关闭全部 WSL 终端 5 分钟后、以及 Windows 重启后，home-wsl 仍在线 | 质疑 A2；微软官方文档 |
| D13 | 新增 | **RustDesk 直连配置**：被控端启用「允许 IP 直接访问」（默认端口 21118）+ 固定密码 + IP 白名单 `100.64.0.0/10`；控制端在 ID 栏输入目标 100.x；不依赖任何服务器（官方 FAQ 明确无外网亦可直连）。已知限制：Wayland(Hyprland) 被控为实验性支持且需有人在受控端确认 portal 授权；iOS 端直连有零散稳定性报告 | D2-R；RustDesk 官方 FAQ |
| A8-R | （规格归属） | 用户先裁「留在 dotfiles 的 device-mesh」；随 D2-R 自动作废（不再有服务端规格）。设计稿 C5 中「docker 仓无 openspec 体系」为事实错误，已更正 | 质疑 A8 |
| 别名 | 新增 | **去除 `tsup`**：`tailscale up` 属写操作需 root，且重复执行不带既有 flag 会告警并重置；net.zsh 只保留只读别名 `ts` / `tsp` / `tsi`，入网命令由手册逐设备给出 | 质疑 A4 / A5 |

其余修正级（安装器失败仍 exit 0、Include 大小写去重、任务分组依赖、验证句前提）与记录级（关闭密钥过期、Wayland 被控限制、dsh known_hosts 实时可见）由主会话并入 `code-design.md` 修订版。

## 未决 / 后续

- 无未答决策项。执行期待回填：各设备 100.x 地址与两处用户名（H5）。
- 翻案后重做的设计修订版**未复跑质疑**（手册口径：防循环）；用户可在落档分歧点显式要求复跑。
