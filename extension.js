import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

const MAX_REAPPLY_ATTEMPTS = 5;

const MonitorSleepButton = GObject.registerClass(
class MonitorSleepButton extends PanelMenu.Button {
    _init(settings) {
        super._init(0.0, 'gnome-monitor-sleep-toggle', true);
        this._settings = settings;
        this._timeoutId = null;
        this._reapplyTimeoutId = null;
        this._activeWatchId = null;
        this._isSleeping = false;
        this._reapplyCount = 0;
        this._idleMonitor = global.backend.get_core_idle_monitor();

        this.add_child(new St.Icon({
            icon_name: 'video-display-symbolic',
            style_class: 'system-status-icon',
        }));

        this._signalSubId = Gio.DBus.session.signal_subscribe(
            'org.gnome.Mutter.DisplayConfig',
            'org.freedesktop.DBus.Properties',
            'PropertiesChanged',
            '/org/gnome/Mutter/DisplayConfig',
            'org.gnome.Mutter.DisplayConfig',
            Gio.DBusSignalFlags.NONE,
            this._onDisplayConfigPropertiesChanged.bind(this)
        );

        this.connect('button-release-event', (_actor, event) => {
            if (event.get_button() === Clutter.BUTTON_PRIMARY) {
                this._scheduleSleep();
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
    }

    _scheduleSleep() {
        if (this._timeoutId !== null) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
        }
        if (this._reapplyTimeoutId !== null) {
            GLib.Source.remove(this._reapplyTimeoutId);
            this._reapplyTimeoutId = null;
        }

        // Brief delay prevents mouse-release jitter from immediately waking displays.
        this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this._timeoutId = null;
            if (this._activeWatchId !== null) {
                this._idleMonitor.remove_watch(this._activeWatchId);
                this._activeWatchId = null;
            }

            const mode = this._settings.get_string('sleep-mode');
            if (mode === 'screensaver') {
                this._isSleeping = false;
                this._reapplyCount = 0;
                this._activateScreenSaver();
            } else {
                this._isSleeping = true;
                this._reapplyCount = 0;
                this._setPowerSaveMode(3);
                this._activeWatchId = this._idleMonitor.add_user_active_watch(() => this._wakeUp());
            }

            return GLib.SOURCE_REMOVE;
        });
    }

    _activateScreenSaver() {
        Gio.DBus.session.call(
            'org.gnome.ScreenSaver',
            '/org/gnome/ScreenSaver',
            'org.gnome.ScreenSaver',
            'SetActive',
            new GLib.Variant('(b)', [true]),
            null,
            Gio.DBusCallFlags.NONE,
            -1,
            null,
            (conn, res) => {
                try {
                    conn.call_finish(res);
                } catch (e) {
                    console.error(`gnome-monitor-sleep-toggle: failed to activate ScreenSaver: ${e.message}`);
                }
            }
        );
    }

    _wakeUp() {
        this._isSleeping = false;
        this._activeWatchId = null;
        this._reapplyCount = 0;
        if (this._reapplyTimeoutId !== null) {
            GLib.Source.remove(this._reapplyTimeoutId);
            this._reapplyTimeoutId = null;
        }
        this._setPowerSaveMode(0);
    }

    _onDisplayConfigPropertiesChanged(_conn, _sender, _path, _iface, _signal, parameters) {
        if (!this._isSleeping)
            return;

        const [, changedProps] = parameters.deep_unpack();
        if (!('PowerSaveMode' in changedProps))
            return;

        const mode = changedProps.PowerSaveMode.deep_unpack();
        if (mode !== 0) {
            this._reapplyCount = 0;
            return;
        }

        if (this._reapplyCount >= MAX_REAPPLY_ATTEMPTS)
            return;

        if (this._reapplyTimeoutId !== null) {
            GLib.Source.remove(this._reapplyTimeoutId);
            this._reapplyTimeoutId = null;
        }

        this._reapplyCount += 1;
        this._reapplyTimeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 250, () => {
            this._reapplyTimeoutId = null;
            if (this._isSleeping)
                this._setPowerSaveMode(3);
            return GLib.SOURCE_REMOVE;
        });
    }

    _setPowerSaveMode(mode) {
        Gio.DBus.session.call(
            'org.gnome.Mutter.DisplayConfig',
            '/org/gnome/Mutter/DisplayConfig',
            'org.freedesktop.DBus.Properties',
            'Set',
            new GLib.Variant('(ssv)', [
                'org.gnome.Mutter.DisplayConfig',
                'PowerSaveMode',
                new GLib.Variant('i', mode),
            ]),
            null,
            Gio.DBusCallFlags.NONE,
            -1,
            null,
            (conn, res) => {
                try {
                    conn.call_finish(res);
                } catch (e) {
                    console.error(`gnome-monitor-sleep-toggle: failed to set PowerSaveMode=${mode}: ${e.message}`);
                }
            }
        );
    }

    destroy() {
        this._isSleeping = false;
        if (this._signalSubId) {
            Gio.DBus.session.signal_unsubscribe(this._signalSubId);
            this._signalSubId = 0;
        }
        if (this._timeoutId !== null) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
        }
        if (this._reapplyTimeoutId !== null) {
            GLib.Source.remove(this._reapplyTimeoutId);
            this._reapplyTimeoutId = null;
        }
        if (this._activeWatchId !== null) {
            this._idleMonitor.remove_watch(this._activeWatchId);
            this._activeWatchId = null;
            this._setPowerSaveMode(0);
        }
        super.destroy();
    }
});

export default class MonitorSleepExtension extends Extension {
    enable() {
        this._settings = this.getSettings();
        this._indicator = new MonitorSleepButton(this._settings);
        Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'right');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
        this._settings = null;
    }
}
