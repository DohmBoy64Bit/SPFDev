# Model Viewer Clone Design

## Intent

Create a highly customizable React + TypeScript implementation of the Pandemic `.god` model viewer while preserving the reference site's 1.0 layout and observable functionality. The first release is a parity release; additional product features come only after parity is measured and accepted.

## Goals

- Match the reference layout: header, left controls, central WebGL viewport, right model tree, and bottom playback/timeline area.
- Preserve model/folder/file loading, drag-and-drop, `.god` parsing, pack lookup, TGA/BMP decoding, textures, animation playback, timeline scrubbing, camera orbit/pan/zoom, wireframe, lighting, reset, status text, settings persistence, and keyboard shortcuts.
- Use a React + TypeScript UI that allows deep theme and feature customization without coupling UI to binary parsing or WebGL state.
- Create an original, restrained Army Men RTS-inspired visual system and original supporting assets.
- Provide complete documentation, tests, and a traceable parity checklist.

## Non-goals for 1.0

- New model-editing, export, search, metadata, or collaboration features.
- Redesigning the information architecture or changing the reference layout.
- Copying protected franchise logos, characters, or artwork.
- Rewriting stable parser/rendering behavior solely for style or speculative optimization.

## Anti-goals

- Generic AI-generated dashboard styling, excessive gradients, glassmorphism, neon cyberpunk treatments, or cartoon military art.
- A monolithic React component or UI code that directly owns binary parsing and rendering internals.
- Declaring parity from static inspection alone without exercising the behavior.

## Approaches considered

### Vanilla JavaScript/WebGL preservation

Lowest migration risk and fastest path to parity, but customization, type safety, testing boundaries, and future feature growth would remain limited by the current script-oriented structure.

### React + TypeScript with isolated compatibility core — selected

The UI, theme, interaction orchestration, and future features become highly customizable while the parser, decoder, skinning, and renderer can remain framework-independent. Migration has more initial structure and requires careful parity testing, but it best satisfies the requested customization, modularity, documentation, and testing requirements.

### Hybrid vanilla UI with a modern shell

Could preserve more of the current page directly, but creates two UI models and makes long-term ownership and testing less clear than a single typed React shell.

## Architecture

- `domain/`: typed model, animation, material, file, and camera contracts.
- `formats/`: `.god` and pack readers, TGA/BMP decoders, and validation errors.
- `rendering/`: WebGL renderer, shaders, buffers, camera matrices, skinning, and texture upload.
- `application/`: file ingestion, model selection, playback loop, settings persistence, and parity-facing state transitions.
- `ui/`: React components matching the reference regions and controls.
- `theme/`: original visual tokens, typography, textures, icons, and Army Men-inspired assets.
- `tests/`: unit, interaction, and browser parity suites.
- `docs/`: architecture, format notes, controls, evidence, and parity results.

The React layer communicates with the compatibility core through typed interfaces. The renderer owns WebGL resources; React owns declarative controls and visible state. A requestAnimationFrame loop bridges playback state to renderer updates without moving rendering internals into components.

## Parity method

1. Inventory reference source and live behavior.
2. Write a behavior matrix for every control, input path, status state, shortcut, and rendering mode.
3. Port or adapt the compatibility core with focused tests against the supplied model assets.
4. Reproduce the reference layout in React before applying the custom theme.
5. Verify behavior in a browser at matching viewport sizes and with the same assets.
6. Record deviations as explicit limitations; no new features enter the 1.0 scope until deviations are resolved or accepted.

## Open decisions for implementation

- Exact build tool and test runner, selected after current documentation review and environment inspection.
- Browser support boundary, based on the reference's WebGL2 requirement and the project's actual test environment.
- Asset generation workflow and licensing record for original theme assets.
