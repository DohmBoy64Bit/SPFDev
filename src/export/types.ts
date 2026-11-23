export interface ExportMaterial {
  name: string;
  textureKey: string;
  textureName?: string;
  textureBytes?: Uint8Array;
  diffuse: [number, number, number, number];
  teamColor: boolean;
  teamColorApplied: boolean;
}

export interface PreparedExport {
  positions: Float32Array;
  normals: Float32Array;
  uvs: Float32Array;
  indices: Uint16Array;
  materialIndices: Uint16Array;
  materials: ExportMaterial[];
  warnings: string[];
}

export interface ExportOptions {
  applyTeamColor?: boolean;
  teamColor?: readonly [number, number, number] | null;
  tintAllSurfaces?: boolean;
}

export interface ExportArtifact {
  filename: string;
  mimeType: string;
  bytes: Uint8Array;
  warnings: string[];
}
