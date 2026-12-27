#!/usr/bin/env bash
set -eu
cd -- "$(dirname -- "$0")"
if command -v node > /dev/null; then
    if [ ! -f dist/index.html ] && [ -d node_modules ]; then
        npm run build
    fi
    if [ -f dist/index.html ]; then
        exec node tools/play.mjs "$@"
    fi
fi
if [ -f release/Orlandina.html ]; then
    if command -v xdg-open >/dev/null; then
        exec xdg-open "$PWD/release/Orlandina.html"
    elif command -v open >/dev/null; then
        exec open "$PWD/release/Orlandina.html"
    fi
fi
printf '%s\n' 'Откройте файл release/Orlandina.html или соберите игру с помощью npm ci и npm run release.'
