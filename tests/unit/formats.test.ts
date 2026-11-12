import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { parseGod } from '../../src/formats/reference';
import { bindBounds, buildBatches, buildMatrices, skinBatches } from '../../src/rendering/reference';

describe('reference format boundary', () => {
  it('parses the supplied Army Riff model fixture', async () => {
    const bytes = await readFile('Resource/Models/army_riff/army_riff.god');
    const model = parseGod(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));

    expect(model.numVerts).toBeGreaterThan(0);
    expect(model.numFaces).toBeGreaterThan(0);
    expect(model.mesh).toBeDefined();

    const batches = buildBatches(model);
    const matrices = buildMatrices(model, null, 0, false);
    const skinned = skinBatches(model, batches, matrices);
    expect(bindBounds(model, batches)?.sphereRadius).toBeGreaterThan(0);
    expect(skinned.length).toBeGreaterThan(0);
  });

  it('rejects a truncated model with a useful error', () => {
    expect(() => parseGod(new ArrayBuffer(4))).toThrow(/too small/i);
  });
});
