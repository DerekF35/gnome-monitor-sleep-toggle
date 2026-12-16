# gnome-monitor-sleep-toggle

A lightweight GNOME Shell extension that adds a single-click button to the top bar to put all monitors to sleep (black) without locking the session.

## How It Works

Clicking the monitor icon in the top-right panel waits 500 ms (to avoid mouse-release jitter) and sets `org.gnome.Mutter.DisplayConfig.PowerSaveMode` to `3` (`OFF`). It registers a Mutter `IdleMonitor` user-active watch so any mouse movement or keyboard input wakes the displays back to `0` (`ON`).

## Requirements

- GNOME Shell 50+ (tested on Ubuntu 26.04 LTS / Wayland)

## Installation

### Option 1: Install script

```bash
./install.sh
```

### Option 2: Manual install

```bash
EXT_DIR="$HOME/.local/share/gnome-shell/extensions/gnome-monitor-sleep-toggle@DerekF35"
mkdir -p "$EXT_DIR"
cp extension.js metadata.json "$EXT_DIR/"
gnome-extensions enable gnome-monitor-sleep-toggle@DerekF35
```

> **Note (Wayland):** GNOME Shell on Wayland only scans newly added extension directories on login. If `gnome-extensions enable` reports that the extension does not exist, log out and log back in once, then run `gnome-extensions enable gnome-monitor-sleep-toggle@DerekF35`.
