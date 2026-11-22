# Model Export Design

## Intent

Let users export the currently selected Army Men RTS model for use in Blender,
with mesh geometry, UVs, normals, material assignments, and available texture
images preserved. Animation export is intentionally deferred.

## Goals

- Add a compact, themed export control for the selected model.
- Export a self-contained `.glb` file that Blender can import directly.
- Export an `.obj`/`.mtl` compatibility bundle with texture image files.
- Preserve indexed geometry, UVs, normals, material buckets, and texture names.
- Preserve team-color intent without changing the source model or current viewer.
- Provide clear errors for missing model data, missing textures, unsupported
  texture encodings, and download failures.
- Keep the exporter framework-independent and independently unit-testable.

## Non-goals

- Animation, skinning, or animation timeline export in this release.
- FBX or proprietary Blender file generation.
- Server-side conversion or persistent uploads.
- Replacing the reference renderer or parser.

## Anti-goals

- Do not silently bake a selected team color into every material unless the
  user explicitly requests that behavior in a later feature.
- Do not mutate parsed model data during export.
- Do not add a large export wizard before the basic workflows are reliable.

## Approaches considered

1. **Browser-native GLB plus OBJ/MTL (chosen).** Produces Blender-compatible
   files without a server and supports both a modern self-contained format and
   a familiar interchange format. Requires a small glTF writer and a ZIP
   bundle for OBJ assets.
2. **Blender Python package (future).** Could preserve custom Army Men metadata
   and provide Blender-native setup, but requires running a script in Blender
   and adds a second execution environment.
3. **GLB only.** Smaller scope, but loses the compatibility workflow users
   expect from OBJ and makes texture/material inspection less transparent.

## Proposed design

Create `src/export/` with pure functions that accept the typed `Model`, a
texture lookup, and an export options object. The GLB writer will emit one
scene, one mesh, accessors for positions/normals/UVs/indices, and one material
per model bucket. Embedded texture images will be included when they can be
decoded to PNG; unsupported source image encodings will be reported in the
export result rather than causing a silent omission.

The OBJ writer will emit a single OBJ and MTL pair plus texture files in a ZIP
download. It will translate bucket/index data into OBJ groups and material
references while retaining the original texture names. Team-color buckets will
carry a documented custom material property in the GLB extras and a comment in
the MTL because OBJ has no standard team-color flag.

The UI will add an Export button near the existing model/view controls. It will
offer `GLB` and `OBJ + textures`, disable itself when no model is loaded, and
show an export status/error in the live console. Existing rendering and
animation behavior remain unchanged.

## Testing and verification

- Unit tests first for geometry flattening, material mapping, texture embedding,
  GLB structure, OBJ/MTL structure, and missing-texture reporting.
- Browser interaction tests for disabled/enabled state, format selection, and
  download initiation.
- A fixture export smoke test that opens the generated GLB/OBJ artifacts as
  binary/text and verifies expected mesh/material/texture counts.
- Run typecheck, lint, unit tests, browser tests, and production build.
- Screenshot-verify the export control and format menu in the themed UI.

## Open implementation calls

- Use a minimal in-repository ZIP writer rather than adding a heavy archive
  dependency unless the existing dependency graph demonstrates a clear need.
- Use PNG for embedded/exported texture images, converting decoded TGA/BMP RGBA
  data in the browser with an offscreen canvas.
- Export the currently selected model only; batch export can be added later.
