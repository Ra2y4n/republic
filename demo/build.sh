#!/bin/sh
# Bundles the engine and a plain test UI into one HTML file.
set -e
out=${1:-dist/engine-test.html}
mkdir -p "$(dirname "$out")"
{
  echo '<!doctype html><meta charset="utf-8"><title>Republic Engine Test</title>'
  echo '<meta name="claude:search" content="A plain test screen for The Republic, a turn-based political strategy game. Play twelve months: answer events, pay debts, pass policies, lobby parties and face a confidence vote.">'
  echo '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  echo '<style>:root{color-scheme:light dark;box-sizing:border-box;padding:env(safe-area-inset-top,0) 0 env(safe-area-inset-bottom,0)}body{background:Canvas;color:CanvasText;font:16px/1.5 system-ui;max-width:44rem;margin:auto;padding:1rem}button{font:inherit;margin:3px;padding:.4rem .7rem}.g{display:flex;flex-wrap:wrap;gap:1rem}.g b{display:block;font-size:1.5rem}</style><main id="app"></main><script>'
  node_modules/.bin/esbuild demo/main.ts --bundle --format=iife
  echo '</script>'
} > "$out"
