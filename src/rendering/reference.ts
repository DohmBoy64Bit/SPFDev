// Compatibility boundary for the reference renderer. These exports are kept
// behind a rendering module so React never imports the shipped implementation
// directly and the port can be swapped after parity tests are in place.
export {
  buildBatches,
  buildMatrices,
  bindBounds,
  skinBatches,
} from '../../Resource/modelviewer/modelviewer_static/skin.js';
export { Renderer } from '../../Resource/modelviewer/modelviewer_static/render.js';
