#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
dir="$HOME/Library/Application Support/Sillage"
plist="$HOME/Library/LaunchAgents/dev.sillage.collector.plist"
domain="gui/$(id -u)"
job="$domain/dev.sillage.collector"
export SILLAGE_UID="$(id -u)" SILLAGE_GID="$(id -g)"
stop_agent() {
  if launchctl print "$job" >/dev/null 2>&1; then launchctl bootout "$job"; fi
}
if [[ "$1" == stop ]]; then
  launchctl disable "$job"
  stop_agent
  docker compose stop
  exit
fi
[[ "$(docker context show)" == orbstack ]] || { echo "OrbStack requis" >&2; exit 1; }
docker info >/dev/null
if [[ -z "$(docker compose ps -q web)" ]] && lsof -nP -iTCP:4783 -sTCP:LISTEN; then
  echo "Le port 4783 est occupé." >&2
  exit 1
fi
docker compose build
mkdir -p "$dir"/{published,requests,.cache} "$HOME/Library/LaunchAgents"
stop_agent
for f in collector profile local assets catalog identity remote sync; do
  install -m 600 "src/$f.mjs" "$dir/$f.mjs"
done
if [[ -f profile.json ]]; then install -m 600 profile.json "$dir/profile.json"; fi
for f in .cache/*.json; do
  if [[ -f "$f" && ! -e "$dir/$f" ]]; then install -m 600 "$f" "$dir/$f"; fi
done
(cd "$dir" && node collector.mjs --snapshot)
cat > "$plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>Label</key><string>dev.sillage.collector</string>
<key>ProgramArguments</key><array><string>$(command -v node)</string><string>$dir/collector.mjs</string></array>
<key>WorkingDirectory</key><string>$dir</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
<key>RunAtLoad</key><true/>
<key>KeepAlive</key><true/>
<key>ThrottleInterval</key><integer>10</integer>
<key>StandardErrorPath</key><string>$dir/collector.log</string>
</dict></plist>
PLIST
plutil -lint "$plist"
launchctl enable "$job"
launchctl bootstrap "$domain" "$plist"
docker compose up -d --wait --wait-timeout 45
