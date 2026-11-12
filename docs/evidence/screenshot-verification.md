# Screenshot verification

The browser suite captures and visually inspects the custom themed shell at desktop and narrow widths.

## Captures

- `artifacts/screenshots/model-viewer-desktop-all-options.png` — desktop Army Riff fixture with view controls, playback speed, animation list, texture status, metadata, and model tree visible.
- `artifacts/screenshots/model-viewer-mobile-shell.png` — 640px responsive shell with stacked header, controls, viewport, model panel, and footer.
- `artifacts/screenshots/ant-queen-animation-options.png` — Ant Queen fixture with both animation cycles, matching textures, wireframe/lighting controls, timeline, and a visible rendered mesh.

## Observations

- The Army Men RTS-inspired field-instrument theme is olive drab, restrained, and uses signal orange only for focus/active states.
- The reference five-region layout remains intact on desktop and becomes a single-column operational layout at narrow width.
- Ant Queen visibly renders in wireframe mode and exposes both `move` and `default` animation cycles.
- The desktop Army Riff capture is a control/layout verification, while the Ant Queen capture is the visual renderer verification; WebGL screenshots can vary with headless compositing and selected render options.
