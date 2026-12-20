#!/usr/bin/env bash
# Installs or updates ABYSS as a service that starts on boot. Run: sudo ./install.sh   (other port: sudo PORT=9000 ./install.sh)
set -euo pipefail
[ "$EUID" -eq 0 ] || { echo "Run it with sudo: sudo ./install.sh"; exit 1; }
PORT="${PORT:-8080}"; HERE="$(cd "$(dirname "$0")" && pwd)"
NODE="$(command -v node || true)"
if [ -z "$NODE" ]; then
  if command -v apt-get >/dev/null; then
    echo "Node.js isn't installed yet, installing it..."
    apt-get update -q || echo "(apt-get update reported errors, usually a broken extra repository. Trying the install anyway.)"
    apt-get install -y -q nodejs || { echo "Couldn't install Node.js. Try: sudo apt install nodejs, then run this again."; exit 1; }
    NODE="$(command -v node)"
  else echo "Install Node.js 18 or newer first, then run this again."; exit 1; fi
fi
[ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -ge 18 ] || { echo "Node $("$NODE" -v) is too old, 18 or newer is needed."; exit 1; }
case "$NODE" in /home/*|/root/*) echo "Node is inside a home folder ($NODE), where the service can't reach it. Install it system-wide (for example: sudo apt install nodejs)."; exit 1;; esac
mkdir -p /opt/abyss && cp -r "$HERE"/{server.js,index.html,package.json,node_modules} /opt/abyss/ && chmod -R a+rX /opt/abyss
cat > /etc/systemd/system/abyss.service <<UNIT
[Unit]
Description=ABYSS family game server
After=network-online.target
Wants=network-online.target

[Service]
ExecStart=$NODE /opt/abyss/server.js
Environment=PORT=$PORT ROUND=180
DynamicUser=yes
Restart=always
RestartSec=2

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable abyss && systemctl restart abyss && sleep 1
systemctl --no-pager --lines=3 status abyss
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then echo; echo "The firewall is on. To let phones in: sudo ufw allow $PORT/tcp"; fi
