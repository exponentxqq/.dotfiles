#!/bin/bash
# waybar 磁盘占用模块 (custom/disk): 聚合所有真实分区, interval 30s 轮询
# text: 状态栏紧凑百分比 (/ 与 /home 等主要分区并排; 无独立 /home 分区的机器自动只显示 /)
# tooltip: 全部分区明细表 (含 /efi 等引导分区, 标注「引导」)
# class: 监控分区最高使用率 >=80% warning / >=90% critical
# 点击状态栏打开 btop (见 waybar config 的 on-click)
# 图标用 \uXXXX 转义输出, 避免私有区字符丢失

text=""
tooltip=""
max=0

# 伪文件系统过滤后读全量分区 (保留 vfat, 供 tooltip 完整列出引导分区)
while read -r dev fs size used avail pcent mnt; do
    pct=${pcent%'%'}
    if [ "$fs" = vfat ] || [ "${mnt#/boot}" != "$mnt" ]; then
        # 引导分区: 只进 tooltip, 不占状态栏也不触发告警
        tooltip+='\n'"$(printf '%-15s %-6s %10s  %5s  %3s%%  %s (引导)' "$dev" "$fs" "$used/$size" "$avail" "$pct" "$mnt")"
    else
        case "$mnt" in
            /home) icon='\uf015' ;;
            *)     icon='\uf0c7' ;;
        esac
        text+="$icon $pct%  "
        tooltip+='\n'"$(printf '%-15s %-6s %10s  %5s  %3s%%  %s' "$dev" "$fs" "$used/$size" "$avail" "$pct" "$mnt")"
        if [ "$pct" -gt "$max" ]; then max=$pct; fi
    fi
done < <(df -h --output=source,fstype,size,used,avail,pcent,target \
            -x tmpfs -x devtmpfs -x efivarfs -x squashfs -x overlay -x iso9660 2>/dev/null |
         tail -n +2)

class=""
if [ "$max" -ge 90 ]; then
    class=',"class":"critical"'
elif [ "$max" -ge 80 ]; then
    class=',"class":"warning"'
fi

printf '{"text":"%s","tooltip":"文件系统          类型      已用/总量    可用   使用率  挂载点%s"%s}\n' \
    "${text%  }" "$tooltip" "$class"
