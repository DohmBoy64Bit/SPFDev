# Model Viewer Clone Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
**Goal:** Build a React + TypeScript model viewer that matches the reference viewer's layout and observable functionality for 1.0, with a separate customizable Army Men RTS-inspired theme system.
**Architecture:** Keep the reference file-format, animation, skinning, and WebGL logic framework-independent behind typed interfaces. Build a React application shell that owns view composition and accessible controls, with an application state layer bridging React events to the renderer loop. Keep theme tokens and original assets isolated from compatibility behavior.
**Tech Stack:** React, TypeScript, WebGL2, a current documented build tool selected during setup, a current documented test runner, browser interaction tests, Context7-verified APIs, Impeccable design workflow.
**Spec:** `docs/superpowers/specs/2026-11-12-model-viewer-clone-design.md`

## Global Constraints

- 1.0 preserves the reference layout and observable functionality before new features.
- Use REA evidence for source/runtime claims and record Evidence IDs and limitations.
- Read relevant source files completely before edits and reread touched source completely during implementation.
- Use React + TypeScript for UI; keep parser, decoder, skinning, camera, animation, and renderer framework-independent.
- Use Impeccable for the Operate-mode visual system and run its detector once after UI implementation.
- Verify current dependency APIs through Context7 before adding dependencies or relying on APIs.
- Use original, grounded military-plastic assets; do not copy protected franchise artwork or use generic AI-design tropes.
- No new product features enter the 1.0 scope before parity evidence is complete.

## Review Focus

- Malformed or truncated `.god`, pack, TGA, and BMP inputs must fail safely with user-visible status and no renderer corruption; pin with parser/decoder tests.
- Large model trees and multiple assets must remain selectable and correctly matched by texture basename; pin with ingestion and tree tests.
- Animation boundary frames, missing tracks, reset, pause, speed changes, and timeline scrubbing must match reference behavior; pin with animation/application tests.
- Camera orbit, right-drag pan, wheel zoom, resize, and WebGL2 absence must remain bounded and recoverable; pin with interaction/browser tests.
- Keyboard shortcuts, drag-and-drop, folder/file selection, settings persistence, focus, and responsive layout must work without hidden state; pin with browser parity tests.

## File Map

- Create `package.json`, `tsconfig.json`, build/test/lint configuration, and app entry files for the React TypeScript project.
- Create `src/domain/` for typed model, animation, texture, camera, and file contracts.
- Create `src/formats/` for `.god`, pack, TGA, and BMP compatibility modules and validation errors.
- Create `src/rendering/` for WebGL2 renderer, shader sources, matrices, skinning, and texture lifecycle.
- Create `src/application/` for ingestion, model selection, playback, settings, and render-loop orchestration.
- Create `src/ui/` for header, controls, viewport, model tree, playback/timeline, status, and accessible primitives.
- Create `src/theme/` and `public/assets/` for tokens, fonts, textures, icons, and original theme assets.
- Create `tests/unit/`, `tests/interaction/`, and `tests/browser/` for the layered test plan.
- Create `docs/architecture.md`, `docs/parity-matrix.md`, `docs/controls.md`, `docs/formats.md`, and `docs/evidence/` for handoff documentation.

### Task 1: Establish the typed React project and verification baseline

**Files:**
- Create: `package.json`, `tsconfig.json`, build/test/lint configuration, `src/main.tsx`, `src/app/App.tsx`, `src/app/app.css`
- Test: `tests/unit/smoke.test.ts`
- Modify: `PRODUCT.md` only if setup resolves an open product fact

**Interfaces:**
- Produces a runnable React shell, typed test command, production build command, and documented dependency versions.

- [ ] Read the approved spec, current source bundle, and Context7 results completely before choosing exact package versions.
- [ ] Write the failing smoke test asserting the app mounts its root shell and exposes the parity regions.
- [ ] Run the smoke test and confirm it fails because the shell does not yet exist.
- [ ] Implement the minimal project and shell with explicit commands for format, lint, typecheck, tests, and build.
- [ ] Run smoke test, typecheck, lint, and production build; record output in the plan notes.

### Task 2: Port and isolate format compatibility

**Files:**
- Create: `src/domain/model.ts`, `src/domain/formats.ts`, `src/formats/god.ts`, `src/formats/pack.ts`, `src/formats/images.ts`, `src/formats/errors.ts`
- Test: `tests/unit/god.test.ts`, `tests/unit/pack.test.ts`, `tests/unit/images.test.ts`
- Reference: `F:\Projects\SargesGODForge\Resource\modelviewer\modelviewer_static\god.js`, `tga.js`

**Interfaces:**
- Produces `parseGod(buffer: ArrayBuffer): Model`, `parsePack(buffer: ArrayBuffer): Pack | null`, and `decodeImage(name: string, bytes: Uint8Array): DecodedImage | null` with typed validation errors.

- [ ] Reread the complete reference parser and decoder files before writing tests or code.
- [ ] Write fixture-backed failing tests for valid supplied assets, truncation, bad markers, bounds, palette/RLE paths, and unsupported image types.
- [ ] Run focused tests and confirm failures.
- [ ] Port behavior with minimal semantic changes, retaining reference-compatible limits and error conditions.
- [ ] Run focused tests, typecheck, and compare parsed counts against reference output for supplied assets.

### Task 3: Port rendering, matrices, skinning, and animation core

**Files:**
- Create: `src/domain/animation.ts`, `src/domain/camera.ts`, `src/rendering/matrices.ts`, `src/rendering/skin.ts`, `src/rendering/renderer.ts`, `src/rendering/shaders.ts`
- Test: `tests/unit/animation.test.ts`, `tests/unit/skin.test.ts`, `tests/unit/camera.test.ts`
- Reference: `render.js`, `skin.js`

