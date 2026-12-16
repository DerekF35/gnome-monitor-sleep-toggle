import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import St from 'gi://St';

import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import { Extension } from 'resource:///org/gnome/shell/extensions/extension.js';

const MonitorSleepButton = GObject.registerClass(
class MonitorSleepButton extends PanelMenu.Button {
    _init() {
        super._init(0.0, 'gnome-monitor-sleep-toggle', true);
        this._timeoutId = null;
        this._activeWatchId = null;
        this._idleMonitor = global.backend.get_core_idle_monitor();

        this.add_child(new St.Icon({
            icon_name: 'video-display-symbolic',
            style_class: 'system-status-icon',
        }));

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

        // Brief delay prevents mouse-release jitter from immediately waking displays.
        this._timeoutId = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this._timeoutId = null;
            if (this._activeWatchId !== null) {
                this._idleMonitor.remove_watch(this._activeWatchId);
                this._activeWatchId = null;
            }
            this._setPowerSaveMode(3);
            this._activeWatchId = this._idleMonitor.add_user_active_watch(() => {
                this._activeWatchId = null;
                this._setPowerSaveMode(0);
            });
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
        if (this._timeoutId !== null) {
            GLib.Source.remove(this._timeoutId);
            this._timeoutId = null;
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
        this._indicator = new MonitorSleepButton();
        Main.panel.addToStatusArea(this.uuid, this._indicator, 1, 'right');
    }

    disable() {
        this._indicator?.destroy();
        this._indicator = null;
    }
}
