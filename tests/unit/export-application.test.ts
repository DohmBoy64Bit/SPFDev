import { describe, expect, it } from 'vitest';
import { downloadArtifact } from '../../src/application/export';

describe('export download boundary', () => {
  it('revokes the object URL after triggering the download', () => {
    const events: string[] = [];
    downloadArtifact({ filename: 'unit.glb', mimeType: 'model/gltf-binary', bytes: new Uint8Array([1]), warnings: [] }, {
      createObjectURL: () => 'blob:unit', revokeObjectURL: (url) => events.push(`revoke:${url}`), click: (url, name) => events.push(`click:${url}:${name}`),
    });
    expect(events).toEqual(['click:blob:unit:unit.glb', 'revoke:blob:unit']);
  });
});
