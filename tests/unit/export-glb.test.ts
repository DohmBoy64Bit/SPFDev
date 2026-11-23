import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Model } from '../../src/domain/model';
import { createGlb } from '../../src/export/glb';
import { parseGod } from '../../src/formats/reference';

const model = (): Model => ({
  version: 13, name: 'fixture', radius: 1, center: [0, 0, 0],
  verts: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), norms: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), uvs: new Float32Array([0, 0, 1, 0, 0, 1]), colors: null,
  faces: { bucky: new Uint16Array([0]), v: new Uint16Array([0, 1, 2]), n: new Uint16Array([0, 1, 2]), uv: new Uint16Array([0, 1, 2]) },
  buckys: [{ flags0: 0, vertCount: 3, indexCount: 3, matName: 'mat', tex0: '', tex1: '', diffuse: [1, 1, 1, 1], teamColor: true }], weights: [], stateMats: [], states: [], anims: [],
  mesh: { name: 'root', index: 0, renderFlags: 0, matrix: new Float32Array(16), verts: null, norms: null, uvs: null, colors: null, indices: null, children: [], siblings: [] }, numFaces: 1, numVerts: 3,
});

describe('GLB export', () => {
  it('writes a valid binary glTF shell with mesh attributes and team metadata', () => {
    const artifact = createGlb(model(), new Map());
    const view = new DataView(artifact.bytes.buffer, artifact.bytes.byteOffset, artifact.bytes.byteLength);
    expect(view.getUint32(0, true)).toBe(0x46546c67);
    expect(view.getUint32(4, true)).toBe(2);
    const jsonLength = view.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(artifact.bytes.slice(20, 20 + jsonLength)));
    expect(json.asset.version).toBe('2.0');
    expect(json.meshes[0].primitives[0].attributes).toEqual(expect.objectContaining({ POSITION: expect.any(Number), NORMAL: expect.any(Number), TEXCOORD_0: expect.any(Number) }));
    expect(json.materials[0].extras.teamColor).toBe(true);
    expect(json.accessors[json.meshes[0].primitives[0].attributes.POSITION].min).toEqual([0, 0, 0]);
  });

  it('embeds a real Army Men texture without overflowing the call stack', () => {
    const god = fs.readFileSync(path.resolve('Resource/Models/army_riff/army_riff.god'));
    const tga = fs.readFileSync(path.resolve('Resource/Models/army_riff/army_riff.tga'));
    const parsed = parseGod(god.buffer.slice(god.byteOffset, god.byteOffset + god.byteLength));
    const artifact = createGlb(parsed, new Map([['army_riff', { name: 'army_riff.tga', bytes: new Uint8Array(tga) }]]));
    const jsonLength = new DataView(artifact.bytes.buffer, artifact.bytes.byteOffset, artifact.bytes.byteLength).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(artifact.bytes.slice(20, 20 + jsonLength)));
    expect(json.images.length).toBeGreaterThan(0);
    expect(json.images[0].mimeType).toBe('image/png');
    expect(json.materials.some((material: { pbrMetallicRoughness: { baseColorTexture?: { index: number } } }) => material.pbrMetallicRoughness.baseColorTexture?.index !== undefined)).toBe(true);
  });

  it('writes the selected team color into the exported material factor', () => {
    const artifact = createGlb(model(), new Map(), { applyTeamColor: true, teamColor: [0.1, 0.8, 0.2] });
    const jsonLength = new DataView(artifact.bytes.buffer, artifact.bytes.byteOffset, artifact.bytes.byteLength).getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(artifact.bytes.slice(20, 20 + jsonLength)));
    expect(json.materials[0].pbrMetallicRoughness.baseColorFactor).toEqual([0.1, 0.8, 0.2, 1]);
  });
});