**Interfaces:**
- Produces pure `buildMatrices`, `skinBatches`, `bindBounds`, camera transform helpers, and a `Renderer` class with `resize`, `setTexture`, `hasTexture`, and `draw` methods.

- [ ] Reread both complete reference files before test design and implementation.
- [ ] Write failing tests for quaternion/matrix behavior, interpolation, cycle sampling, hierarchy traversal, weighted skinning, bounds, and camera limits.
- [ ] Run focused tests and confirm failures.
- [ ] Port the pure math and skinning behavior first, then isolate WebGL resource ownership behind the renderer interface.
- [ ] Run focused tests and a minimal WebGL smoke test in a browser-capable environment.

### Task 4: Build application orchestration and file workflows

**Files:**
- Create: `src/application/store.ts`, `src/application/file-ingestion.ts`, `src/application/playback.ts`, `src/application/settings.ts`, `src/application/render-loop.ts`
- Test: `tests/unit/application.test.ts`, `tests/interaction/file-workflows.test.ts`

**Interfaces:**
- Produces typed state/actions for model loading, texture and pack lookup, selection/tree flattening, playback, timeline, settings, camera reset, and status messages.

- [ ] Reread complete reference `modelviewer.js` before extracting behavior into application services.
- [ ] Write failing tests for file/folder/drop ingestion, basename matching, settings persistence, playback wraparound, speed order, cycle selection, and status transitions.
- [ ] Run focused tests and confirm failures.
- [ ] Implement orchestration without importing React into format or rendering modules.
- [ ] Run focused unit and interaction tests and compare all action sequences with the parity matrix.

### Task 5: Recreate the reference layout as accessible React components

**Files:**
- Create: `src/ui/layout/ViewerLayout.tsx`, `src/ui/header/Header.tsx`, `src/ui/controls/ViewControls.tsx`, `src/ui/viewport/ModelViewport.tsx`, `src/ui/models/ModelTree.tsx`, `src/ui/playback/PlaybackPanel.tsx`, `src/ui/shared/StatusText.tsx`
- Test: `tests/interaction/layout-controls.test.tsx`

**Interfaces:**
- Consumes the application state/actions from Task 4 and produces the same five visual regions, control labels, file inputs, status areas, and keyboard-accessible interactions as the reference.

- [ ] Reread the complete reference `index.html` and stylesheet before component implementation.
- [ ] Write failing component tests for region presence, labels, toggle state, cycle buttons, timeline, file controls, and empty states.
- [ ] Run focused tests and confirm failures.
- [ ] Implement semantic React controls with visible focus and reference-compatible interaction semantics.
- [ ] Run interaction tests at desktop and narrow viewport sizes.

### Task 6: Apply Impeccable visual system and original assets

**Files:**
- Create: `src/theme/tokens.css`, `src/theme/theme.ts`, `public/assets/*`, `docs/design-system.md`, `.impeccable/DESIGN.md` or equivalent generated design artifact
- Modify: `src/app/app.css`, `src/ui/**` only for visual tokens/layout styling
- Test: `tests/interaction/theme-accessibility.test.tsx`

**Interfaces:**
- Produces a token-driven visual system that preserves the reference layout while applying grounded molded-plastic, field-instrument, olive-drab, shadow, and signal-orange cues.

- [ ] Use Impeccable’s new-work guidance and craft-floor rules before UI edits; define the Operate-mode direction and avoid generic dashboard tropes.
- [ ] Create or generate only original logo-adjacent, texture, icon, and surface assets with provenance recorded.
- [ ] Write failing accessibility/theme tests for contrast, focus visibility, reduced motion, and no default browser styling leakage.
- [ ] Implement tokens, assets, and responsive styling without changing parity structure or behavior.
- [ ] Run interaction tests, Impeccable detector once on changed UI targets, and bounded desktop/mobile visual review.

### Task 7: Browser parity matrix and evidence report

**Files:**
- Create: `docs/parity-matrix.md`, `docs/controls.md`, `docs/architecture.md`, `docs/formats.md`, `docs/evidence/rea-source.md`, `tests/browser/parity.spec.ts`

**Interfaces:**
- Produces a completed matrix mapping each reference behavior to a test, implementation location, and evidence status.

- [ ] Use REA evidence `ev_765cbca987f46e3b42132b3fd46cffe922f20b673953830f22ed9fd9cf8e1c7e` with its shipped-artifact and static-analysis limitations recorded.
- [ ] Capture the live reference or use a declared fallback if browser target access is unavailable; never present static evidence as runtime evidence.
- [ ] Write browser tests for loading, rendering, controls, animation, timeline, camera, drag/drop, folders, settings, shortcuts, resize, and error states.
- [ ] Run reference and clone probes at matched viewport sizes and record differences.
- [ ] Resolve all parity failures before any additional feature work; export the final evidence report.

### Task 8: Final verification and handoff

**Files:**
- Modify: documentation and parity records only for final results
- Test: all configured test suites

- [ ] Reread touched source and documentation completely before final verification.
- [ ] Run formatting, lint, typecheck, unit tests, interaction tests, browser parity tests, production build, and accessibility checks.
- [ ] Run the Impeccable final bounded visual review and confirm detector findings are addressed or documented.
- [ ] Review REA limitations and remaining unknowns; do not claim runtime parity for unprobed behavior.
- [ ] Update the autonomous goal only after evidence supports completion.
