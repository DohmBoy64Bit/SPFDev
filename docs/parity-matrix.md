# 1.0 parity matrix

Status labels: `implemented` means code exists and has focused automated coverage; `browser-verified` means a controlled browser check has observed it; `pending` means the behavior is not yet complete or verified.

| Reference behavior | Current status | Evidence / test | Notes |
|---|---|---|---|
| Header and five-region layout | browser-verified | CUA local browser inspection; `tests/unit/smoke.test.tsx` | Layout structure matches reference regions; theme is still an early pass. |
| `.god` file parsing | implemented | `tests/unit/formats.test.ts` with `army_riff.god` | Uses compatibility boundary to shipped reference parser. |
| Truncated model error | implemented | `tests/unit/formats.test.ts` | Safe error is exposed by application load path. |
| Batch construction, matrices, skinning, bounds | implemented | `tests/unit/formats.test.ts` | Uses reference compatibility core behind rendering boundary. |
| WebGL2 renderer initialization | browser-verified | `tests/browser/parity.spec.ts`; REA replay evidence | Browser fixture test confirms model upload, canvas sizing, and a live WebGL2 context. |
| File loading and metadata | browser-verified | `tests/unit/smoke.test.tsx`, `tests/browser/parity.spec.ts` | Single and multi-file input updates metadata, status, and model rows. |
| Animation cycle selection/playback | browser-verified | `tests/browser/parity.spec.ts` with `prop_doll.god` | Browser test confirms a real animated fixture exposes cycles and that playback starts enabled. |
| Timeline scrubbing | browser-verified | `tests/browser/parity.spec.ts` with `prop_doll.god` | Browser test changes the live timeline and confirms scrubbing pauses playback; the empty-animation branch is also covered by `army_riff.god`. |
| Wireframe/textures/lighting toggles | browser-verified | `tests/browser/parity.spec.ts` | Real fixture browser test toggles all three controls and verifies keyboard parity; texture status reports decoded texture names when present. |
| Orbit, right-drag pan, wheel zoom, reset | browser-verified (input path) | `tests/browser/parity.spec.ts` | Browser test observes pointer-move and wheel events on the live canvas and exercises reset; rendered-pixel equality is intentionally not used as a WebGL oracle. |
| Keyboard shortcuts | browser-verified | `tests/browser/parity.spec.ts` | `W` and Space are observed against the live app. |
| Local settings persistence | browser-verified | `tests/browser/parity.spec.ts` | Wireframe and playback-speed settings survive a page reload. |
| Folder tree and folder selection | browser-verified | `tests/unit/model-tree.test.tsx`, `tests/unit/smoke.test.tsx`, `tests/browser/parity.spec.ts` | Nested folders are grouped with native expandable details; the real extracted `base` folder loads valid models while reporting malformed files skipped. |
| Drag-and-drop | browser-verified | `tests/browser/parity.spec.ts` | Native `DataTransfer` drop of a real `.god` reaches the document handler and populates the model tree. |
| TGA/BMP texture loading and pack lookup | browser-verified (TGA) | `tests/unit/ingestion.test.ts`; `tests/browser/parity.spec.ts` | Browser uploads `army_riff.god` with its matching TGA and observes the texture status; pack lookup remains unit/application covered. |
| Responsive behavior and accessibility review | partial | responsive CSS, semantic controls; `tests/browser/parity.spec.ts` | Narrow 640px shell visibility is browser-verified; a full accessibility audit remains. |

This matrix deliberately does not claim full 1.0 parity yet.
