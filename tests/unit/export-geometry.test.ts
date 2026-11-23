import { describe, expect, it } from 'vitest';
import type { Model } from '../../src/domain/model';
import { prepareExport } from '../../src/export/geometry';

function fixture(): Model {
  return {
    version: 13, name: 'fixture', radius: 1, center: [0, 0, 0],
    verts: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    norms: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uvs: new Float32Array([0, 0, 1, 0, 0, 1]), colors: null,
    faces: { bucky: new Uint16Array([0]), v: new Uint16Array([0, 1, 2]), n: new Uint16Array([0, 1, 2]), uv: new Uint16Array([0, 1, 2]) },
    buckys: [{ flags0: 0, vertCount: 3, indexCount: 3, matName: 'mat', tex0: 'metal', tex1: '', diffuse: [1, 1, 1, 1], teamColor: true }],
    weights: [], stateMats: [], states: [], anims: [],
    mesh: { name: 'root', index: 0, renderFlags: 0, matrix: new Float32Array(16), verts: null, norms: null, uvs: null, colors: null, indices: null, children: [], siblings: [] },
    numFaces: 1, numVerts: 3,
  };
}

describe('model export preparation', () => {
  it('flattens indexed faces and maps bucket materials without mutating the model', () => {
    const model = fixture();
    const result = prepareExport(model, new Map([['metal', { name: 'metal.tga', bytes: new Uint8Array([1, 2]) }]]));
    expect([...result.positions]).toEqual([0, 0, 0, 1, 0, 0, 0, 1, 0]);
    expect([...result.indices]).toEqual([0, 1, 2]);
    expect(result.materials).toEqual([expect.objectContaining({ textureKey: 'metal', teamColor: true })]);
    expect(result.warnings).toEqual([]);
    expect(model.faces?.v[1]).toBe(1);
  });

  it('reports a missing texture while retaining the material', () => {
    const result = prepareExport(fixture(), new Map());
    expect(result.materials).toHaveLength(1);
    expect(result.warnings).toContain('missing texture: metal');
  });

  it('applies an explicitly requested team color only to team-color materials', () => {
    const result = prepareExport(fixture(), new Map(), { applyTeamColor: true, teamColor: [0.1, 0.8, 0.2] });
    expect(result.materials[0].diffuse).toEqual([0.1, 0.8, 0.2, 1]);
    expect(result.materials[0].teamColorApplied).toBe(true);
  });
});
