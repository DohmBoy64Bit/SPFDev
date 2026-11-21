export interface Model {
  version: number;
  name: string;
  radius: number;
  center: [number, number, number];
  verts: Float32Array | null;
  norms: Float32Array | null;
  uvs: Float32Array | null;
  colors: Uint32Array | null;
  faces: ModelFaces | null;
  buckys: MaterialBucket[];
  weights: VertexWeight[];
  stateMats: Float32Array[];
  states: AnimationKey[];
  anims: AnimationCycle[];
  mesh: MeshNode;
  numFaces: number;
  numVerts: number;
}

export interface ModelFaces {
  bucky: Uint16Array;
  v: Uint16Array;
  n: Uint16Array;
  uv: Uint16Array;
}

export interface MaterialBucket {
  flags0: number;
  vertCount: number;
  indexCount: number;
  matName: string;
  tex0: string;
  tex1: string;
  diffuse: [number, number, number, number];
teamColor: boolean;
}

export interface VertexWeight {
  count: number;
  index: [number, number];
  weight: [number, number];
}

export interface AnimationKey {
  frame: number;
  type: number;
  quat: [number, number, number, number];
  pos: [number, number, number];
  scale: [number, number, number];
}

export interface AnimationTrack {
  index: number;
  maxFrame: number;
  keys: AnimationKey[];
}

export interface AnimationCycle {
  name: string;
  maxFrame: number;
  endFrame: number;
  speed: number;
  states: AnimationKey[];
  anims: AnimationTrack[];
}

export interface MeshNode {
  name: string;
  index: number;
  renderFlags: number;
  matrix: Float32Array;
  verts: Float32Array | null;
  norms: Float32Array | null;
  uvs: Float32Array | null;
  colors: Uint32Array | null;
  indices: Uint16Array | null;
  children: MeshNode[];
  siblings: MeshNode[];
}
