#!/usr/bin/env bash
set -Eeuo pipefail
APP_DIR="/opt/oni-game"
DATA_DIR="/var/lib/oni-game"
SERVICE="oni-game"
BACKUP="$(readlink -f /root/oni-upgrade-latest 2>/dev/null || true)"
if [[ "${EUID}" -ne 0 ]]; then echo "请使用 root 执行：bash rollback.sh"; exit 1; fi
[[ -n "$BACKUP" && -d "$BACKUP" ]] || { echo "找不到升级前备份。"; exit 1; }
for f in app.cjs index.html state.db; do [[ -f "$BACKUP/$f" ]] || { echo "备份缺少 $f，停止回滚。"; exit 1; }; done
echo "将回滚到：$BACKUP"
systemctl stop "$SERVICE"
cp -a "$BACKUP/app.cjs" "$APP_DIR/app.cjs"
cp -a "$BACKUP/index.html" "$APP_DIR/index.html"
cp -a "$BACKUP/state.db" "$DATA_DIR/state.db"
rm -f "$DATA_DIR/state.db-wal" "$DATA_DIR/state.db-shm"
chown oniweb:oniweb "$DATA_DIR/state.db" || true
chmod 600 "$DATA_DIR/state.db" || true
systemctl start "$SERVICE"
sleep 3
systemctl is-active "$SERVICE"
curl -sS -o /dev/null -w 'HTTP %{http_code}\n' --max-time 8 http://127.0.0.1:3172/play/
echo "回滚完成。"
