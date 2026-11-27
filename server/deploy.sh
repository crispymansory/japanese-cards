#!/bin/sh
# Выкладка на сервер Югэн (193.233.249.59): копирует приложение в /opt/japanese-cards,
# пересобирает и перезапускает только свой контейнер. Запускать из корня репозитория:
#   sh server/deploy.sh
# Ничего не трогает в /opt/yugen и чужих конфигах, не делает prune, не перезаписывает nginx-конфиг
# после первой установки (certbot дописывает в него HTTPS).
set -eu
HOST="${CARDS_HOST:-root@193.233.249.59}"
SSH="ssh -o BatchMode=yes -i ${CARDS_KEY:-$HOME/.ssh/id_ed25519} $HOST"
cd "$(dirname "$0")/.."
tar -czf - index.html style.css app.js srs.js merge.js quiz.js sync.js sw.js data.json manifest.json fonts icons server \
  | $SSH 'set -e; mkdir -p /opt/japanese-cards.new && tar -xzf - -C /opt/japanese-cards.new &&
    rm -rf /opt/japanese-cards.prev && { [ -d /opt/japanese-cards ] && mv /opt/japanese-cards /opt/japanese-cards.prev || true; } &&
    mv /opt/japanese-cards.new /opt/japanese-cards'
$SSH 'set -e; cd /opt/japanese-cards/server
  docker compose up -d --build --wait
  install -m 755 japanese-cards-backup /usr/local/sbin/japanese-cards-backup
  [ -f /etc/cron.d/japanese-cards-backup ] || echo "5 4 * * * root /usr/local/sbin/japanese-cards-backup" > /etc/cron.d/japanese-cards-backup
  if [ ! -f /etc/nginx/sites-available/cards.yugen.school.conf ]; then
    cp nginx/cards.yugen.school.conf /etc/nginx/sites-available/cards.yugen.school.conf
    ln -sf /etc/nginx/sites-available/cards.yugen.school.conf /etc/nginx/sites-enabled/cards.yugen.school.conf
    nginx -t && systemctl reload nginx
  fi
  curl -fsS http://127.0.0.1:3300/api/health && echo " deployed"'
