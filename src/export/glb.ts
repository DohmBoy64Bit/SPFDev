import type { Model } from '../domain/model';
import { prepareExport } from './geometry';
import type { ExportArtifact } from './types';
import { decodeImage } from '../formats/reference';

const encoder = new TextEncoder();
const align4 = (value: number) => (value + 3) & ~3;
function crc32(bytes: Uint8Array): number { let c = 0xffffffff; for (const byte of bytes) { c ^= byte; for (let i = 0; i < 8; i += 1) c = (c & 1) ? 0xedb88320 ^ (c >>> 1) : c >>> 1; } return (c ^ 0xffffffff) >>> 0; }
function pngChunk(name: string, data: Uint8Array): Uint8Array { const type = encoder.encode(name), out = new Uint8Array(12 + data.length), view = new DataView(out.buffer); view.setUint32(0, data.length); out.set(type, 4); out.set(data, 8); view.setUint32(8 + data.length, crc32(out.slice(4, 8 + data.length))); return out; }
function encodePng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const scan = new Uint8Array(height * (width * 4 + 1)); for (let y = 0; y < height; y += 1) { scan[y * (width * 4 + 1)] = 0; scan.set(rgba.slice(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1); }
  const deflate: number[] = [0x78, 0x01]; let offset = 0; while (offset < scan.length) { const size = Math.min(65535, scan.length - offset); const final = offset + size >= scan.length; deflate.push(final ? 1 : 0, size & 255, size >>> 8, (~size) & 255, (~size >>> 8) & 255); for (let index = offset; index < offset + size; index += 1) deflate.push(scan[index]); offset += size; }
  let a = 1, b = 0; for (const byte of scan) { a = (a + byte) % 65521; b = (b + a) % 65521; } deflate.push((b >>> 8) & 255, b & 255, (a >>> 8) & 255, a & 255);
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]); const header = new Uint8Array(13); const hv = new DataView(header.buffer); hv.setUint32(0, width); hv.setUint32(4, height); header[8] = 8; header[9] = 6; const idat = new Uint8Array(deflate); const result = new Uint8Array(signature.length + 25 + 12 + idat.length + 12); let cursor = 0; result.set(signature, cursor); cursor += signature.length; result.set(pngChunk('IHDR', header), cursor); cursor += 25; result.set(pngChunk('IDAT', idat), cursor); cursor += 12 + idat.length; result.set(pngChunk('IEND', new Uint8Array()), cursor); return result;
}

function minMax(values: Float32Array, stride: number): { min: number[]; max: number[] } {
  const min = Array.from({ length: stride }, () => Infinity);
  const max = Array.from({ length: stride }, () => -Infinity);
  for (let i = 0; i < values.length; i += stride) for (let j = 0; j < stride; j += 1) {
    min[j] = Math.min(min[j], values[i + j]); max[j] = Math.max(max[j], values[i + j]);
  }
  return { min, max };
}

export function createGlb(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>): ExportArtifact {
  const prepared = prepareExport(model, textureLookup);
  const chunks: Uint8Array[] = [];
  let binLength = 0;
  const bufferViews: Array<Record<string, number>> = [];
  const accessors: Array<Record<string, unknown>> = [];
  const append = (bytes: Uint8Array, target?: number) => {
    const offset = binLength;
    const padded = align4(bytes.length);
    const out = new Uint8Array(padded);
    out.set(bytes);
    chunks.push(out); binLength += padded;
    const view: Record<string, number> = { buffer: 0, byteOffset: offset, byteLength: bytes.length };
    if (target) view.target = target;
    const index = bufferViews.push(view) - 1;
    return index;
  };
  const addAccessor = (bytes: Uint8Array, componentType: number, count: number, type: string, extra: Record<string, unknown> = {}, target?: number) => {
    const bufferView = append(bytes, target);
    return accessors.push({ bufferView, componentType, count, type, ...extra }) - 1;
  };
  const positions = addAccessor(new Uint8Array(prepared.positions.buffer), 5126, prepared.positions.length / 3, 'VEC3', minMax(prepared.positions, 3), 34962);
  const normals = addAccessor(new Uint8Array(prepared.normals.buffer), 5126, prepared.normals.length / 3, 'VEC3', {}, 34962);
  const uvs = addAccessor(new Uint8Array(prepared.uvs.buffer), 5126, prepared.uvs.length / 2, 'VEC2', {}, 34962);

  const primitives = prepared.materials.map((material, materialIndex) => {
    const localIndices = prepared.indices.filter((_, index) => prepared.materialIndices[index] === materialIndex);
    const indexAccessor = addAccessor(new Uint8Array(localIndices.buffer), 5123, localIndices.length, 'SCALAR', {}, 34963);
    return { attributes: { POSITION: positions, NORMAL: normals, TEXCOORD_0: uvs }, indices: indexAccessor, material: materialIndex, mode: 4 };
  });
  const images: Array<Record<string, number | string>> = []; const textures: Array<Record<string, number>> = []; const textureByMaterial: Array<number | undefined> = [];
  prepared.materials.forEach((material, index) => { if (!material.textureBytes || !material.textureName) return; const decoded = decodeImage(material.textureName, material.textureBytes); if (!decoded) return; const view = append(encodePng(decoded.width, decoded.height, decoded.rgba)); const image = images.push({ bufferView: view, mimeType: 'image/png', name: material.textureName }) - 1; textureByMaterial[index] = textures.push({ source: image }) - 1; });
  const json = {
    asset: { version: '2.0', generator: "Sarge's Plastic Forge" },
    scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: model.name || 'model' }],
    meshes: [{ name: model.name || 'model', primitives }],
    materials: prepared.materials.map((material, index) => ({ name: material.name, pbrMetallicRoughness: { baseColorFactor: material.diffuse, metallicFactor: 0, roughnessFactor: 0.85, ...(textureByMaterial[index] !== undefined ? { baseColorTexture: { index: textureByMaterial[index] } } : {}) }, extras: { teamColor: material.teamColor, textureKey: material.textureKey } })),
    images, textures,
    accessors, bufferViews, buffers: [{ byteLength: binLength }],
  };
  const jsonBytes = encoder.encode(JSON.stringify(json));
  const jsonPadded = new Uint8Array(align4(jsonBytes.length)); jsonPadded.fill(0x20); jsonPadded.set(jsonBytes);
  const bin = new Uint8Array(binLength); let cursor = 0; for (const chunk of chunks) { bin.set(chunk, cursor); cursor += chunk.length; }
  const total = 12 + 8 + jsonPadded.length + 8 + bin.length;
  const bytes = new Uint8Array(total); const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x46546c67, true); view.setUint32(4, 2, true); view.setUint32(8, total, true);
  view.setUint32(12, jsonPadded.length, true); view.setUint32(16, 0x4e4f534a, true); bytes.set(jsonPadded, 20);
  const binHeader = 20 + jsonPadded.length; view.setUint32(binHeader, bin.length, true); view.setUint32(binHeader + 4, 0x004e4942, true); bytes.set(bin, binHeader + 8);
  return { filename: `${model.name || 'model'}.glb`, mimeType: 'model/gltf-binary', bytes, warnings: prepared.warnings };
}
