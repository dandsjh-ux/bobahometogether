# Shared by the other scripts in this folder. Made for Termux on an Android tablet.
APP="${BOBA_APP:-$HOME/bobahome}"; DATA="${DATA_DIR:-$HOME/bobahome-data}"; PORT="${PORT:-8830}"; HERE="http://localhost:$PORT"; STOPPED="$DATA/.stop"
mkdir -p "$DATA"
say() { printf '\n  %s\n' "$*"; }
running() { curl -fs -m 2 "$HERE/healthz" >/dev/null 2>&1; }
have() { command -v "$1" >/dev/null 2>&1; }
linger() { [ -t 0 ] || return 0; printf '\n  Press Enter to close this window. '; read -r _; }
# Ask the game to save and close. If it does not answer within 25 seconds, close it anyway: the database is safe either way.
halt() {
  touch "$STOPPED"; pkill -TERM -f 'build/server\.mjs' 2>/dev/null; local n=0
  while pgrep -f 'build/server\.mjs' >/dev/null 2>&1; do n=$((n + 1)); [ "$n" -ge 25 ] && pkill -KILL -f 'build/server\.mjs'; [ "$n" -ge 28 ] && return 1; sleep 1; done; return 0
}
