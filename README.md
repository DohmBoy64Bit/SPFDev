# Sarge's Plastic Forge

Sarge's Plastic Forge is a browser-based viewer for inspecting Pandemic `.god`
model assets and their related textures and pack files. It is intended for
developers, modders, and researchers who want to inspect these assets locally
in a WebGL2-capable desktop browser.

![Sarge's Plastic Forge showing the model viewer and asset intelligence panel](artifacts/screenshots/export-control.png)

## Current scope

- Loads individual files, folders, or dropped directories containing `.god`,
  `.tga`, `.bmp`, `.x`, and `.x-e` files.
- Reads valid `.god` models and displays mesh metadata, materials, textures,
  animation cycles, and model hierarchy information.
- Reads `.x` and `.x-e` pack files to discover embedded `.god` models and use
  packed textures for lookup.
- Provides WebGL2 model rendering with wireframe, texture, lighting, camera,
  team-color, animation playback, and timeline controls.
- Opens textures in a themed preview with pan and wheel zoom.
- Exports the selected model as a Blender-compatible `.glb` file or an
  `.obj`/`.mtl` ZIP bundle with available textures.

Animation export is not implemented. The export feature currently covers mesh,
UV, normal, material, texture, and team-color metadata for the selected model.

## Get started

The repository is a Vite application. Install the dependencies from the
repository root:

```powershell
npm install
```

Start the local development server:

```powershell
npm run dev
```

Open the local URL printed by Vite. Load one of the included fixtures through
the file control, for example:

```text
Resource/Models/army_riff/army_riff.god
Resource/Models/army_riff/army_riff.tga
```

The application parses files in the browser. It does not upload model or
texture bytes to a server.

## Exporting for Blender

After loading a model, use the download-arrow button in the Orders panel.

- **GLB / Blender** creates a self-contained binary glTF file with mesh data,
  materials, and decoded PNG textures when the source texture is available.
- **OBJ + textures** creates a ZIP containing the OBJ, MTL, and source texture
  files available to the viewer.

The export control operates on the currently selected model. Animation export
and batch export are not currently supported.

## Supported input formats

See [format notes](docs/formats.md) for parser and browser constraints.

| Extension | Use |
| --- | --- |
| `.god` | Model data, materials, mesh hierarchy, skin data, and animation data |
| `.tga` | Texture input |
| `.bmp` | Texture input |
| `.x` | Pack input that may contain models and textures |
| `.x-e` | Pack input that may contain models and textures |

## Controls

The viewer preserves the reference control model. Keyboard and pointer controls
are documented in [controls.md](docs/controls.md).

## Development

Install dependencies before running repository checks. The available commands
are defined in `package.json`:

```powershell
npm run typecheck
npm run lint
npm test
npm run test:browser
npm run build
```

The browser suite uses the included model fixtures and checks loading, controls,
rendering states, file ingestion, export download initiation, and responsive
behavior. WebGL2 is required for the browser rendering checks.

## Repository map

- `src/domain/` — typed model, material, pack, and decoded-image contracts.
- `src/formats/` — boundary around the reference format parser and image
  decoder.
- `src/application/` — ingestion, animation, and export orchestration.
- `src/export/` — framework-independent GLB, OBJ/MTL, ZIP, and geometry export
  logic.
- `src/rendering/` — renderer, skinning, bounds, and team-color boundaries.
- `src/app/` and `src/ui/` — React shell, controls, model tree, and theme.
- `docs/` — format, architecture, controls, design, and parity documentation.

See [architecture.md](docs/architecture.md) for the separation of concerns.

## Limitations

- The viewer requires WebGL2.
- Animation playback is available in the viewer, but animations are not written
  to exported files.
- A missing or undecodable texture is reported as an export warning; the mesh
  export remains available without that texture.
- This repository does not currently specify a license. No permission to
  redistribute the included game-derived fixtures or reference assets is
  granted by this README.

## Contributing and support

There is currently no separate contribution guide, security policy, or support
policy in this repository. Review the existing documentation and tests before
proposing changes, and use the repository's GitHub issue workflow if it is
enabled for your account.

## Related documentation

- [Project product notes](PRODUCT.md)
- [Architecture](docs/architecture.md)
- [Supported formats](docs/formats.md)
- [Controls](docs/controls.md)
- [Parity matrix](docs/parity-matrix.md)
- [Design system](docs/design-system.md)
