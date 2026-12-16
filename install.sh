#!/usr/bin/env bash
set -euo pipefail

UUID="gnome-monitor-sleep-toggle@DerekF35"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXT_DIR="$HOME/.local/share/gnome-shell/extensions/$UUID"

mkdir -p "$EXT_DIR"
cp "$SCRIPT_DIR/extension.js" "$SCRIPT_DIR/metadata.json" "$EXT_DIR/"

if gnome-extensions enable "$UUID" 2>/dev/null; then
    echo "Installed and enabled $UUID."
else
    echo "Installed $UUID to $EXT_DIR."
    echo "On Wayland, log out and log back in once, then run:"
    echo "  gnome-extensions enable $UUID"
fi
