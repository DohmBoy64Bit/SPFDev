# Supported formats

## `.god`

The compatibility parser reads Pandemic `DOCB` block files and locates `MeshRoot` versions 1 through 32. It preserves model bounds, vertices, normals, UVs, vertex colors, faces, material buckets, skin weights, state matrices, animation cycles, and mesh hierarchy.

Malformed headers, missing mesh-root blocks, truncated arrays, unreasonable counts, and corrupt mesh markers produce explicit errors rather than partially rendering a model.

## `.tga` and `.bmp`

The image decoder supports the reference TGA types, including paletted and RLE paths, plus 24/32-bit BMP input. Decoded images become RGBA byte buffers for WebGL texture upload.

## `.x` and `.x-e`

The pack reader inventories directory and file tables and performs case-insensitive basename extraction. Texture lookup checks loose `.tga`/`.bmp` files first, then pack entries.

## Browser constraints

The viewer requires WebGL2 for rendering. File parsing and ingestion remain browser-local; no model or texture bytes are sent to a server by the application.
