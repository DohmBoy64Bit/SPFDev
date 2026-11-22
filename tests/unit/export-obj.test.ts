import { describe, expect, it } from 'vitest';
import { createObjBundle } from '../../src/export/obj';
import type { Model } from '../../src/domain/model';

const model = (): Model => ({ version: 13, name: 'fixture', radius: 1, center: [0, 0, 0], verts: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), norms: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), uvs: new Float32Array([0, 0, 1, 0, 0, 1]), colors: null, faces: { bucky: new Uint16Array([0]), v: new Uint16Array([0, 1, 2]), n: new Uint16Array([0, 1, 2]), uv: new Uint16Array([0, 1, 2]) }, buckys: [{ flags0: 0, vertCount: 3, indexCount: 3, matName: 'mat', tex0: 'metal', tex1: '', diffuse: [1, 1, 1, 1], teamColor: false }], weights: [], stateMats: [], states: [], anims: [], mesh: { name: 'root', index: 0, renderFlags: 0, matrix: new Float32Array(16), verts: null, norms: null, uvs: null, colors: null, indices: null, children: [], siblings: [] }, numFaces: 1, numVerts: 3 });

describe('OBJ export', () => {
  it('returns a downloadable OBJ bundle containing mesh and material text', () => {
    const artifact = createObjBundle(model(), new Map());
    const text = new TextDecoder().decode(artifact.bytes);
    expect(artifact.filename).toMatch(/\.zip$/);
    expect(text).toContain('PK');
    expect(artifact.warnings).toContain('missing texture: metal');
  });

  it('switches OBJ materials at face boundaries instead of applying one material globally', () => {
    const twoMaterialModel = model();
    twoMaterialModel.verts = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, -1, 0, 0, 0, -1, 0]);
    twoMaterialModel.norms = new Float32Array(18).fill(0); twoMaterialModel.uvs = new Float32Array(12);
    twoMaterialModel.faces = { bucky: new Uint16Array([0, 1]), v: new Uint16Array([0, 1, 2, 3, 4, 5]), n: new Uint16Array([0, 1, 2, 3, 4, 5]), uv: new Uint16Array([0, 1, 2, 3, 4, 5]) };
    twoMaterialModel.buckys.push({ ...twoMaterialModel.buckys[0], matName: 'second', tex0: 'second' });
    const artifact = createObjBundle(twoMaterialModel, new Map());
    const bytes = artifact.bytes;
    const localHeader = new TextDecoder().decode(bytes);
    expect(localHeader).toContain('PK');
    expect(localHeader).toContain('usemtl material_0\nf ');
    expect(localHeader).toContain('usemtl material_1\nf ');
  });
});
