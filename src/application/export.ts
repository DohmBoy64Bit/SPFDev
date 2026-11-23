import type { Model } from '../domain/model';
import { createGlb } from '../export/glb';
import { createObjBundle } from '../export/obj';
import type { ExportArtifact, ExportOptions } from '../export/types';

export type ExportFormat = 'glb' | 'obj';

export function exportModel(model: Model, textures: ReadonlyMap<string, { name: string; bytes: Uint8Array }>, format: ExportFormat, options: ExportOptions = {}): ExportArtifact {
if (format === 'glb') return createGlb(model, textures, options);
if (format === 'obj') return createObjBundle(model, textures, options);
  throw new Error(`unsupported export format: ${format satisfies never}`);
}

export interface DownloadDependencies {
  createObjectURL: (blob: Blob) => string;
  revokeObjectURL: (url: string) => void;
  click: (url: string, filename: string) => void;
}

export function downloadArtifact(artifact: ExportArtifact, deps: DownloadDependencies = {
  createObjectURL: (blob) => URL.createObjectURL(blob),
  revokeObjectURL: (url) => URL.revokeObjectURL(url),
  click: (url, filename) => { const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename; anchor.click(); },
}): void {
  const copy = new Uint8Array(artifact.bytes);
  const url = deps.createObjectURL(new Blob([copy.buffer as ArrayBuffer], { type: artifact.mimeType }));
  try { deps.click(url, artifact.filename); } finally { deps.revokeObjectURL(url); }
}
