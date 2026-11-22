# Model Export Implementation Plan
> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
**Goal:** Export the selected model as a Blender-compatible self-contained GLB or an OBJ/MTL texture bundle, without animation export.
**Architecture:** A pure export domain layer converts the existing typed `Model` and texture lookup into serializable GLB or OBJ artifacts. The React shell only selects a format, invokes the layer, downloads the artifact, and logs status/errors.
**Tech Stack:** React + TypeScript, Vitest, Playwright, browser Blob/URL APIs, existing parser and decoded-image types.
**Spec:** `docs/superpowers/specs/2026-11-22-model-export-design.md`

## Global Constraints

- Preserve the reference renderer and parser; do not mutate parsed model data.
- Export the selected model only; animations are deferred.
- Keep the exporter framework-independent and dependencies minimal.
- Use PNG image data for exported textures.
- Surface missing/unsupported texture cases in the export result and live console.

## Review Focus

- Missing model or empty geometry: UI remains safe and reports a useful error; pinned by browser export-state tests.
- Multiple material buckets with shared textures: output has stable material mapping and no duplicate geometry; pinned by exporter unit tests.
- Missing texture bytes or unsupported image decode: export continues with explicit warnings; pinned by texture-result tests.
- Large 16-bit index buffers: output preserves indices and accessor component type; pinned by GLB structure tests.
- Browser download lifecycle: object URLs are revoked after triggering download; pinned by UI interaction tests.

### Task 1: Add pure export data preparation

**Files:**
- Create: `src/export/types.ts`
- Create: `src/export/geometry.ts`
- Test: `tests/unit/export-geometry.test.ts`

**Interfaces:**
- `ExportTexture = { name: string; mimeType: 'image/png'; bytes: Uint8Array }`
- `PreparedExport = { positions: Float32Array; normals: Float32Array; uvs: Float32Array; indices: Uint16Array; materials: ExportMaterial[]; warnings: string[] }`
- `prepareExport(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>): PreparedExport`

- [ ] Write failing tests for flattening indexed vertices, preserving UVs/normals, mapping each bucket to one material, and warning when a referenced texture is absent.
- [ ] Run `npm test -- tests/unit/export-geometry.test.ts` and verify the expected missing-export-module failure.
- [ ] Implement the pure preparation layer using the model’s face/bucket index arrays and stable bucket order; do not call DOM APIs.
- [ ] Run the focused test and then `npm test`; verify all pass.
- [ ] Commit `feat: prepare model export data`.

### Task 2: Implement GLB serialization

**Files:**
- Create: `src/export/glb.ts`
- Test: `tests/unit/export-glb.test.ts`

**Interfaces:**
- `createGlb(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>): ExportArtifact`
- `ExportArtifact = { filename: string; mimeType: string; bytes: Uint8Array; warnings: string[] }`

- [ ] Write failing tests that parse the returned bytes enough to assert GLB magic/version/length, one scene/node/mesh, POSITION/NORMAL/TEXCOORD_0 accessors, indices, one material per bucket, and embedded image MIME metadata.
- [ ] Run the focused test and verify it fails because `createGlb` is absent.
- [ ] Implement a minimal glTF 2.0 binary writer with JSON and BIN chunks, 4-byte alignment, buffer views/accessors, embedded PNG images, texture/sampler entries, and material extras containing `teamColor`.
- [ ] Ensure missing textures produce warnings and a valid export rather than throwing.
- [ ] Run focused and full unit tests; verify pass.
- [ ] Commit `feat: export models as glb`.

### Task 3: Implement OBJ/MTL bundle serialization

**Files:**
- Create: `src/export/obj.ts`
- Create: `src/export/zip.ts`
- Test: `tests/unit/export-obj.test.ts`

**Interfaces:**
- `createObjBundle(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>): ExportArtifact`

- [ ] Write failing tests for OBJ vertices/UVs/normals/faces, bucket material groups, MTL texture references, team-color comments, and ZIP entries for OBJ/MTL/textures.
- [ ] Run the focused test and verify expected failure before implementation.
- [ ] Implement deterministic OBJ/MTL text generation and a minimal store-only ZIP writer for the bundle; use sanitized stable filenames.
- [ ] Include warnings for missing textures while keeping OBJ/MTL valid.
- [ ] Run focused and full unit tests; verify pass.
- [ ] Commit `feat: export models as obj bundle`.

### Task 4: Add export application service and download boundary

**Files:**
- Create: `src/application/export.ts`
- Test: `tests/unit/export-application.test.ts`

**Interfaces:**
- `exportModel(model: Model, textures: ReadonlyMap<string, { name: string; bytes: Uint8Array }>, format: 'glb' | 'obj'): ExportArtifact`
- `downloadArtifact(artifact: ExportArtifact, deps?: DownloadDependencies): void`

- [ ] Write failing tests for format dispatch, unsupported format rejection, no mutation of model arrays, and URL creation/revocation around a download.
- [ ] Run focused test and verify expected failure.
- [ ] Implement dispatch and a small injected browser download boundary so tests do not require a real browser download.
- [ ] Run focused and full unit tests; verify pass.
- [ ] Commit `feat: add export application service`.

### Task 5: Add themed export control to the React shell

**Files:**
- Modify: `src/app/App.tsx`
- Modify: `src/app/app.css`
- Test: `tests/unit/smoke.test.tsx`
- Test: `tests/browser/parity.spec.ts`

**Interfaces:**
- Add an Export control disabled until a model is selected.
- Provide format choices labelled `GLB` and `OBJ + textures`.
- Log success and warnings to the existing live console.

- [ ] Add failing interaction assertions for disabled state without a model, enabled state after loading a fixture, format menu choices, and a successful export log entry.
- [ ] Run the focused browser test and verify failure before UI implementation.
- [ ] Implement the compact themed control and invoke the application export service; preserve existing layout and keyboard behavior.
- [ ] Add accessible labels, focus behavior, and error handling for export failures.
- [ ] Run unit/browser tests and capture a screenshot of the loaded-model export control/menu.
- [ ] Commit `feat: add model export controls`.

### Task 6: Document and verify the feature

**Files:**
- Modify: `docs/formats.md`
- Modify: `docs/controls.md`
- Modify: `docs/architecture.md`
- Test artifacts: `artifacts/screenshots/export-control.png`

- [ ] Document GLB and OBJ bundle contents, Blender import steps, material/team-color limitations, and animation deferral.
- [ ] Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:browser`, and `npm run build`.
- [ ] Perform a fixture export smoke check and confirm the generated GLB and OBJ ZIP have expected entries.
- [ ] Review the screenshot for theme/layout regressions and record the result in the verification evidence.
- [ ] Commit `docs: document model export workflows`.
