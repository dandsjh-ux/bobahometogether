#!/usr/bin/env bash
# Save everything and switch the game off.
. "$(dirname "$0")/common.sh"
if ! running && ! pgrep -f 'build/server\.mjs' >/dev/null 2>&1; then say "The game is already off."; sleep 2; exit 0; fi
say "Saving and switching off…"; if halt; then say "Done. Everything is saved, and the game is off."; else say "It would not close. Please swipe Termux away, or restart the tablet. Your game is safe."; linger; fi
have termux-wake-unlock && termux-wake-unlock; sleep 2
