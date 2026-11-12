# Architecture

The application is intentionally split into four boundaries:

## Domain

`src/domain/` contains format-independent contracts for models, meshes, materials, animation cycles, vertex weights, packs, decoded images, and camera state.

## Compatibility core

`src/formats/reference.ts` and `src/rendering/reference.ts` expose the complete reference parser, decoder, skinning, matrix, bounds, and WebGL implementations behind application-owned module boundaries. This lets parity tests establish behavior before any optimization or rewrite.

## Application orchestration

`src/application/ingestion.ts` classifies local files, parses models, collects textures and packs, and chooses the initial model. `App.tsx` owns the render loop, playback state, settings persistence, camera input, and user-visible status. The renderer never owns React state.

## UI and theme

`src/ui/models/ModelTree.tsx` owns recursive folder presentation and selection callbacks. The application shell preserves the reference header/left viewport/right tree/footer composition. Theme CSS and generated assets live in `src/app/app.css`, `public/assets/`, and `docs/design-system.md`.

## Verification boundaries

- Unit tests cover binary parsing, asset classification, tree grouping, and real fixture loading.
- React interaction tests cover file loading, metadata, status, model selection, and visible parity regions.
- REA records shipped-artifact static evidence and controlled browser navigation evidence.
- `tests/browser/parity.spec.ts` launches the installed Edge executable, uploads a real model through the file input, verifies metadata/tree/status, and confirms the browser exposes a WebGL2 context. jsdom intentionally does not provide WebGL2.
