export interface PackEntry {
  name: string;
  offset: number;
  size: number;
}

export interface Pack {
  dirs: string[];
  entries: PackEntry[];
  bytes: Uint8Array;
}

export interface DecodedImage {
  width: number;
  height: number;
  rgba: Uint8Array;
}
