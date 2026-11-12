import type { Model } from '../domain/model';
import type { DecodedImage, Pack } from '../domain/formats';

export declare function parseGod(buffer: ArrayBuffer): Model;
export declare function parsePack(buffer: ArrayBuffer): Pack | null;
export declare function packExtract(pack: Pack, baseName: string): Uint8Array | null;
export declare function decodeImage(name: string, bytes: Uint8Array): DecodedImage | null;
