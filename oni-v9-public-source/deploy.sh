#!/usr/bin/env bash
set -Eeuo pipefail
APP_DIR="/opt/oni-game"
DATA_DIR="/var/lib/oni-game"
SERVICE="oni-game"
PACKAGE_DIR="$(cd "$(dirname "$0")" && pwd)"

if [[ "${EUID}" -ne 0 ]]; then
  echo "请使用 root 执行：bash deploy.sh"
  exit 1
fi
for f in app.cjs index.html index.inline.js; do
  [[ -f "$PACKAGE_DIR/$f" ]] || { echo "缺少升级文件：$f"; exit 1; }
done
[[ -f "$APP_DIR/app.cjs" && -f "$APP_DIR/index.html" ]] || { echo "找不到现有程序文件，停止部署。"; exit 1; }
[[ -f "$DATA_DIR/state.db" ]] || { echo "找不到数据库，停止部署。"; exit 1; }
runuser -u oniweb -- test -r "$DATA_DIR/amap.key" || { echo "缺少 $DATA_DIR/amap.key；请先确认高德 Web 服务 Key 配置。未修改线上文件。"; exit 1; }
node --check "$PACKAGE_DIR/app.cjs"
node --check "$PACKAGE_DIR/index.inline.js"

TS="$(date +%Y%m%d-%H%M%S)"
BACKUP="/root/oni-upgrade-backup-$TS"
mkdir -m 700 "$BACKUP"
echo "[1/6] 停止服务"
systemctl stop "$SERVICE"
echo "[2/6] 备份当前程序与数据库"
cp -a "$APP_DIR/app.cjs" "$BACKUP/app.cjs"
cp -a "$APP_DIR/index.html" "$BACKUP/index.html"
cp -a "$DATA_DIR/state.db" "$BACKUP/state.db"
for f in "$DATA_DIR/state.db-wal" "$DATA_DIR/state.db-shm"; do
  [[ ! -f "$f" ]] || cp -a "$f" "$BACKUP/"
done
ln -sfn "$BACKUP" /root/oni-upgrade-latest

restore_on_failure() {
  echo "[回滚] 部署未通过健康检查，恢复原版本"
  systemctl stop "$SERVICE" || true
  cp -a "$BACKUP/app.cjs" "$APP_DIR/app.cjs"
  cp -a "$BACKUP/index.html" "$APP_DIR/index.html"
  cp -a "$BACKUP/state.db" "$DATA_DIR/state.db"
  rm -f "$DATA_DIR/state.db-wal" "$DATA_DIR/state.db-shm"
  chown oniweb:oniweb "$DATA_DIR/state.db" || true
  chmod 600 "$DATA_DIR/state.db" || true
  systemctl start "$SERVICE" || true
}
trap 'restore_on_failure' ERR
echo "[3/6] 安装后端与前端"
install -o root -g root -m 0644 "$PACKAGE_DIR/app.cjs" "$APP_DIR/app.cjs"
install -o root -g root -m 0644 "$PACKAGE_DIR/index.html" "$APP_DIR/index.html"
echo "[4/6] 启动服务"
systemctl start "$SERVICE"
sleep 3
echo "[5/6] 健康检查"
systemctl is-active --quiet "$SERVICE"
HTTP="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 8 http://127.0.0.1:3172/play/)"
[[ "$HTTP" == "200" ]] || { echo "本机 HTTP 状态异常：$HTTP"; false; }
echo "[6/6] 部署完成"
trap - ERR
echo "服务状态：$(systemctl is-active "$SERVICE")"
echo "本机网页：HTTP $HTTP"
echo "备份位置：$BACKUP"
echo "回滚命令：bash \"$PACKAGE_DIR/rollback.sh\""
