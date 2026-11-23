import type { Model } from '../domain/model';
import type { ExportOptions, PreparedExport } from './types';

function value(array: Float32Array | null, index: number): number {
  return array?.[index] ?? 0;
}
function textureStem(name: string): string {
  return name.replace(/\\/g, '/').split('/').pop()?.replace(/\.[^.]+$/, '').toLowerCase() ?? name.toLowerCase();
}

export function prepareExport(
  model: Model,
  textureLookup: ReadonlyMap<string, { name: string; bytes: Uint8Array }>,
  options: ExportOptions = {},
): PreparedExport {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const materialIndices: number[] = [];
  const warnings: string[] = [];
  const materials = model.buckys.map((bucket, index) => {
    const textureKey = textureStem(bucket.tex0);
    const texture = textureLookup.get(textureKey) ?? textureLookup.get(bucket.tex0);
    if (textureKey && !texture) warnings.push(`missing texture: ${textureKey}`);
    const teamColor = options.teamColor;
    const applyTint = options.applyTeamColor && teamColor && (bucket.teamColor || options.tintAllSurfaces);
    const diffuse: [number, number, number, number] = applyTint
      ? [teamColor[0], teamColor[1], teamColor[2], bucket.diffuse[3]]
      : bucket.diffuse;
    return {
      name: bucket.matName || `material-${index + 1}`,
      textureKey,
      textureName: texture?.name,
      textureBytes: texture?.bytes,
      diffuse,
      teamColor: bucket.teamColor,
      teamColorApplied: Boolean(applyTint),
    };
  });

  const faces = model.faces;
  if (faces) {
    for (let face = 0; face < faces.bucky.length; face += 1) {
      const materialIndex = faces.bucky[face] ?? 0;
      for (let corner = 0; corner < 3; corner += 1) {
        const vertexIndex = faces.v[face * 3 + corner] ?? 0;
        const normalIndex = faces.n[face * 3 + corner] ?? 0;
        const uvIndex = faces.uv[face * 3 + corner] ?? 0;
        positions.push(value(model.verts, vertexIndex * 3), value(model.verts, vertexIndex * 3 + 1), value(model.verts, vertexIndex * 3 + 2));
        normals.push(value(model.norms, normalIndex * 3), value(model.norms, normalIndex * 3 + 1), value(model.norms, normalIndex * 3 + 2));
        uvs.push(value(model.uvs, uvIndex * 2), value(model.uvs, uvIndex * 2 + 1));
        indices.push(indices.length);
        materialIndices.push(materialIndex);
      }
    }
  }

  return {
    positions: new Float32Array(positions), normals: new Float32Array(normals), uvs: new Float32Array(uvs),
    indices: new Uint16Array(indices), materialIndices: new Uint16Array(materialIndices), materials, warnings,
  };
}
