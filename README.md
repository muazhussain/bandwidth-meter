# Bandwidth Meter

Tiny GNOME Shell extension: live **download (green)** and **upload (red)** speed in the top panel. Reads `/proc/net/dev`, no dependencies. GNOME Shell 48–50.

## Install

```bash
mkdir -p ~/.local/share/gnome-shell/extensions/bandwidth-meter@local
cp extension.js metadata.json ~/.local/share/gnome-shell/extensions/bandwidth-meter@local/
```

Log out and in (needed on Wayland), then enable it:

```bash
gnome-extensions enable bandwidth-meter@local
```

Colours, interval and interface are constants at the top of `extension.js`.

MIT licensed.
