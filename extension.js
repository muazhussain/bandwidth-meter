// Bandwidth Meter: live download (green) and upload (red) speed in the top panel.
import GLib from 'gi://GLib';
import St from 'gi://St';
import Clutter from 'gi://Clutter';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Edit these, then log out and back in.
const INTERVAL = 1;            // seconds
const COLOR_DOWN = '#00e000';
const COLOR_UP = '#ff1010';
const IFACE = '';              // e.g. 'wlan0'; empty = all except loopback

const UNITS = ['B', 'K', 'M', 'G'];
const LABEL_STYLE = 'font-weight: 800; font-size: 11pt; font-feature-settings: "tnum";';
const decoder = new TextDecoder();

/** Total received/sent bytes of `iface`, or of all interfaces except loopback if empty. */
function readCounters(IFACE) {
    let rx = 0;
    let tx = 0;
    try {
        const [, bytes] = GLib.file_get_contents('/proc/net/dev');
        for (const line of decoder.decode(bytes).split('\n').slice(2)) {
            const [name, stats] = line.split(':');
            const dev = name?.trim();
            if (!stats || (iface ? dev !== iface : dev === 'lo'))
                continue;
            const cols = stats.trim().split(/\s+/);
            rx += Number(cols[0]);
            tx += Number(cols[8]);
        }
    } catch (e) {
        console.error(`bandwidth-meter: cannot read /proc/net/dev: ${e.message}`);
    }
    return [rx, tx];
}

/** Bytes/s -> compact string such as "3.1K" or "214K". */
function format(bytesPerSec) {
    let value = bytesPerSec;
    let unit = 0;
    while (value >= 1000 && unit < UNITS.length - 1) {
        value /= 1024;
        unit++;
    }
    return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)}${UNITS[unit]}`;
}

export default class BandwidthMeter extends Extension {
    enable() {
        this._box = new St.BoxLayout({
            y_align: Clutter.ActorAlign.CENTER,
            style: 'spacing: 12px; padding: 0 8px;',
        });
        this._down = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this._up = new St.Label({y_align: Clutter.ActorAlign.CENTER});
        this._box.add_child(this._down);
        this._box.add_child(this._up);
        Main.panel._rightBox.insert_child_at_index(this._box, 0);

        this._start();
    }

    disable() {
        if (this._timeoutId)
            GLib.source_remove(this._timeoutId);
        this._timeoutId = null;
        this._box?.destroy();
        this._box = this._down = this._up = null;
    }

    _start() {
        this._down.style = `${LABEL_STYLE} color: ${COLOR_DOWN};`;
        this._up.style = `${LABEL_STYLE} color: ${COLOR_UP};`;
        [this._rx, this._tx] = readCounters(IFACE);
        this._update(0, 0);
        this._timeoutId = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, INTERVAL, () => {
            const [rx, tx] = readCounters(IFACE);
            this._update(Math.max(rx - this._rx, 0) / INTERVAL, Math.max(tx - this._tx, 0) / INTERVAL);
            this._rx = rx;
            this._tx = tx;
            return GLib.SOURCE_CONTINUE;
        });
    }

    _update(down, up) {
        this._down.text = `↓ ${format(down)}`;
        this._up.text = `↑ ${format(up)}`;
    }
}
