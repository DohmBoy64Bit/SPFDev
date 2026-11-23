# Export Field Guide Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the inline export dropdown with a themed field-guide modal that previews the loaded model and lets users choose format and team-color options before downloading.

**Architecture:** Keep export generation in the existing `exportModel` application boundary. Add modal-local React state in `App.tsx`, reuse the existing renderer canvas for the preview, and style the new content through the existing field-modal tokens in `app.css`.

**Tech Stack:** React, TypeScript, existing WebGL renderer, CSS, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-22-export-field-guide-modal-design.md`

## Global Constraints

- Preserve existing GLB and OBJ exporter behavior and file generation.
- No exporter format changes, texture baking policy changes, animation export, or new dependencies.
- Match the existing Help/Field Manual modal styling, spacing, focus behavior, and close controls.
- GLB is the default format because it preserves original textures without baking.

## Review Focus

- No loaded model: export action is disabled and modal cannot start an invalid export.
- Team color off: export options pass `applyTeamColor: false` and do not tint.
- Custom/preset team color enabled: modal reflects the current viewer choice without mutating it.
- Export failure: modal stays open and exposes the existing error status.
- Narrow viewport: preview and controls remain usable without horizontal overflow.

### Task 1: Add modal state and export selection wiring

**Files:**
- Modify: `src/app/App.tsx`
- Test: `tests/unit/smoke.test.tsx` or a focused new app interaction test

**Interfaces:**
- Consumes: existing `model`, `options`, `teamPreset`, `exportModel`, and `downloadArtifact`.
- Produces: `exportOpen`, selected `ExportFormat`, modal-local team-color inclusion state, and modal handlers.

- [ ] **Step 1: Write failing interaction coverage**

  Assert that the export trigger opens the modal, GLB is selected initially, the modal shows the loaded model name, team-color inclusion defaults from the current selection, and the download action delegates the selected format/options.

- [ ] **Step 2: Run the focused test and confirm it fails**

  Run: `npm test -- --run tests/unit/smoke.test.tsx`

- [ ] **Step 3: Replace the dropdown interaction with modal-local state**

  Keep `handleExport(format)` as the single export boundary, but have it receive the modal’s selected format and team-color state. Close only after `downloadArtifact` succeeds; retain the modal on errors.

- [ ] **Step 4: Run the focused test and confirm it passes**

  Run: `npm test -- --run tests/unit/smoke.test.tsx`

### Task 2: Build the themed export modal UI

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/app/app.css`

**Interfaces:**
- Consumes: Task 1 modal state and the existing renderer canvas/model readouts.
- Produces: accessible field-guide modal with preview, model identity, format controls, team-color controls, download action, and cancel/close action.

- [ ] **Step 1: Add the modal structure**

  Reuse `.modal-backdrop`, `.field-modal`, and existing close-button patterns. Add a preview stage, model name/readout, format radio/select control, team-color include toggle, conditional tint-all-surfaces control, and `Download Export` primary action.

- [ ] **Step 2: Style the modal to the established theme**

  Add only scoped export-modal classes: instrument-panel surface, restrained olive/signal palette, compact field labels, clear selected states, responsive preview sizing, and matching scrollbar/focus treatment.

- [ ] **Step 3: Run typecheck and production build**

  Run: `npm run typecheck && npm run build`

### Task 3: Browser verification and regression coverage

**Files:**
- Modify: `tests/browser/parity.spec.ts` or `tests/browser/export-fixtures.spec.ts`
- Create: `artifacts/screenshots/export-field-guide-modal.png`

**Interfaces:**
- Consumes: completed modal UI and existing export fixture setup.
- Produces: browser-level verification and screenshot evidence.

- [ ] **Step 1: Add browser checks**

  Verify the modal opens, contains the model preview/name, switches GLB/OBJ, toggles team color, closes with cancel/Escape, and remains usable at desktop and narrow viewport widths.

- [ ] **Step 2: Capture the desktop screenshot**

  Save the open modal at the project’s existing screenshot artifact location and inspect it for clipping, label wrapping, contrast, and alignment.

- [ ] **Step 3: Run the complete verification suite**

  Run: `npm run lint && npm test -- --run && npm run test:browser && npm run typecheck && npm run build`

- [ ] **Step 4: Review the diff and commit**

  Commit only the modal implementation, tests, design/plan docs, and intentional screenshot evidence; preserve unrelated user-generated artifacts.
