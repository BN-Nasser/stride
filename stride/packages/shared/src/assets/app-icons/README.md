# Stride app icon assets

Master: the S-arrow SVG (blue gradient S-arrow on the dark rounded square).
The 7 picker recolors (amber, classic, emerald, graphite, rose, teal, violet)
are the SVGs in this directory and stay the picker source.

## Pack contents (rendered from the master icon.svg)
- png/icon-16.png, icon-32.png, icon-48.png, icon-64.png, icon-128.png,
  icon-256.png, icon-512.png - 8-bit sRGB raster set (desktop/web/packaging).
- icon.ico - multi-size Windows icon (16/32/48/64/128/256).
- png/tray-icon.png - 24x24 monochrome template glyph for the tray/menubar.

Render command used (ImageMagick, from apps/desktop/electron/assets/icon.svg):
convert -background none -density 300 icon.svg -resize <size> -depth 8 PNG32:icon-<size>.png
icon.ico = the six 16..256 PNGs combined. tray-icon = the glyph path only,
white fill, 24x24.

## Wiring (Sohaib's side)
- Desktop: electron-builder win.icon -> this icon.ico; linux icon ->
  icon-512.png (or keep icon.svg); tray -> png/tray-icon.png; About badge ->
  icon-256.png or the SVG.
- Web: favicon.ico + app/icon.svg + apple icon from png/icon-180.png
  (render on demand from the same master).
- Mobile (deferred stage): adaptive-icon foreground/background from the
  master; monochromeImage from the tray glyph.
- .icns is not included (no macOS build in scope); render from icon-512.png
  if a Mac build ever opens.
