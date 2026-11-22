import type { Model } from '../domain/model';
import { prepareExport } from './geometry';
import { zipStore } from './zip';
import type { ExportArtifact } from './types';

export function createObjBundle(model: Model, textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>): ExportArtifact {
  const prepared = prepareExport(model, textureLookup); const obj: string[] = [`mtllib ${model.name || 'model'}.mtl`, `o ${model.name || 'model'}`];
  for (let i = 0; i < prepared.positions.length; i += 3) obj.push(`v ${prepared.positions[i]} ${prepared.positions[i + 1]} ${prepared.positions[i + 2]}`);
  for (let i = 0; i < prepared.uvs.length; i += 2) obj.push(`vt ${prepared.uvs[i]} ${1 - prepared.uvs[i + 1]}`);
  for (let i = 0; i < prepared.normals.length; i += 3) obj.push(`vn ${prepared.normals[i]} ${prepared.normals[i + 1]} ${prepared.normals[i + 2]}`);
  const mtl: string[] = [];
  prepared.materials.forEach((material, index) => { mtl.push(`newmtl material_${index}`, `Kd ${material.diffuse[0]} ${material.diffuse[1]} ${material.diffuse[2]}`, `# teamColor ${material.teamColor}`); if (material.textureName) { mtl.push(`map_Kd ${material.textureName}`); } });
  let previousMaterial = -1;
  for (let i = 0; i < prepared.indices.length; i += 3) {
    const materialIndex = prepared.materialIndices[i] ?? 0;
    if (materialIndex !== previousMaterial) { obj.push(`usemtl material_${materialIndex}`); previousMaterial = materialIndex; }
    const a = prepared.indices[i] + 1, b = prepared.indices[i + 1] + 1, c = prepared.indices[i + 2] + 1;
    obj.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`);
  }
  const entries: Array<{ name: string; bytes: Uint8Array }> = [{ name: `${model.name || 'model'}.obj`, bytes: new TextEncoder().encode(obj.join('\n')) }, { name: `${model.name || 'model'}.mtl`, bytes: new TextEncoder().encode(mtl.join('\n')) }];
  for (const material of prepared.materials) if (material.textureName && material.textureBytes) entries.push({ name: material.textureName, bytes: material.textureBytes });
  return { filename: `${model.name || 'model'}.zip`, mimeType: 'application/zip', bytes: zipStore(entries), warnings: prepared.warnings };
}
