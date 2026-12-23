#!/usr/bin/env bash
# Sets everything up on an Android tablet, inside Termux. Safe to run again at any time: it never touches a saved game.
#   bash -c "$(curl -fsSL https://raw.githubusercontent.com/dandsjh-ux/bobahometogether/main/tablet/install.sh)"
set -u; REPO="${BOBA_REPO:-https://github.com/dandsjh-ux/bobahometogether.git}"; APP="$HOME/bobahome"; P="${PREFIX:-/data/data/com.termux/files/usr}"; BASH_AT="$P/bin/bash"
say() { printf '\n  %s\n' "$*"; }; stop() { say "$*"; exit 1; }
command -v pkg >/dev/null || stop "This is meant for the app Termux on an Android tablet."
say "1 of 4   Installing two little helpers. This takes a few minutes…"
O="-y -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold"; export DEBIAN_FRONTEND=noninteractive
pkg update -y </dev/null; pkg upgrade $O </dev/null; pkg install $O nodejs-lts git curl procps </dev/null || stop "That did not work. Is the tablet online? Please paste the line once more."
node -e 'import("node:sqlite").catch(() => process.exit(1))' 2>/dev/null || stop "This Termux is too old. Please install Termux from F-Droid, and remove the one from the Play Store."
say "2 of 4   Fetching the game…"
if [ -d "$APP/.git" ]; then git -C "$APP" fetch -q --depth 1 origin main && git -C "$APP" reset -q --hard FETCH_HEAD || stop "I could not reach GitHub. Please try again in a moment."; else git clone -q --depth 1 "$REPO" "$APP" || stop "I could not fetch the game. Please try again in a moment."; fi
say "3 of 4   Making the buttons…"
mkdir -p "$HOME/.shortcuts" "$HOME/bobahome-data"; chmod 700 "$HOME/.shortcuts"
button() { printf '#!%s\nexec bash "$HOME/bobahome/tablet/%s.sh"\n' "$BASH_AT" "$2" > "$HOME/.shortcuts/$1"; chmod 700 "$HOME/.shortcuts/$1"; }
button 1-Start-game start; button 2-Stop-game stop; button 3-Save-a-copy copy; button 4-Update-game update; button 5-Put-back-a-copy restore
printf '#!%s\ncase "${1:-start}" in start|stop|copy|update|restore) exec bash "$HOME/bobahome/tablet/${1:-start}.sh" ;; *) echo "bobahome start, stop, copy, update or restore" ;; esac\n' "$BASH_AT" > "$P/bin/bobahome"; chmod 700 "$P/bin/bobahome"
say "4 of 4   Daily copies go to your Downloads folder. If the tablet asks about files, please say Allow."
if [ ! -d "$HOME/storage/downloads" ] && command -v termux-setup-storage >/dev/null; then termux-setup-storage </dev/null; for _ in $(seq 40); do [ -d "$HOME/storage/downloads" ] && break; sleep 1; done; fi
[ -d "$HOME/storage/downloads" ] && mkdir -p "$HOME/storage/downloads/BoAndBa" 2>/dev/null || say "(No permission for Downloads. The game still works, and keeps its copies inside Termux. To allow it later, run termux-setup-storage.)"
say "All done! To start the game, type   bobahome   and press Enter, or use the Start button on your home screen."; echo
