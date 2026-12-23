#!/usr/bin/env bash
# Start the game, open it on this tablet, and keep it going until it is stopped on purpose.
. "$(dirname "$0")/common.sh"; cd "$APP" || { say "I can’t find the game. Please run the installing line again."; linger; exit 1; }
if running; then say "The game is already running."; have termux-open-url && termux-open-url "$HERE"; exit 0; fi
rm -f "$STOPPED"; have termux-wake-lock && termux-wake-lock
( for _ in $(seq 60); do sleep 0.5; if running; then have termux-open-url && termux-open-url "$HERE"; break; fi; done ) &
fast=0
while :; do
  t0=$(date +%s); node build/server.mjs; code=$?
  [ -e "$STOPPED" ] && break
  case $code in 0) break ;; 3) break ;; 4) say "The game’s database would not open. Nothing has been deleted. See “If something goes wrong” in TABLET-SERVER.md."; linger; break ;; esac
  # Android sometimes closes programs by itself. Everything is saved, so simply start again. Give up if it keeps closing straight away.
  if [ $(($(date +%s) - t0)) -lt 5 ]; then fast=$((fast + 1)); else fast=0; fi
  if [ "$fast" -ge 5 ]; then say "The game keeps closing. Please restart the tablet and try again."; linger; break; fi
  say "The game was closed by the tablet. Starting it again…"; sleep 2
done
rm -f "$STOPPED"; have termux-wake-unlock && termux-wake-unlock
say "The game is switched off. Everything is saved."
