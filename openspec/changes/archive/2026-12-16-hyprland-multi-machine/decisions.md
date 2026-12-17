# decisions.md — hyprland-multi-machine 收敛留痕（串行 grill-me）

> 变更名：2026-12-16-hyprland-multi-machine｜编排：串行单线｜收敛时间：2026-12-16
> 输入：explore.md 待决节（R1/R2/R3）+ 前序对话已确认决策

## 设计树

```
[前序对话已定] 多机共用一份配置 ──┬── SDDM 不切默认会话（已定）
                                  └── i3 保留回退（已定）
R1 机器检测机制（用户决策）── R1a lua io 可用性（事实，执行期首验）
                          └── R1b 兜底链顺序（本轮收敛）
R2 waybar battery 桌面机显示（本轮收敛）── 派生：冒烟观察任务（非决策）
R3 hypridle 桌面机挂起（本轮收敛）── 结论：hypridle.conf 不触达
```

## 轮次记录

### 第 1 轮（唯一一轮，前沿 = R1b / R2 / R3，3 问）

| # | 问题 | 答复 | 裁定 | 依据 |
|---|---|---|---|---|
| Q1 | R1 机器检测兜底链 | **A→B→C 链式兜底**（接受推荐） | lua `io.open` 读 DMI 为首选检测；io 不可用 → install.sh 生成 `~/.config/hypr/machine.lua`（纯数据）由主配置 dofile 加载；两者均不可用 → 上浮用户重议（选项含 install.sh 直接改写主配置生成部署态，牺牲一份配置纯净性） | awesome-wm 完整 lua 运行时先例使 A 大概率成立；B 兜底成本低；先简后繁 |
| Q2 | R2 waybar battery 桌面机显示 | **实测后再定**（接受推荐） | 不预先改 config.jsonc；执行期冒烟观察 battery 模块在无电池机上的实际显示，可接受则零改动，显示不佳（NO BAT 等）再按机器处理（方式届时定） | 避免为未知问题引入双份配置；waybar 新版可能自动隐藏 |
| Q3 | R3 hypridle 30min 挂起桌面机启用 | **保持禁用**（接受推荐） | 两机一致均不自动挂起；`hypridle.conf` **不触达**；挂起需要时手动 systemctl suspend | 桌面机 6min 息屏已够省电；为小收益引入静态 conf 的机器分叉（不支持条件）不值 |

## 收敛结论汇总

1. 机器检测：A（lua io 读 DMI）→ B（install.sh 生成 machine.lua + dofile）→ C（上浮重议），执行期任务组首验 A
2. waybar battery：冒烟实测后定，配置文件暂不预改
3. hypridle：保持禁用，不触达
4. （前序对话已定）多机共用一份配置；SDDM 默认会话不变；i3 保留回退；不删改 MacBook T1 文档；不动 i3/

## 前沿状态

第 1 轮后前沿为空（R2 派生项为执行期观察任务、非用户决策；R1a 为事实验证项、非用户决策）——**收敛结束**，无静默假设项。
