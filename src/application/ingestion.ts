import type { Pack } from '../domain/formats';
import type { Model } from '../domain/model';
import { packExtract, parseGod, parsePack } from '../formats/reference';

export interface LoadedModel {
  path: string;
  file: File;
  model: Model;
}

export interface IngestedAssets {
  models: LoadedModel[];
  textures: Map<string, { name: string; bytes: Uint8Array }>;
  packs: Pack[];
  skipped: number;
skippedFiles: string[];
}
export function loadStatus(assets: IngestedAssets): string {
if (assets.models.length) return `loaded ${assets.models.length} model${assets.models.length === 1 ? '' : 's'}`;
if (assets.packs.length) return `added ${assets.packs.length} pack(s) for texture lookup`;
if (assets.textures.size) return `loaded ${assets.textures.size} texture${assets.textures.size === 1 ? '' : 's'}`;
return 'no .god models found';
}

function stemOf(path: string) {
  const base = path.replace(/\\/g, '/').split('/').pop() ?? path;
  const dot = base.lastIndexOf('.');
  return (dot === -1 ? base : base.slice(0, dot)).toLowerCase();
}

export async function ingestFiles(files: File[]): Promise<IngestedAssets> {
const assets: IngestedAssets = { models: [], textures: new Map(), packs: [], skipped: 0, skippedFiles: [] };
  for (const file of files) {
    const path = file.webkitRelativePath || file.name;
    const lower = file.name.toLowerCase();
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (lower.endsWith('.god')) {
      try {
        assets.models.push({ path, file, model: parseGod(bytes.buffer) as unknown as Model });
      } catch {
        assets.skipped += 1;
assets.skippedFiles.push(path);
      }
    } else if (lower.endsWith('.tga') || lower.endsWith('.bmp')) {
      assets.textures.set(stemOf(file.name), { name: file.name, bytes });
    } else if (lower.endsWith('.x') || lower.endsWith('.x-e')) {
      const pack = parsePack(bytes.buffer);
      if (pack) {
        assets.packs.push(pack as unknown as Pack);
        for (const entry of pack.entries) {
          if (!entry.name.toLowerCase().endsWith('.god')) continue;
          const modelBytes = packExtract(pack, entry.name);
          if (!modelBytes) continue;
          try {
            const modelFile = new File([modelBytes], entry.name, { type: 'application/octet-stream' });
          const modelBuffer = modelBytes.buffer.slice(modelBytes.byteOffset, modelBytes.byteOffset + modelBytes.byteLength);
          assets.models.push({ path: path + '/' + entry.name, file: modelFile, model: parseGod(modelBuffer) as unknown as Model });
          } catch {
            assets.skipped += 1;
assets.skippedFiles.push(path + '/' + entry.name);
          }
        }
      }
    }
  }
  assets.models.sort((a, b) => a.path.localeCompare(b.path));
  return assets;
}

export function firstModel(assets: IngestedAssets) {
  return assets.models.find((item) => !item.path.includes('/')) ?? assets.models[0] ?? null;
}
