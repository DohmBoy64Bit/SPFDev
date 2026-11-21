# Team Color Preview Design

## Intent

Let users preview Army Men RTS models in selectable army colors when their source assets use grayscale textures. The feature must be reversible, preserve texture detail, and leave the current neutral viewer behavior unchanged when disabled.

## Goals

- Add an Off/Original state plus Green, Tan, Blue, Grey, Red, Orange, Purple, Teal, Olive, and custom team colors.
- Apply color in the WebGL shader so grayscale shading, scratches, and seams remain visible.
- Keep the existing layout and controls intact; place the selector under View Controls.
- Detect tintable material regions conservatively and expose a clear fallback for assets without recoverable mask metadata.
- Add unit, interaction, and browser regression coverage, including neutral, preset, custom, and model-switch cases.

## Non-goals

- Rebuild or rewrite the `.god` parser.
- Modify source textures or write new game assets.
- Claim exact in-game color masking until the compiled `.god` material/vertex metadata is verified against known assets.

## Approaches considered

1. Tint every textured surface. Simple, but recolors neutral equipment and scenery; rejected as the default.
2. Generate a mask from texture grayscale/chroma. Works without metadata, but can mistake gray metal, shadows, or colored decals for team regions.
3. Hybrid metadata-first tinting with an explicit all-textured fallback. This preserves neutral materials when metadata is available and remains useful for incomplete assets. Selected.

## Design

- Preserve each batch's material flags and any vertex/object color metadata through batching.
- Add a `teamColor` uniform and a `teamMask`/mode per batch. The fragment shader uses luminance-preserving tinting only where the mask says to tint.
- Keep `teamColor = null` as a true neutral path matching the current renderer.
- Add a compact preset selector and custom color input with accessible labels and a reset/off option.
- Log when a model has no detectable mask and the user enables fallback tinting.

## Evidence and limitations

The Army Men RTS meshviewer community guide documents equal RGB object colors as neutral and unequal RGB object colors as team-colored. Local `.god` parsing currently preserves relevant fields but the renderer ignores them, and sampled assets do not yet establish a definitive material-flag bit. The implementation must therefore make mask inference inspectable and testable rather than hard-code an unverified flag as fact.

## Verification

Run unit tests, browser interaction tests, typecheck, lint, production build, and screenshot verification for neutral, Green, Tan, custom, and reset states using representative soldier/vehicle assets.
