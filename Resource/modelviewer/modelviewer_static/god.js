const BLOCK_ID = 0x42434f44;
const PACK_ID = 0x4b524f4e;

const MK = {
  MATERIAL: 0x9709513e,
  TEXTURE: 0x7951fc0b,
  TEXTURE0: 0xf644cb33,
  TEXTURE1: 0xf285d684,
  MRM: 0xf18f2bde,
  CHILD: 0xf74c51ee,
  SIBLING: 0xb8990880,
  ENDMESH: 0xa93eb864,
  ENDROOT: 0xe3bb47f1,
};

const CRC_TABLE = (() =>
{
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++)
  {
    let c = i << 24;
    for (let k = 0; k < 8; k++)
    {
      c = c & 0x80000000 ? ((c << 1) ^ 0x04c11db7) >>> 0 : (c << 1) >>> 0;
    }
    t[i] = c >>> 0;
  }
  return t;
})();

export function crcStr(s)
{
  let crc = 0xffffffff;
  const low = s.toLowerCase();
  for (let i = 0; i < low.length; i++)
  {
    const b = low.charCodeAt(i) & 0xff;
    crc = (((crc << 8) >>> 0) ^ CRC_TABLE[((crc >>> 24) ^ b) & 0xff]) >>> 0;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

class Reader
{
  constructor(buf)
  {
    this.d = new DataView(buf);
    this.p = 0;
    this.ok = true;
  }

  need(k)
  {
    if (this.p + k > this.d.byteLength)
    {
      this.ok = false;
      return false;
    }
    return true;
  }

  u8()
  {
    if (!this.need(1))
    {
      return 0;
    }
    return this.d.getUint8(this.p++);
  }

  u16()
  {
    if (!this.need(2))
    {
      return 0;
    }
    const v = this.d.getUint16(this.p, true);
    this.p += 2;
    return v;
  }

  u32()
  {
    if (!this.need(4))
    {
      return 0;
    }
    const v = this.d.getUint32(this.p, true);
    this.p += 4;
    return v;
  }

  f32()
  {
    if (!this.need(4))
    {
      return 0;
    }
    const v = this.d.getFloat32(this.p, true);
    this.p += 4;
    return v;
  }

  raw(k)
  {
    if (!this.need(k))
    {
      return null;
    }
    const r = new Uint8Array(this.d.buffer, this.d.byteOffset + this.p, k);
    this.p += k;
    return r;
  }

  skip(k)
  {
    if (this.need(k))
    {
      this.p += k;
    }
  }

  peek()
  {
    if (!this.need(4))
    {
      return 0;
    }
    return this.d.getUint32(this.p, true);
  }

  str()
  {
    const n = this.u16();
    if (!this.ok || !n)
    {
      return '';
    }
    const b = this.raw(n);
    if (!b)
    {
      return '';
    }
    let s = '';
    for (let i = 0; i < n && b[i]; i++)
    {
      s += String.fromCharCode(b[i]);
    }
    return s;
  }
}

function readFloats(r, count)
{
  const out = new Float32Array(count);
  for (let i = 0; i < count; i++)
  {
    out[i] = r.f32();
  }
  return out;
}

function meshRootVersion(key)
{
  for (let i = 1; i <= 32; i++)
  {
    if (crcStr('MeshRoot ' + i + '.0') === key)
    {
      return i;
    }
  }
  return 0;
}

function loadBucket(r, ver)
{
  const b = {
    flags0: r.u32(),
    vertCount: r.u32(),
    indexCount: r.u32(),
    matName: '',
    tex0: '',
    tex1: '',
    diffuse: [1, 1, 1, 1],
    teamColor: false,
  };

  if (r.peek() === MK.MATERIAL)
  {
    r.skip(4);
    b.matName = r.str();
    for (let i = 0; i < 4; i++)
    {
      b.diffuse[i] = r.f32();
    }
    r.skip(16);
    r.skip(4);
    r.skip(16);
    r.skip(16);
  }

  if (ver > 1)
  {
    if (r.peek() === MK.TEXTURE0)
    {
      r.skip(4);
      b.tex0 = r.str();
      r.u32();
      r.u32();
    }
    if (r.peek() === MK.TEXTURE1)
    {
      r.skip(4);
      b.tex1 = r.str();
      r.u32();
      r.u32();
    }
    b.teamColor = r.u32() !== 0;
    r.u32();
    r.u32();
  }
  else if (r.peek() === MK.TEXTURE)
  {
    r.skip(4);
    b.tex0 = r.str();
    r.u32();
    r.u32();
  }
  return b;
}

function loadVertIndex(r)
{
  const count = r.u32();
  const n = count > 2 ? 2 : count;
  const w = { count: n, index: [0, 0], weight: [1, 0] };
  for (let i = 0; i < n; i++)
  {
    w.weight[i] = r.f32();
    w.index[i] = r.u16();
  }
  if (count > 2)
  {
    r.skip(6 * (count - 2));
  }
  return w;
}

function loadAnimKey(r, ver)
{
  const k = {
    frame: r.f32(),
    type: r.u32(),
    quat: [1, 0, 0, 0],
    pos: [0, 0, 0],
    scale: [1, 1, 1],
  };
  for (let i = 0; i < 4; i++)
  {
    k.quat[i] = r.f32();
  }
  for (let i = 0; i < 3; i++)
  {
    k.pos[i] = r.f32();
  }
  if (ver > 1)
  {
    for (let i = 0; i < 3; i++)
    {
      k.scale[i] = r.f32();
    }
  }
  return k;
}

function loadAnimCycle(r, ver)
{
  const a = {
    name: r.str(),
    maxFrame: 0,
    endFrame: 0,
    speed: 0,
    states: [],
    anims: [],
  };
  r.u32();
  a.maxFrame = r.f32();
  a.endFrame = r.f32();
  a.speed = r.f32();

  if (ver > 1)
  {
    if (ver >= 5)
    {
      r.f32();
    }
    r.f32();
    r.skip(28);
  }
  else
  {
    r.skip(4);
    r.skip(80);
  }

  const states = r.u32();
  for (let i = 0; i < states && r.ok; i++)
  {
    a.states.push(loadAnimKey(r, ver));
  }

  const animCount = r.u32();
  for (let i = 0; i < animCount && r.ok; i++)
  {
    const an = { index: r.u32(), maxFrame: r.f32(), keys: [] };
    const k = r.u32();
    for (let j = 0; j < k && r.ok; j++)
    {
      an.keys.push(loadAnimKey(r, ver));
    }
    a.anims.push(an);
  }
  return a;
}

function loadVertGroup(r, ver)
{
  r.skip(16);
  if (r.peek() === MK.MATERIAL)
  {
    r.skip(4);
    r.str();
    r.skip(16);
    r.skip(16);
    r.skip(4);
    r.skip(16);
    r.skip(16);
  }
  if (r.peek() === MK.TEXTURE)
  {
    r.skip(4);
    r.str();
    r.u32();
    r.u32();
  }
}

function loadMRM(r, ver)
{
  const vertCount = r.u32();
  r.skip(12);
  r.u32();
  r.u32();
  r.u32();
  if (ver >= 7)
  {
    r.u32();
  }
  for (let i = 0; i < vertCount && r.ok; i++)
  {
    r.skip(12);
    const fc = r.u32();
    r.skip(16 * fc);
  }
}

function loadMesh(r, ver)
{
  const m = {
    name: r.str(),
    index: r.u32(),
    renderFlags: r.u32(),
    matrix: new Float32Array(16),
    verts: null,
    norms: null,
    uvs: null,
    colors: null,
    indices: null,
    children: [],
    siblings: [],
  };
  r.skip(80);

  const mat = r.raw(64);
  if (!mat)
  {
    throw new Error('truncated mesh transform at 0x' + r.p.toString(16));
  }
  const mdv = new DataView(mat.buffer, mat.byteOffset, 64);
  for (let i = 0; i < 16; i++)
  {
    m.matrix[i] = mdv.getFloat32(i * 4, true);
  }

  let hasLocal = true;
  if (ver >= 10)
  {
    hasLocal = r.u32() !== 0;
  }

  if (hasLocal)
  {
    const nv = r.u32();
    const vb = r.raw(12 * nv);
    m.verts = vb ? new Float32Array(vb.buffer.slice(vb.byteOffset, vb.byteOffset + 12 * nv)) : null;
    const nn = r.u32();
    const nb = r.raw(12 * nn);
    m.norms = nb ? new Float32Array(nb.buffer.slice(nb.byteOffset, nb.byteOffset + 12 * nn)) : null;
    const nu = r.u32();
    const ub = r.raw(8 * nu);
    m.uvs = ub ? new Float32Array(ub.buffer.slice(ub.byteOffset, ub.byteOffset + 8 * nu)) : null;
    const nc = r.u32();
    const cb = r.raw(4 * nc);
    m.colors = cb ? new Uint32Array(cb.buffer.slice(cb.byteOffset, cb.byteOffset + 4 * nc)) : null;
    const ng = r.u32();
    if (ng > 100000)
    {
      throw new Error('bad vertex group count');
    }
    for (let i = 0; i < ng && r.ok; i++)
    {
      loadVertGroup(r, ver);
    }
    const ni = r.u32();
    const ib = r.raw(2 * ni);
    m.indices = ib ? new Uint16Array(ib.buffer.slice(ib.byteOffset, ib.byteOffset + 2 * ni)) : null;
  }

  if (!r.ok)
  {
    throw new Error('truncated mesh data at 0x' + r.p.toString(16));
  }

  while (r.peek() === MK.CHILD)
  {
    r.skip(4);
    const c = loadMesh(r, ver);
    if (!c)
    {
      throw new Error('bad child mesh');
    }
    m.children.push(c);
  }

  if (r.u32() !== MK.ENDMESH)
  {
    throw new Error('expected EndOfMesh at 0x' + (r.p - 4).toString(16));
  }

  while (r.peek() === MK.SIBLING)
  {
    r.skip(4);
    const s = loadMesh(r, ver);
    if (!s)
    {
      throw new Error('bad sibling mesh');
    }
    m.siblings.push(s);
  }
  return m;
}

export function parseGod(arrayBuffer)
{
  const file = arrayBuffer;
  if (file.byteLength < 44)
  {
    throw new Error('file is too small to be a .god');
  }

  const head = new Reader(file);
  if (head.u32() !== BLOCK_ID)
  {
    throw new Error('not a DOCB block file');
  }
  head.u32();
  const count = head.u32();
  head.skip(32);
  if (!count || count > 64)
  {
    throw new Error('bad block count');
  }

  let blob = null;
  let version = 0;

  for (let i = 0; i < count; i++)
  {
    const key = head.u32();
    const size = head.u32();
    const start = head.p;
    head.skip(size);
    if (!head.ok)
    {
      break;
    }
    const v = meshRootVersion(key);
    if (v && !blob)
    {
      blob = new Uint8Array(file, start, size);
      version = v;
    }
  }

  if (!blob)
  {
    throw new Error('no MeshRoot block found');
  }

  const r = new Reader(blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength));
  const model = {
    version,
    name: r.str(),
    radius: 1,
    center: [0, 0, 0],
    verts: null,
    norms: null,
    uvs: null,
    colors: null,
    faces: null,
    buckys: [],
    weights: [],
    stateMats: [],
    states: [],
    anims: [],
    mesh: null,
    numFaces: 0,
    numVerts: 0,
  };

  const bnd = readFloats(r, 7);
  model.radius = bnd[0];
  model.center = [bnd[4], bnd[5], bnd[6]];

  r.f32();
  r.u32();
  r.u32();
  if (version > 1)
  {
    r.u32();
    r.u32();
  }
  if (version > 12)
  {
    r.skip(4);
  }
  if (version > 11)
  {
    r.skip(20);
  }
  if (version > 5)
  {
    r.u32();
    r.u32();
  }
  if (version > 8)
  {
    r.skip(4);
  }
  r.skip(4);
  if (version > 7)
  {
    r.skip(4);
  }

  const nv = r.u32();
  const vp = r.raw(12 * nv);
  if (!vp)
  {
    throw new Error('truncated vertex array');
  }
  model.verts = new Float32Array(vp.buffer.slice(vp.byteOffset, vp.byteOffset + 12 * nv));

  const nn = r.u32();
  const np = r.raw(12 * nn);
  if (!np)
  {
    throw new Error('truncated normal array');
  }
  model.norms = new Float32Array(np.buffer.slice(np.byteOffset, np.byteOffset + 12 * nn));

  const nu = r.u32();
  const up = r.raw(8 * nu);
  if (!up)
  {
    throw new Error('truncated uv array');
  }
  model.uvs = new Float32Array(up.buffer.slice(up.byteOffset, up.byteOffset + 8 * nu));

  const nc = r.u32();
  const cp = r.raw(4 * nc);
  if (!cp)
  {
    throw new Error('truncated colour array');
  }
  model.colors = new Uint32Array(cp.buffer.slice(cp.byteOffset, cp.byteOffset + 4 * nc));

  const nf = r.u32();
  const fp = r.raw(20 * nf);
  if (!fp)
  {
    throw new Error('truncated face array');
  }

  const dv = new DataView(fp.buffer, fp.byteOffset, 20 * nf);
  const faces = {
    bucky: new Uint16Array(nf),
    v: new Uint16Array(nf * 3),
    n: new Uint16Array(nf * 3),
    uv: new Uint16Array(nf * 3),
  };
  for (let i = 0; i < nf; i++)
  {
    const o = i * 20;
    faces.bucky[i] = dv.getUint16(o, true);
    for (let k = 0; k < 3; k++)
    {
      faces.v[i * 3 + k] = dv.getUint16(o + 2 + k * 2, true);
      faces.n[i * 3 + k] = dv.getUint16(o + 8 + k * 2, true);
      faces.uv[i * 3 + k] = dv.getUint16(o + 14 + k * 2, true);
    }
  }
  model.faces = faces;

  const nb = r.u32();
  if (nb > 4096)
  {
    throw new Error('bad bucket count');
  }
  for (let i = 0; i < nb; i++)
  {
    model.buckys.push(loadBucket(r, version));
  }

  const nvt = r.u32();
  if (nvt > 4000000)
  {
    throw new Error('bad weight count');
  }
  for (let i = 0; i < nvt && r.ok; i++)
  {
    model.weights.push(loadVertIndex(r));
  }

  const npl = r.u32();
  r.skip(16 * npl);

  const nsm = r.u32();
  if (nsm > 100000)
  {
    throw new Error('bad state matrix count');
  }
  for (let i = 0; i < nsm; i++)
  {
    const mp = r.raw(64);
    if (!mp)
    {
      throw new Error('truncated state matrices');
    }
    const mv = new DataView(mp.buffer, mp.byteOffset, 64);
    const mat = new Float32Array(16);
    for (let j = 0; j < 16; j++)
    {
      mat[j] = mv.getFloat32(j * 4, true);
    }
    model.stateMats.push(mat);
  }

  const nk = r.u32();
  if (nk > 100000)
  {
    throw new Error('bad state count');
  }
  for (let i = 0; i < nk && r.ok; i++)
  {
    model.states.push(loadAnimKey(r, version));
  }

  const animCount = r.u32();
  if (animCount > 4096)
  {
    throw new Error('bad animation count');
  }
  for (let i = 0; i < animCount && r.ok; i++)
  {
    model.anims.push(loadAnimCycle(r, version));
  }

  r.skip(4);
  if (r.peek() === MK.MRM)
  {
    r.skip(4);
    loadMRM(r, version);
  }

  model.mesh = loadMesh(r, version);
  if (!model.mesh)
  {
    throw new Error('mesh hierarchy is corrupt');
  }

  r.u32();
  r.u32();
  if (r.u32() !== MK.ENDROOT)
  {
    throw new Error('missing EndOfMeshRoot marker');
  }

  model.numVerts = nv;
  model.numFaces = nf;
  return model;
}

export function parsePack(arrayBuffer)
{
  const dv = new DataView(arrayBuffer);
  if (dv.byteLength < 56)
  {
    return null;
  }
  if (dv.getUint32(0, true) !== PACK_ID)
  {
    return null;
  }

  const dirCount = dv.getUint32(8, true);
  const dirOffset = dv.getUint32(12, true);
  const fileCount = dv.getUint32(16, true);
  const fileOffset = dv.getUint32(20, true);
  if (fileCount > 200000 || dirCount > 200000)
  {
    return null;
  }

  const bytes = new Uint8Array(arrayBuffer);
  const dirs = [];
  let q = dirOffset;
  for (let i = 0; i < dirCount && q < bytes.length; i++)
  {
    const len = bytes[q++];
    if (q + len > bytes.length)
    {
      break;
    }
    dirs.push(new TextDecoder('latin1').decode(bytes.subarray(q, q + len)));
    q += len;
  }

  const entries = [];
  q = fileOffset;
  for (let i = 0; i < fileCount; i++)
  {
    if (q + 5 > bytes.length)
    {
      break;
    }
    q += 4;
    const len = bytes[q++];
    if (q + len + 8 > bytes.length)
    {
      break;
    }
    const name = new TextDecoder('latin1').decode(bytes.subarray(q, q + len));
    q += len;
    const offset = dv.getUint32(q, true);
    q += 4;
    const size = dv.getUint32(q, true);
    q += 4;
    entries.push({ name, offset, size });
  }

  return { dirs, entries, bytes };
}

export function packExtract(pack, baseName)
{
  const want = baseName.toLowerCase();
  for (const e of pack.entries)
  {
    if (e.name.toLowerCase() !== want)
    {
      continue;
    }
    if (e.offset + e.size > pack.bytes.length)
    {
      return null;
    }
    return pack.bytes.subarray(e.offset, e.offset + e.size);
  }
  return null;
}
