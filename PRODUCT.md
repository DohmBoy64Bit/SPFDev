# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + TypeScript (approved; delegated build tooling selected after current documentation review)

## Users

Inferred from the approved brief: developers, modders, and researchers inspecting Pandemic `.god` model assets in a browser.

## Product Purpose

Inferred from the approved brief: provide a browser-based model viewer with reference-compatible loading, rendering, animation, texture, and camera workflows, then support future inspection features without sacrificing parity.

## Positioning

Inferred from the approved brief: a customizable, Army Men RTS-inspired viewer built around direct browser inspection of the original model formats and behavior.

## Operating Context

Users load individual files, folders, or dropped model directories locally in a desktop browser and inspect models in an interactive WebGL viewport.

## Capabilities and Constraints

The 1.0 release must preserve the reference site's layout and observable functionality before adding new features. The reference source is `F:\Projects\SargesGODForge\Resource\modelviewer\` and the live reference is `https://www.yourmomlol.com/amrts/modelviewer/`. WebGL2 is a compatibility requirement inherited from the reference implementation. The parser, decoders, skinning, animation, camera, and renderer must remain isolated from React UI concerns.

## Brand Commitments

The user supplied Sarge's Unpacker banner and logo assets as inspiration. The visual world must be original, grounded, and Army Men RTS-inspired without cartoon styling, protected franchise artwork, or generic AI-design tropes.

## Evidence on Hand

- Complete reference source bundle: `F:\Projects\SargesGODForge\Resource\modelviewer\`
- Additional local model assets: `F:\Projects\SargesPlasticForge\Resource\Models\`
- Supplied inspiration assets in `F:\Projects\SargesUnpacker\assets\`
- Live reference URL listed above

## Product Principles

- Parity before expansion.
- Evidence before claims.
- Rendering and file-format logic stay framework-independent.
- Custom design must improve identity without obscuring operation.
- Every important behavior is documented and tested.

## Accessibility & Inclusion

No product-specific accessibility standard was supplied; preserve semantic controls, keyboard access, visible focus, readable contrast, and non-motion alternatives as implementation requirements.
