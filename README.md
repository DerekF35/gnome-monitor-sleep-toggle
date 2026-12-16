# gnome-monitor-sleep-toggle

A lightweight GNOME Shell extension that adds a single-click button to the top bar to put all monitors to sleep.

## Sleep Modes (Configurable)

Open extension preferences via the GNOME Extensions app or:

```bash
gnome-extensions prefs gnome-monitor-sleep-toggle@DerekF35
```

1. **GNOME Idle / ScreenSaver (Default):** Calls `org.gnome.ScreenSaver.SetActive(true)` to trigger GNOME's native idle-blank pipeline (locks only if Screen Lock is enabled in GNOME Settings).
2. **Instant Monitor Off (DPMS):** Sets `org.gnome.Mutter.DisplayConfig.PowerSaveMode` to `3` (`OFF`) immediately without locking or marking you idle, and wakes displays back to `0` (`ON`) on mouse/keyboard input.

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
mkdir -p "$EXT_DIR/schemas"
cp extension.js metadata.json prefs.js "$EXT_DIR/"
cp schemas/org.gnome.shell.extensions.gnome-monitor-sleep-toggle.gschema.xml "$EXT_DIR/schemas/"
glib-compile-schemas "$EXT_DIR/schemas"
gnome-extensions enable gnome-monitor-sleep-toggle@DerekF35
```

> **Note (Wayland):** GNOME Shell on Wayland only scans newly added extension directories on login. If `gnome-extensions enable` reports that the extension does not exist, log out and log back in once, then run `gnome-extensions enable gnome-monitor-sleep-toggle@DerekF35`.
