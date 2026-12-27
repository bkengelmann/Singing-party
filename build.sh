#!/bin/sh
# joins src/*.js into app.js
cd "$(dirname "$0")" && cat src/1-core.js src/2-audio.js src/3-player.js src/4-ui.js src/5-actions.js > app.js
