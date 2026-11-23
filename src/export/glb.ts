import type { Model } from '../domain/model';
import { prepareExport } from './geometry';
import type { ExportArtifact, ExportOptions } from './types';
import { decodeImage } from '../formats/reference';
import { encodePng } from './png';

const encoder = new TextEncoder();
const align4 = (value: number) => (value + 3) & ~3;

function minMax(values: Float32Array, stride: number): { min: number[]; max: number[] } {
  const min = Array.from({ length: stride }, () => Infinity);
  const max = Array.from({ length: stride }, () => -Infinity);
  for (let i = 0; i < values.length; i += stride) for (let j = 0; j < stride; j += 1) {
    min[j] = Math.min(min[j], values[i + j]); max[j] = Math.max(max[j], values[i + j]);
  }
  return { min, max };
}

export function createGlb(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>, options: ExportOptions = {}): ExportArtifact {
  const prepared = prepareExport(model, textureLookup, options);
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
