#!/usr/bin/env bash
# Make a copy of everything now. This happens by itself every day, too. The game may be running.
. "$(dirname "$0")/common.sh"; cd "$APP" || exit 1
node build/server.mjs --backup && [ -d "$HOME/storage/downloads" ] && say "You will find the copy in Downloads, in the folder BoAndBa."; linger
