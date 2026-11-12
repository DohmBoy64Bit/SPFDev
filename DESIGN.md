---
name: Sarge's Plastic Forge
description: A field-instrument model viewer for inspecting Pandemic .god assets.
colors:
  field-bg: "#111813"
  panel-surface: "#202920"
  panel-deep: "#131c15"
  border-olive: "#3b4a3b"
  text-plastic: "#d9dfcb"
  text-muted: "#7d8874"
  accent-olive: "#a7c47d"
  accent-signal: "#e39a2d"
  selected-green: "#4a6b3a"
typography:
  display:
    fontFamily: "Segoe UI, Arial, system-ui, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "1px"
  body:
    fontFamily: "Segoe UI, Arial, system-ui, sans-serif"
    fontSize: "0.84rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Segoe UI, Arial, system-ui, sans-serif"
    fontSize: "0.7rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "1.4px"
rounded:
  sm: "6px"
  md: "10px"
spacing:
  sm: "6px"
  md: "8px"
  lg: "12px"
components:
  button-default:
    backgroundColor: "{colors.panel-surface}"
    textColor: "{colors.text-plastic}"
    rounded: "{rounded.sm}"
    padding: "7px 10px"
  button-selected:
    backgroundColor: "{colors.selected-green}"
    textColor: "#f2f7e2"
    rounded: "{rounded.sm}"
    padding: "7px 10px"
  tree-row:
    backgroundColor: "transparent"
    textColor: "#c8c6b0"
    rounded: "5px"
    padding: "3px 6px"
---

# Design System: Sarge's Plastic Forge

## Overview

**Creative North Star: "The Field Instrument Bench"**

Sarge's Plastic Forge is an operational inspection tool, not a marketing surface. Its visual language takes cues from molded military-plastic field equipment: olive surfaces, recessed panels, restrained typography, and a single signal-orange focus accent. The interface preserves the reference viewer's dense five-region workstation so the model remains the dominant artifact.

The system is deliberately grounded and utilitarian. It avoids cartoon styling, glossy gradients, decorative dashboards, and generic AI-generated app tropes. Texture, animation, and file-tree state are communicated through compact controls and quiet tonal contrast.

**Key Characteristics:**

- Dense field-instrument workstation layout.
- Olive-drab surfaces with deep green-black recesses.
- Green selected states; orange is reserved for focus feedback.
- The viewport remains the visual center of gravity.

## Colors

The palette is a restrained olive field system with plastic text neutrals and a sparse signal accent.

### Primary

- **Molded Olive** (`#a7c47d`): section labels, sliders, and primary selected-state edge.
- **Selected Field Green** (`#4a6b3a`): active toggles, animation cycle, and selected model row.

### Neutral

- **Field Black** (`#111813`): page ground and visual recess.
- **Panel Olive** (`#202920`): primary instrument panels.
- **Panel Deep** (`#131c15`): panel gradient low point.
- **Plastic Text** (`#d9dfcb`): primary readable interface text.
- **Muted Instrument Text** (`#7d8874`): hints and secondary guidance.
- **Olive Border** (`#3b4a3b`): panel and control boundaries.

### Named Rules

**The Signal Rarity Rule.** Signal orange is reserved for focus/attention feedback and must not become a general brand fill.

## Typography

**Display Font:** Segoe UI, Arial, system-ui, sans-serif.

**Body Font:** Segoe UI, Arial, system-ui, sans-serif.

**Character:** Compact, legible, and technical without adopting a monospaced terminal aesthetic.

Hierarchy:

- **Display** (600, `1.12rem`, `1.2`): product title in the header.
- **Body** (400, `0.84rem`, `1.5`): controls, model names, and operational status.
- **Label** (600, `0.7rem`, `1.2`, `1.4px` tracking, uppercase): panel section labels.

**The Quiet Hierarchy Rule.** Use weight, scale, and muted color to establish hierarchy; do not add decorative type treatments.

## Layout

The desktop surface is a fixed viewport grid: a 52px header, a flexible central work row, and an 84px footer, with 8px gaps and 8px outer padding. The work row has 232px left controls, a flexible viewport, and 320px right model browser. Below 1100px, the side rails compress to 200px and 260px. The page itself remains viewport-bound and the model tree owns its scroll.

The left rail uses stacked full-width controls with a two-column speed/reset row. The right rail places the selected model path and file actions above a scrollable tree. The viewport is always the largest central region.

## Elevation & Depth

Depth is conveyed through tonal layering and restrained ambient shadows rather than floating cards. Panels use a dark olive gradient over the field-instrument texture asset, a 1px olive border, and `0 4px 14px rgb(0 0 0 / 50%)`. Hover states brighten the control surface subtly; selected states use green fill and an inset glow.

## Shapes

Panels use gently rounded 10px corners; controls use compact 6px corners; tree rows use 5px corners. Borders are always thin and structural. The tree is clipped inside the right panel and scrolls internally. No pill-shaped UI is used.

## Components

### Buttons

- **Shape:** compact molded controls with 6px corners.
- **Default:** dark olive surface, plastic text, 1px olive border, `7px 10px` padding.
- **Hover / Focus:** background shifts to `#3d483d`, border to `#6b8168`; focus does not use an orange outline.
- **Selected:** `#4a6b3a` fill, `#8fc46e` border, light plastic text, restrained inset glow.

### Model Tree Rows

- **Style:** plain text rows rather than button chrome, with 3px/6px padding and 0.83rem text.
- **Hover:** `#313a31` background and pointer cursor.
- **Selected:** `#3c5c2e` background and light plastic text.
- **Behavior:** rows remain keyboard-accessible through treeitem semantics and Enter/Space activation.

### Panels

- **Corner Style:** 10px.
- **Background:** molded olive gradient over the generated field-instrument texture.
- **Shadow Strategy:** restrained ambient shadow; see Elevation & Depth.
- **Border:** 1px solid `#3b4a3b`.

### File Controls

File labels mirror the original compact button treatment and appear in a two-column row. The selected model path is shown above the actions, followed by the internally scrollable model tree.

## Do's and Don'ts

### Do:

- **Do** keep the viewport visually dominant and the model tree independently scrollable.
- **Do** use green for selected operational states and muted olive for structure.
- **Do** preserve the reference grid, density, and control ordering before adding features.
- **Do** keep tree rows text-led, compact, and pointer-addressable.

### Don't:

- **Don't** use orange as a general hover border or selection fill.
- **Don't** let a large model list change the page height or stretch the viewport.
- **Don't** turn every text row into a large button.
- **Don't** introduce cartoon military imagery, generic gradients, or decorative dashboard widgets.
