import Adw from 'gi://Adw';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

export default class MonitorSleepPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings();

        const page = new Adw.PreferencesPage();
        const group = new Adw.PreferencesGroup({
            title: 'Sleep Mode',
            description: 'Choose how clicking the top bar icon puts your monitors to sleep.',
        });

        const modes = [
            {
                value: 'screensaver',
                title: 'GNOME Idle / ScreenSaver (Default)',
                subtitle: "Triggers GNOME's native idle blanking (locks only if Screen Lock is enabled in Settings).",
            },
            {
                value: 'dpms',
                title: 'Instant Monitor Off (DPMS)',
                subtitle: 'Cuts display output immediately via Mutter PowerSaveMode without locking or marking you idle.',
            },
        ];

        const current = settings.get_string('sleep-mode');
        let firstButton = null;

        for (const item of modes) {
            const check = new Gtk.CheckButton({
                valign: Gtk.Align.CENTER,
                group: firstButton,
                active: current === item.value,
            });
            if (!firstButton)
                firstButton = check;

            check.connect('toggled', btn => {
                if (btn.active)
                    settings.set_string('sleep-mode', item.value);
            });

            const row = new Adw.ActionRow({
                title: item.title,
                subtitle: item.subtitle,
                activatable_widget: check,
            });
            row.add_prefix(check);
            group.add(row);
        }

        page.add(group);
        window.add(page);
    }
}
