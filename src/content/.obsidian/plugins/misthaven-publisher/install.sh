#!/usr/bin/env bash
# 在博客仓库根目录执行：bash src/content/.obsidian/plugins/misthaven-publisher/install.sh
# 作用：把 src/content 变成可用的 Obsidian 仓库（CJS 作用域 + 启用插件）
set -euo pipefail

# 插件目录是 <vault>/.obsidian/plugins/misthaven-publisher，向上三级才是仓库根
VAULT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
OBSIDIAN_DIR="$VAULT_DIR/.obsidian"

mkdir -p "$OBSIDIAN_DIR"

if [ ! -f "$OBSIDIAN_DIR/package.json" ]; then
  printf '{"type":"commonjs"}\n' > "$OBSIDIAN_DIR/package.json"
  echo "已写入 $OBSIDIAN_DIR/package.json"
fi

COMMUNITY="$OBSIDIAN_DIR/community-plugins.json"
if [ ! -f "$COMMUNITY" ]; then
  printf '["misthaven-publisher"]\n' > "$COMMUNITY"
  echo "已创建 $COMMUNITY"
elif ! grep -q "misthaven-publisher" "$COMMUNITY"; then
  node -e '
    const fs = require("fs");
    const file = process.argv[1];
    const list = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!list.includes("misthaven-publisher")) list.push("misthaven-publisher");
    fs.writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
  ' "$COMMUNITY"
  echo "已把插件加入 $COMMUNITY"
else
  echo "插件已在 $COMMUNITY 中"
fi

cat <<'MSG'

完成。下一步：
  1. Obsidian → 打开文件夹作为仓库 → 选择 src/content
  2. 设置 → 第三方插件 → 关闭安全模式 → 启用「Misthaven 发布」
  3. 检查插件设置里的「博客仓库路径」是否为博客根目录
MSG
