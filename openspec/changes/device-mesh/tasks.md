# Tasks

> 组 = 审核/提交批次：step 模式按组序执行；auto 模式按就绪窗口跨组并发（写范围冲突任务自动延后）。每任务行携带 `范围：`（auto 就绪窗口唯一机械输入）。
> 触达面条目编号（T#）指向本目录 `code-design.md` ①；完整草案见其 ③，验证句设计依据见 ⑤。
> **组4 起为宿主操作**（装软件、浏览器认证、管理台设置、各设备入网）：由用户按 `ssh/README.md` 执行，子代理只跑验证句核对；step 模式按组停留，节奏由用户掌握。公司机 = 执行本工作流的那台 Arch（主机名 `xuqinqin-company`）。

## 1. dotfiles ssh 模块

- [ ] 1.1 按 code-design ①T2、③3.2 新建别名文件 `ssh/tailnet.conf`（6 个 Host 块、占位地址与用户名、公共参数逐块重复）；范围：ssh/tailnet.conf；验证：`test "$(grep -c '^Host ' ssh/tailnet.conf)" = 6`，且 home-win home-wsl company-arch company-win macbook-arch macbook-macos 六个别名逐一满足 `ssh -G -F ssh/tailnet.conf <别名> | grep -q '^hostname 100\.x\.x\.x$'`，且 `ssh -G -F ssh/tailnet.conf home-wsl | grep -E '^(serveraliveinterval 60|stricthostkeychecking accept-new|identityfile ~/.ssh/id_ed25519|user xuqinqin)$' | wc -l` = 4，且 `grep -c '^Host \*' ssh/tailnet.conf` = 0，且 `grep -c '^  User CHANGE_ME_' ssh/tailnet.conf` = 2
- [ ] 1.2 按 code-design ①T1、③3.1 新建幂等安装器 `ssh/install.sh`（三步全链失败即非 0 退出、目录型 config 报错、Include 去重大小写不敏感）；范围：ssh/install.sh；验证：`sh -n ssh/install.sh` 退出 0，且正例与幂等 `H=$(mktemp -d) && mkdir -p "$H/.ssh" && printf 'Host keep\n' > "$H/.ssh/config" && HOME="$H" sh ssh/install.sh >/dev/null && test "$(readlink "$H/.ssh/config.d/tailnet.conf")" = "$PWD/ssh/tailnet.conf" && test "$(grep -cFx 'Include ~/.ssh/config.d/*.conf' "$H/.ssh/config")" = 1 && test "$(head -n1 "$H/.ssh/config")" = 'Include ~/.ssh/config.d/*.conf' && grep -q '^Host keep$' "$H/.ssh/config" && HOME="$H" sh ssh/install.sh >/dev/null && test "$(grep -cFx 'Include ~/.ssh/config.d/*.conf' "$H/.ssh/config")" = 1` 退出 0，且只读 HOME 负例 `H=$(mktemp -d) && mkdir -p "$H/.ssh" && printf 'Host keep\n' > "$H/.ssh/config" && chmod 500 "$H/.ssh" && { HOME="$H" sh ssh/install.sh >/dev/null 2>&1; test $? -ne 0; } && ! HOME="$H" sh ssh/install.sh 2>&1 | grep -q 'Done'` 退出 0，且目录型 config 负例 `H=$(mktemp -d) && mkdir -p "$H/.ssh/config" && chmod 755 "$H/.ssh/config" && { HOME="$H" sh ssh/install.sh >/dev/null 2>&1; test $? -ne 0; } && test "$(stat -c %a "$H/.ssh/config")" = 755` 退出 0，且大写 INCLUDE 负例 `H=$(mktemp -d) && mkdir -p "$H/.ssh" && printf 'INCLUDE ~/.ssh/config.d/*.conf\nHost keep\n' > "$H/.ssh/config" && HOME="$H" sh ssh/install.sh >/dev/null && test "$(grep -ci '^include ~/.ssh/config\.d' "$H/.ssh/config")" = 1` 退出 0，且空 HOME 分支 `H=$(mktemp -d) && HOME="$H" sh ssh/install.sh >/dev/null && test "$(stat -c %a "$H/.ssh/config")" = 600` 退出 0
- [ ] 1.3 按 code-design ①T7、③3.5 在根 `install.sh` 的 zsh 模块调用之后接入 ssh 模块；范围：install.sh；验证：`sh -n install.sh` 退出 0，且 `grep -cFx 'sh $BASEDIR/ssh/install.sh' install.sh` = 1，且 `awk '/sh \$BASEDIR\/zsh\/install.sh/{a=NR} /sh \$BASEDIR\/ssh\/install.sh/{b=NR} /sh \$BASEDIR\/dsh\/install.sh/{c=NR} END{exit !(a>0 && b>a && c>b)}' install.sh` 退出 0

## 2. 只读别名与 tailscaled 启用

