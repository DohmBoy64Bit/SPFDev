# Team Color Preview Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a reversible team-color preview mode for grayscale Army Men RTS models with conservative masking, presets, custom color selection, and regression screenshots.

**Architecture:** Keep team-color classification in a framework-independent renderer helper. Preserve batch metadata through skinning, pass a tint color and mode into the WebGL renderer, and expose the control from the existing Orders/View Controls area. Neutral mode must use the current shader path unchanged.

**Tech Stack:** React, TypeScript, WebGL2 GLSL, Vitest, Testing Library, Playwright, Vite.

**Spec:** `docs/superpowers/specs/2026-11-21-team-color-preview-design.md`

## Global Constraints

- Do not modify source textures or `.god` files.
- Keep the existing viewer layout and neutral rendering behavior.
- Do not hard-code an unverified material flag as authoritative team-color metadata.
- Run unit tests, browser tests, typecheck, lint, production build, and screenshot verification before completion.

## Review Focus

- Neutral/off mode must remain pixel-equivalent in shader behavior; pin with renderer option tests and a neutral browser screenshot.
- A model without recoverable mask metadata must not silently recolor everything; pin with classification tests.
- Preset and custom colors must survive model selection changes; pin with interaction tests.
- Grayscale textures must retain luminance detail rather than becoming flat color; pin with shader/helper tests and screenshots.
- Existing wireframe, lighting, texture toggles, animation, and loading flows must remain functional; pin with the full browser suite.

### Task 1: Define team palettes and mask classification

**Files:**
- Create: `src/rendering/teamColor.ts`
- Test: `tests/unit/team-color.test.ts`

**Interfaces:**
- Produces `TEAM_COLOR_PRESETS`, `TeamColorMode`, `TeamColorSettings`, and `classifyTeamColorMask(metadata): TeamColorMode` for renderer/UI tasks.

- [ ] Write failing tests for Off, named presets, custom RGB normalization, and conservative classification of equal-RGB versus unequal-RGB metadata.
- [ ] Run `npm.cmd run test -- --run tests/unit/team-color.test.ts` and verify the new tests fail for the missing module.
- [ ] Implement typed presets and classification without assuming an undocumented material flag is authoritative.
- [ ] Run the focused test and verify it passes.
- [ ] Run the full unit suite and verify no existing tests regress.

### Task 2: Preserve batch mask metadata and implement shader tinting

**Files:**
- Modify: `src/domain/model.ts`
- Modify: `Resource/modelviewer/modelviewer_static/skin.js`
- Modify: `Resource/modelviewer/modelviewer_static/render.js`
- Modify: `src/app/App.tsx`
- Test: `tests/unit/team-color-rendering.test.ts`

**Interfaces:**
- `Renderer.draw(skinned, camera, opts)` consumes `opts.teamColor` and `opts.teamColorMode`.
- Skinned batches produce a `teamMask` value without changing existing position, normal, UV, texture, or diffuse fields.

- [ ] Write failing tests proving neutral mode emits no tint and masked mode carries the selected tint settings.
- [ ] Run the focused test and verify it fails before renderer support exists.
- [ ] Implement metadata propagation and a luminance-preserving GLSL blend only for masked/fallback fragments; retain the current neutral branch.
- [ ] Run focused and full unit tests.
- [ ] Run typecheck, lint, and production build.

### Task 3: Add the themed Team Color control

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/app/app.css`
- Test: `tests/unit/smoke.test.tsx`
- Test: `tests/browser/parity.spec.ts`

**Interfaces:**
- The control exposes an accessible `Team color` selector, an Off option, named presets, and a custom color input.
- The selected state is passed to the renderer without changing model loading or animation state.

- [ ] Add failing interaction assertions for Off → Green → Custom → Off and model switching.
- [ ] Run the focused interaction test and verify failure.
- [ ] Implement compact themed controls under View Controls with no new dependency.
- [ ] Run unit and browser interaction tests.
- [ ] Verify keyboard focus and existing controls remain usable.

### Task 4: Regression and visual verification

**Files:**
- Modify: `tests/browser/parity.spec.ts`
- Create: `artifacts/screenshots/team-color-neutral.png`
- Create: `artifacts/screenshots/team-color-green.png`
- Create: `artifacts/screenshots/team-color-tan.png`
- Create: `artifacts/screenshots/team-color-custom.png`

- [ ] Run the complete unit and browser suites with the representative Army Men model fixtures.
- [ ] Capture neutral, Green, Tan, Custom, reset, texture-off, wireframe, and resized viewport screenshots.
- [ ] Inspect screenshots for accidental recoloring of neutral surfaces, layout shifts, shader artifacts, and control overlap.
- [ ] Run typecheck, lint, build, and `git diff --check`.
- [ ] Record evidence and known limitations in `docs/evidence/screenshot-verification.md`.
