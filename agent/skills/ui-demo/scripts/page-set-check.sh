#!/usr/bin/env bash
# page-set-check.sh — ui-demo 页套集级静态断言
# 调用：bash agent/skills/ui-demo/scripts/page-set-check.sh demos/<slug>
# 逐行 fail-closed：NOINDEX/NONHTML/SIZE/BAR/DEAD/LINKOUT/ANCHOR/ORPHAN/TOKEN；
# 成功：OK <n> pages（n = 非 index 的 HTML 页数，与入口「共 N 页」的 N 一致）。
# 只读页套目录、不写 demos/；set -u 不 set -e（收集全部违规）；临时文件 mktemp -d + trap。
set -u

if [ "$#" -ne 1 ]; then
  echo "usage: page-set-check.sh <set-dir>" >&2
  exit 2
fi

root=$(realpath -m "$1")
idx=$root/index.html
slug=${root##*/}
fail=0

if [ ! -f "$idx" ]; then
  echo "NOINDEX $root"
  exit 1
fi

tmp=$(mktemp -d) || exit 2
trap 'rm -rf "$tmp"' EXIT

bad() { fail=1; }
rel() { printf '%s' "${1#"$root"/}"; }
sha() { printf '%s' "$1" | sha256sum | cut -c1-12; }

# href/src 双引号值；入口另取 <option value>。
links() {
  grep -oE '(href|src)="[^"]+"' "$1" | sed 's/^[^=]*="//; s/"$//'
  if [ "$1" = "$idx" ]; then
    grep -oE 'option value="[^"]+"' "$1" | sed 's/^option value="//; s/"$//'
  fi
}

# 提取文件的 id 值，用于锚点断言。
ids() { grep -oE '(^|[[:space:]<>])id="[^"]*"' "$1" | sed 's/.*id="//; s/"$//'; }

find "$root" -type f -name '*.html' | sort >"$tmp/html"
find "$root" -type f ! -name '*.html' | sort >"$tmp/nonhtml"

while IFS= read -r f; do
  echo "NONHTML $(rel "$f")"
  bad
done <"$tmp/nonhtml"

while IFS= read -r f; do
  n=$(wc -c <"$f")
  if [ "$n" -gt 100000 ]; then
    echo "SIZE $(rel "$f") $n"
    bad
  fi
done <"$tmp/html"

pages=$(( $(wc -l <"$tmp/html") - 1 ))
entry_n=$(grep -oE '共 [0-9]+ 页' "$idx" | head -n1 | grep -oE '[0-9]+')
if [ -z "$entry_n" ] || [ "$entry_n" -ne "$pages" ]; then
  echo "BAR index.html"
  bad
fi

while IFS= read -r f; do
  r=$(rel "$f")
  if ! grep -qF '界面演示，非最终实现' "$f"; then
    echo "BAR $r"
    bad
  fi
  if ! grep -qF "$slug" "$f"; then
    echo "BAR $r"
    bad
  fi
  if [ "$f" != "$idx" ] && ! grep -qE '（[0-9]+/[0-9]+）' "$f"; then
    echo "BAR $r"
    bad
  fi
done <"$tmp/html"

: >"$tmp/targets"
while IFS= read -r f; do
  r=$(rel "$f")
  while IFS= read -r u; do
    case "$u" in
      http:*|https:*|mailto:*|javascript:*|data:*) continue ;;
    esac
    url=$u
    frag=
    case "$u" in
      *'#'*) url=${u%%#*}; frag=${u#*#} ;;
    esac
    if [ -z "$url" ]; then
      [ -n "$frag" ] || continue
      res=$f
    else
      case "$url" in
        file:*|/*)
          echo "LINKOUT $r -> $u"
          bad
          continue
          ;;
      esac
      res=$(realpath -m "$(dirname "$f")/$url")
      case "$res" in
        "$root"/*) ;;
        *)
          echo "LINKOUT $r -> $u"
          bad
          continue
          ;;
      esac
      if [ ! -f "$res" ]; then
        echo "DEAD $r -> $u"
        bad
        continue
      fi
      if [ "$f" = "$idx" ]; then
        printf '%s\n' "$res" >>"$tmp/targets"
      fi
    fi
    [ -n "$frag" ] || continue
    if ! ids "$res" | grep -qxF "$frag"; then
      echo "ANCHOR $r -> $(rel "$res")#$frag"
      bad
    fi
  done < <(links "$f")
done <"$tmp/html"

while IFS= read -r f; do
  [ "$f" = "$idx" ] && continue
  if ! grep -qxF "$f" "$tmp/targets"; then
    echo "ORPHAN $(rel "$f")"
    bad
  fi
done <"$tmp/html"

base_root=$(grep -oE ':root\{[^}]*\}' "$idx" | head -n1)
if [ "$(grep -oE ':root\{[^}]*\}' "$idx" | wc -l)" -ne 1 ]; then
  echo "TOKEN index.html :root $([ -n "$base_root" ] && echo multi || echo -)"
  bad
  base_root=
fi
while IFS= read -r f; do
  [ "$f" = "$idx" ] && continue
  r=$(rel "$f")
  cnt=$(grep -oE ':root\{[^}]*\}' "$f" | wc -l)
  if [ "$cnt" -ne 1 ]; then
    echo "TOKEN $r :root $([ "$cnt" -eq 0 ] && echo - || echo multi)"
    bad
    continue
  fi
  t=$(grep -oE ':root\{[^}]*\}' "$f")
  if [ -n "$base_root" ] && [ "$t" != "$base_root" ]; then
    echo "TOKEN $r :root $(sha "$t")"
    bad
  fi
done <"$tmp/html"

is_l3=0
while IFS= read -r f; do
  if grep -qE '集档 L3|分档 L3|#dir-[a-z0-9-]+\{' "$f"; then
    is_l3=1
  fi
done <"$tmp/html"

if [ "$is_l3" -eq 1 ]; then
  ref_dir=$(grep -oE '#dir-[a-z0-9-]+\{[^}]*\}' "$idx")
  if [ -z "$ref_dir" ]; then
    while IFS= read -r f; do
      ref_dir=$(grep -oE '#dir-[a-z0-9-]+\{[^}]*\}' "$f" | head -n1)
      [ -n "$ref_dir" ] && break
    done <"$tmp/html"
  fi
  ref_sel=$(printf '%s\n' "$ref_dir" | head -n1)
  ref_sel=${ref_sel%%\{*}
  [ -n "$ref_sel" ] || ref_sel='#dir-x'
  while IFS= read -r f; do
    r=$(rel "$f")
    txt=$(grep -oE '#dir-[a-z0-9-]+\{[^}]*\}' "$f")
    if [ -z "$txt" ]; then
      echo "TOKEN $r $ref_sel -"
      bad
      continue
    fi
    if [ -n "$ref_dir" ] && [ "$txt" != "$ref_dir" ]; then
      sel=${txt%%\{*}
      echo "TOKEN $r $sel $(sha "$txt")"
      bad
    fi
  done <"$tmp/html"
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "OK $pages pages"
exit 0