- [ ] 2.1 按 code-design ①T4、③3.3 新建 `zsh/custom/net.zsh`（仅在 tailscale 存在时定义 ts / tsp / tsi，不含写操作别名）；范围：zsh/custom/net.zsh；验证：`zsh -n zsh/custom/net.zsh` 退出 0，且 `tmp=$(mktemp -d) && printf '#!/bin/sh\n' > "$tmp/tailscale" && chmod +x "$tmp/tailscale" && PATH="$tmp:$PATH" zsh -ic 'alias ts tsp tsi' 2>/dev/null | tr -d '\r' | grep -cE "^(ts='tailscale status'|tsp='tailscale ping'|tsi='tailscale ip -4')$"` = 3，且 `zsh -ic 'alias tsup' >/dev/null 2>&1` 退出非 0，且 `grep -q 'commands\[tailscale\]' zsh/custom/net.zsh` 退出 0
- [ ] 2.2 按 code-design ①T5、③3.4 新建 `system/linux/tailscale.sh`（仅 Arch 经 tool.sh 安装并启用 tailscaled，不执行 tailscale up，提示带 --hostname 的入网命令）；范围：system/linux/tailscale.sh；验证：`sh -n system/linux/tailscale.sh` 退出 0，且 `grep -cE 'command -v pacman|systemctl enable --now tailscaled|--hostname=' system/linux/tailscale.sh` ≥ 3，且 `grep 'tailscale up' system/linux/tailscale.sh | grep -vcE '^\s*(#|echo)'` = 0
- [ ] 2.3 按 code-design ①T6、③3.4 在 `system/linux/install.sh` 的自愈段之后、Done 之前接入 tailscale 启用；范围：system/linux/install.sh；验证：`sh -n system/linux/install.sh` 退出 0，且 `grep -cF 'sh "$BASEDIR/tailscale.sh"' system/linux/install.sh` = 1，且 `awk '/tailscale\.sh/{a=NR} /Done/{d=NR} END{exit !(a>0 && d>a)}' system/linux/install.sh` 退出 0

## 3. dotfiles 文档

- [ ] 3.1 按 code-design ①T3、③3.6 新建接入手册 `ssh/README.md`（九章：设备矩阵、安装、密钥约定、入网与回填、各平台步骤含 WSL 常驻保障、RustDesk 直连、mihomo 共存、可选项、验证与降级路）；范围：ssh/README.md；验证：`for k in 'Include ~/.ssh/config.d/*.conf' 'tailscale up --accept-dns=false' '--hostname=' 'tailscale ip -4' 'systemctl enable --now tailscaled' 'id_ed25519' '21118' '100.64.0.0/10' 'instanceIdleTimeout' 'vmIdleTimeout' 'Use Tailscale DNS' 'OpenSSH Server' 'home-win-frp' 'home-win-cf' '密钥过期' 'Wayland' '7897' '子网路由'; do grep -qF -- "$k" ssh/README.md || exit 1; done` 退出 0，且 `test "$(wc -l < ssh/README.md)" -gt 40`
- [ ] 3.2 按 code-design ①T8 在 `CLAUDE.md` 的 Repository Structure 增补 ssh/、system/linux/tailscale.sh、zsh/custom/net.zsh 三条（不改既有条目）；范围：CLAUDE.md；验证：`grep -q 'ssh/' CLAUDE.md && grep -q 'net.zsh' CLAUDE.md && grep -q 'tailscale.sh' CLAUDE.md` 退出 0，且 `git diff --check -- CLAUDE.md` 无输出
- [ ] 3.3 按 code-design ①T9 在 `README.md` 增补本次三个模块条目（不展开其它模块）；范围：README.md；验证：`grep -q 'ssh/' README.md && grep -q 'net.zsh' README.md && grep -q 'tailscale.sh' README.md` 退出 0，且 `test "$(wc -l < README.md)" -gt 1`，且 `git diff --check -- README.md` 无输出

## 4. 公司 Arch 入网与首验

- [ ] 4.1 宿主操作（用户执行，依据 code-design ①T1/T2/T5/T7 与 ③3.6）：在公司机执行 `sh ssh/install.sh` 与 `sh system/linux/tailscale.sh`，再以 `--hostname=company-arch` 入网完成浏览器认证，并在管理台关闭该节点的密钥过期；范围：无；验证：`systemctl is-enabled tailscaled` 输出 enabled，且 `systemctl is-active tailscaled` 输出 active，且 `tailscale status | grep -qw company-arch` 退出 0，且 `tailscale ip -4 | grep -Eq '^100\.'` 退出 0，且 `test "$(grep -cFx 'Include ~/.ssh/config.d/*.conf' ~/.ssh/config)" = 1`，且 `readlink -f ~/.ssh/config.d/tailnet.conf` 输出 /home/xuqinqin/develop/dotfiles/ssh/tailnet.conf，且 `test "$(grep -cE '^[Hh][Oo][Ss][Tt] ' ~/.ssh/config)" = 6`

## 5. 家里 Windows 入网与被控配置

- [ ] 5.1 宿主操作（用户执行，依据 code-design ③3.6 第五、六章）：家里 Windows 安装官方客户端入网，设备名设为 home-win 并关闭 Use Tailscale DNS，RustDesk 启用直接 IP 访问、设置固定密码并把 IP 白名单设为 100.64.0.0/10；范围：无；验证：在公司机执行 `tailscale status | grep -qw home-win` 退出 0

