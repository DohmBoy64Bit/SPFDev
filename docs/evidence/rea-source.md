# REA evidence ledger

## Static source bundle

- Evidence: `ev_765cbca987f46e3b42132b3fd46cffe922f20b673953830f22ed9fd9cf8e1c7e`
- Artifact: `F:\Projects\SargesGODForge\Resource\modelviewer\`
- Authority: shipped artifact; confidence derived.
- Observed: 31 examined views, five parsed JavaScript files, no parse failures, 58,925 text bytes read.
- Limitations: static JavaScript/HTML was parsed as inert text; runtime execution is not established; semantic graph coverage is partial with 2,938 unknowns.

## Controlled local browser replay

- Evidence: `ev_cc7790baed0e11bada57aaa66440646a691f8e834de7eb09fbff6dcee74408b6`
- Target: `http://127.0.0.1:5173/`
- Authority: controlled replay; confidence observed.
- Observed: provider-owned Chromium launched the local app, navigated successfully, waited 500 ms, and captured the final URL with complete scenario bookkeeping.
- Limitations: this pass requested URL only; DOM, accessibility, screenshot, and interaction event artifacts were not retained by REA. The visible browser inspection was performed separately through the local UI browser and confirmed the rendered shell.

## Current-build replay

- Evidence: `ev_53e75709de5ffe0250006a32e093450a41c770ec9e417646ddf7bf3ee933505e`
- Target: `http://127.0.0.1:5173/`
- Authority: controlled replay; confidence observed.
- Observed: the current build launched in provider-owned Chromium, navigated successfully, waited 500 ms, and completed with URL capture.
- Limitations: this pass requested URL only; it does not prove file chooser, WebGL, drag/drop, or model-rendering behavior.

## Current-build model-tree replay

- Evidence: `ev_d0930ba18362a7bd9dc2c579887810ab65c0d007413fa68d1ee0430ac570ef3e`
- Target: `http://127.0.0.1:5173/`
- Authority: controlled replay; confidence observed.
- Observed: the current tree-enabled build launched in provider-owned Chromium and completed the shell navigation/wait scenario with URL capture.
- Limitations: URL-only capture; file chooser and model rendering still require a browser fixture interaction probe.
