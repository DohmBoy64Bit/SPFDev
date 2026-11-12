import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { firstModel, ingestFiles, loadStatus } from '../../src/application/ingestion';
import { packExtract, parsePack } from '../../src/formats/reference';

function fixture(path: string, type: string) {
  return new File([new Uint8Array([1])], path.split('/').pop(), { type });
}

function packFixture(name: string, payload: Uint8Array) {
  const nameBytes = new TextEncoder().encode(name);
  const fileOffset = 56;
  const entrySize = 4 + 1 + nameBytes.length + 8;
  const dataOffset = fileOffset + entrySize;
  const bytes = new Uint8Array(dataOffset + payload.length);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, 0x4b524f4e, true);
  view.setUint32(16, 1, true);
  view.setUint32(20, fileOffset, true);
  bytes[fileOffset + 4] = nameBytes.length;
  bytes.set(nameBytes, fileOffset + 5);
  view.setUint32(fileOffset + 5 + nameBytes.length, dataOffset, true);
  view.setUint32(fileOffset + 5 + nameBytes.length + 4, payload.length, true);
  bytes.set(payload, dataOffset);
  return bytes;
}

describe('asset ingestion', () => {
  it('classifies model and texture files and selects a root model', async () => {
    const modelBytes = await readFile('Resource/Models/army_riff/army_riff.god');
    const model = new File([modelBytes], 'army_riff.god');
    const texture = fixture('army_riff.tga', 'image/x-tga');
    const assets = await ingestFiles([model, texture]);

    expect(assets.models).toHaveLength(1);
    expect(firstModel(assets)?.model.numFaces).toBeGreaterThan(0);
    expect(assets.textures.has('army_riff')).toBe(true);
  });

  it('parses a pack and extracts entries case-insensitively', () => {
    const payload = new Uint8Array([10, 20, 30, 40]);
    const pack = parsePack(packFixture('ARMY_RIFF.TGA', payload).buffer);
    expect(pack).not.toBeNull();
    expect(pack!.entries).toEqual([{ name: 'ARMY_RIFF.TGA', offset: 82, size: 4 }]);
    expect(Array.from(packExtract(pack!, 'army_riff.tga') ?? [])).toEqual(Array.from(payload));
    expect(packExtract(pack!, 'missing.tga')).toBeNull();
  });

  it('inspects GOD entries inside X packs', async () => {
    const packed = new File([packFixture('embedded/inside.god', new Uint8Array([1, 2, 3]))], 'models.x');
    const assets = await ingestFiles([packed]);
    expect(assets.packs).toHaveLength(1);
    expect(assets.models).toHaveLength(0);
    expect(assets.skipped).toBe(1);
    expect(assets.skippedFiles).toEqual(['embedded/inside.god']);
		expect(loadStatus(assets)).toBe('added 1 pack(s) for texture lookup');
  });
	it('loads the installed Army Men RTS base pack and embedded GOD models', async () => {
		const archiveBytes = await readFile('C:/Program Files (x86)/Steam/steamapps/common/Army Men RTS/base.x');
		const assets = await ingestFiles([new File([archiveBytes], 'base.x')]);
		expect(assets.packs).toHaveLength(1);
		expect(assets.models.length).toBeGreaterThan(0);
		expect(assets.models.some((item) => item.path.includes('grunt_chunk1.god'))).toBe(true);
	});
  it('keeps valid models when a folder contains malformed GOD files', async () => {
    const modelBytes = await readFile('Resource/Models/army_riff/army_riff.god');
    const valid = new File([modelBytes], 'valid.god');
    const invalid = new File([new Uint8Array([1, 2, 3])], 'broken.god');
    const assets = await ingestFiles([valid, invalid]);
    expect(assets.models).toHaveLength(1);
    expect(assets.skipped).toBe(1);
    expect(assets.skippedFiles).toEqual(['broken.god']);
  });
});
