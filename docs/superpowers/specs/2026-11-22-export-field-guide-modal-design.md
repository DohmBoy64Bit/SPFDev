# Export Field Guide Modal Design

## Intent

Replace the current inline export dropdown with a themed field-guide modal that makes the model preview, export format, and team-color choice clear before downloading.

## Goals

- Preserve the existing GLB and OBJ exporter behavior and file generation.
- Show a live preview of the currently loaded model in the modal.
- Show the loaded model name and concise asset information.
- Let the user choose GLB or OBJ.
- Let the user include or exclude the selected team color.
- Keep the existing tint-all-surfaces option available when team color is enabled.
- Match the existing Help/Field Manual modal styling, spacing, focus behavior, and close controls.

## Non-goals

- No exporter format changes.
- No texture baking policy changes.
- No animation export.
- No new dependencies.

## Approaches

1. **Field Guide modal (approved):** reuse the existing modal shell and add a preview/readout plus export controls. This gives the feature room to grow and matches the current product language.
2. Compact export dossier: smaller thumbnail and controls, but less room for clear settings and future options.

## Design calls

- The primary action is `Download Export` and is disabled until a model is loaded.
- GLB is the default format because it preserves original textures without baking.
- Team color defaults to the current viewer selection; the user can turn it off for this export only.
- The modal closes after a successful download and remains open after an error so the user can recover.
- The preview reuses the existing model canvas/rendering path rather than adding a second renderer dependency.

## Verification

- Test opening, closing, format selection, team-color selection, disabled empty state, successful export, and error state.
- Run typecheck, lint, unit tests, production build, and browser screenshot verification at desktop and narrow widths.
