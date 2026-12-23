#!/usr/bin/env bash
# Fetch the newest version of the game. Your home is kept in another folder, and is not touched.
. "$(dirname "$0")/common.sh"; cd "$APP" || exit 1
say "Looking for a newer version…"; if ! git fetch -q --depth 1 origin main; then say "I can’t reach the internet just now. The game you have still works."; linger; exit 1; fi
if [ "$(git rev-parse HEAD)" = "$(git rev-parse FETCH_HEAD)" ]; then say "You already have the newest version."; sleep 2; exit 0; fi
on=0; if running; then on=1; node build/server.mjs --backup >/dev/null 2>&1; say "Switching the game off for a moment…"; halt || { say "The game would not close, so nothing was changed."; linger; exit 1; }; fi
git reset -q --hard FETCH_HEAD && say "You have the newest version now."; [ "$on" = 1 ] && exec bash "$APP/tablet/start.sh"; linger
