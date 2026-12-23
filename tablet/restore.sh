#!/usr/bin/env bash
# Go back to one of the copies. What is there now is put aside, not deleted.
. "$(dirname "$0")/common.sh"; cd "$APP" || exit 1
list=(); while IFS= read -r f; do [ -n "$f" ] && list+=("$f"); done < <(ls -1t "${BACKUP_DIR:-$HOME/storage/downloads/BoAndBa}"/bobahome-*.db "$DATA"/backups/bobahome-*.db 2>/dev/null)
if [ ${#list[@]} -eq 0 ]; then say "There are no copies yet. Copies belong in Downloads, in the folder BoAndBa."; linger; exit 1; fi
say "Which copy would you like back? The newest one is at the top."; echo; i=0; for f in "${list[@]}"; do i=$((i + 1)); case "$f" in "$DATA"/*) w="kept by the game" ;; *) w="in Downloads" ;; esac; n=$(basename "$f" .db); printf '   %2d   %s   (%s)\n' "$i" "${n#bobahome-}" "$w"; done
printf '\n  Type its number and press Enter, or just press Enter to change nothing: '; read -r n
case "$n" in '' | *[!0-9]*) say "Nothing was changed."; sleep 2; exit 0 ;; esac
if [ "$n" -lt 1 ] || [ "$n" -gt ${#list[@]} ]; then say "There is no number $n. Nothing was changed."; linger; exit 1; fi
if running; then say "Switching the game off first…"; halt || { say "The game would not close, so nothing was changed."; linger; exit 1; }; fi
node build/server.mjs --restore "${list[$((n - 1))]}" && say "Now start the game again."; linger
