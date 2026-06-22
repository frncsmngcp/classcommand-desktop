Place your packaged app icons in this folder before building:

- `icon.icns` for macOS
- `icon.ico` for Windows
- `icon.png` for Linux and general fallback

Recommended source workflow:

1. Export a square master logo at `1024x1024` PNG with transparency.
2. Generate:
   - `icon.icns` from the macOS icon set
   - `icon.ico` with multiple embedded sizes for Windows
   - `icon.png` as the Linux/fallback asset
3. Keep the filenames exactly as listed above so `electron-builder` can pick them up automatically.

If these files are missing, packaging may fail or use a generic default icon.