## 6. 家里 WSL 常驻保障、入网与 sshd

- [ ] 6.1 宿主操作（用户执行，依据 code-design ③3.6 第 5.3 节）：写入 .wslconfig 的 vmIdleTimeout=-1 与 instanceIdleTimeout=-1 并重启 WSL，创建开机/登录时拉起 WSL 的计划任务，WSL 内启用 systemd、安装 tailscale、启用 tailscaled 与 sshd、以 --hostname=home-wsl 入网、执行 sh ssh/install.sh，分发公司机公钥，并在管理台关闭该节点的密钥过期；范围：无；验证：在公司机执行 `tailscale status | grep -qw home-wsl` 退出 0，且 `tailscale ping -c 3 home-wsl` 退出 0

## 7. 其余设备入网

- [ ] 7.1 宿主操作（用户执行，依据 code-design ③3.6 第 5.4–5.6 节）：company-win、macbook-arch、macbook-macos、iPhone 依次安装客户端入网（设备名设为对应别名并关闭 Use Tailscale DNS），各被控端完成 RustDesk 直连配置；范围：无；验证：在公司机执行 `tailscale status | grep -qw company-win` 退出 0，且 `tailscale status | grep -qw macbook-arch || tailscale status | grep -qw macbook-macos` 退出 0，且 `tailscale status | grep -qi iphone` 退出 0

## 8. 回填 100.x 与用户名

- [ ] 8.1 按 code-design ①T2、③3.6 第四章，把六个节点的 tailscale ip -4 写入 `ssh/tailnet.conf` 对应 Host 块，按各设备实际用户名回填两处占位并核对 home-wsl，提交后由其它 Arch 机器拉取；范围：ssh/tailnet.conf；验证：`! grep -Eq 'HostName 100\.x\.x\.x|^  User CHANGE_ME_' ssh/tailnet.conf` 退出 0，且 home-win home-wsl company-arch company-win macbook-arch macbook-macos 六个别名逐一满足 `ssh -G -F ssh/tailnet.conf <别名> | grep -Eq '^hostname 100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.'`，且 `grep '^  HostName ' ssh/tailnet.conf | sort -u | wc -l` = 6

## 9. 验收与 delta 一致性

- [ ] 9.1 dotfiles 静态与脚本验收（覆盖 code-design ①T1/T2/T4/T5/T6/T7）；范围：无；验证：`sh -n ssh/install.sh install.sh system/linux/install.sh system/linux/tailscale.sh` 退出 0，且 `zsh -n zsh/custom/net.zsh` 退出 0，且任务 1.2 的隔离 HOME 全套断言（正例、幂等、三类负例、空 HOME）复跑通过，且 home-win home-wsl company-arch company-win macbook-arch macbook-macos 六个别名逐一满足 `ssh -G -F ssh/tailnet.conf <别名> >/dev/null`，且 `systemctl is-enabled tailscaled` 输出 enabled
- [ ] 9.2 文档与 spec delta 一致性（覆盖 code-design ①T3/T8/T9）；范围：无；验证：任务 3.1 的关键词断言复跑通过，且 `grep -q 'ssh/' CLAUDE.md && grep -q 'net.zsh' CLAUDE.md && grep -q 'tailscale.sh' CLAUDE.md && grep -q 'ssh/' README.md && grep -q 'net.zsh' README.md && grep -q 'tailscale.sh' README.md` 退出 0，且 `openspec validate device-mesh --strict` 退出 0 且无 error 与 warning，且 `grep -c '^### Requirement: ' openspec/changes/device-mesh/specs/device-mesh/spec.md` = 6，且 `git diff --check` 无输出
- [ ] 9.3 端到端与回归（覆盖 code-design ①T1/T2/T3）；范围：无；验证：在公司机执行 `for n in company-arch home-win home-wsl; do tailscale status | grep -qw "$n" || exit 1; done; tailscale status | grep -qw macbook-arch || tailscale status | grep -qw macbook-macos` 退出 0，且 `tailscale ping -c 3 home-win >/dev/null && tailscale ping -c 3 home-wsl >/dev/null` 退出 0，且 `ssh -o BatchMode=yes -o ConnectTimeout=8 home-wsl true && ssh -o BatchMode=yes -o ConnectTimeout=8 home-win true` 退出 0（company-win 未启用 OpenSSH Server、macbook 未启动的一侧记为豁免），且关闭全部 WSL 终端 5 分钟后与 Windows 重启后 `tailscale ping -c 3 home-wsl` 均退出 0，且 `timeout 3 bash -c "</dev/tcp/$(ssh -G home-win | awk '/^hostname /{print $2}')/21118"` 退出 0，且用户完成公司机控 home-win 与 iPhone 控 home-win 各一次 RustDesk 直连并在回执记录结果，且 `curl -x http://127.0.0.1:7897 -I https://www.google.com` 仍返回 2xx 或 3xx，且 `ssh -o BatchMode=yes home-win-cf true` 退出 0
