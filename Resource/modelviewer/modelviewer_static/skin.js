const AK_POS = 0x01;
const AK_QUAT = 0x02;
const AK_SCALE = 0x04;

export function matIdentity()
{
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

export function matMul(a, b)
{
  const r = new Float32Array(16);
  for (let i = 0; i < 4; i++)
  {
    for (let j = 0; j < 4; j++)
    {
      let s = 0;
      for (let k = 0; k < 4; k++)
      {
        s += a[i * 4 + k] * b[k * 4 + j];
      }
      r[i * 4 + j] = s;
    }
  }
  return r;
}

export function matFromQuat(q)
{
  let w = q[0];
  let x = q[1];
  let y = q[2];
  let z = q[3];
  const len = Math.hypot(x, y, z, w);
  if (len > 1e-8)
  {
    x /= len;
    y /= len;
    z /= len;
    w /= len;
  }
  else
  {
    x = 0;
    y = 0;
    z = 0;
    w = 1;
  }

  const m = matIdentity();
  m[0] = 1 - 2 * (y * y + z * z);
  m[1] = 2 * (x * y - w * z);
  m[2] = 2 * (x * z + w * y);
  m[4] = 2 * (x * y + w * z);
  m[5] = 1 - 2 * (x * x + z * z);
  m[6] = 2 * (y * z - w * x);
  m[8] = 2 * (x * z - w * y);
  m[9] = 2 * (y * z + w * x);
  m[10] = 1 - 2 * (x * x + y * y);
  return m;
}

export function matFromKeyFull(k)
{
  const m = matFromQuat(k.quat);
  m[12] = k.pos[0];
  m[13] = k.pos[1];
  m[14] = k.pos[2];
  if (k.type & AK_SCALE)
  {
    for (let i = 0; i < 3; i++)
    {
      m[0 + i] *= k.scale[0];
      m[4 + i] *= k.scale[1];
      m[8 + i] *= k.scale[2];
    }
  }
  return m;
}

export function interpolate(a, b, t)
{
  if (t <= 0)
  {
    return a;
  }
  if (t >= 1)
  {
    return b;
  }

  const out = {
    frame: a.frame,
    type: a.type,
    quat: a.quat.slice(),
    pos: a.pos.slice(),
    scale: a.scale.slice(),
  };

  if (a.type & AK_QUAT)
  {
    for (let i = 0; i < 4; i++)
    {
      out.quat[i] = a.quat[i] + t * (b.quat[i] - a.quat[i]);
    }
  }
  if (a.type & AK_POS)
  {
    for (let i = 0; i < 3; i++)
    {
      out.pos[i] = a.pos[i] + t * (b.pos[i] - a.pos[i]);
    }
  }
  if (a.type & AK_SCALE)
  {
    for (let i = 0; i < 3; i++)
    {
      out.scale[i] = a.scale[i] + t * (b.scale[i] - a.scale[i]);
    }
  }
  return out;
}

export function sampleCycle(cycle, frame, out)
{
  out.fill(null);

  for (const an of cycle.anims)
  {
    if (!an.keys.length || an.index >= out.length)
    {
      continue;
    }

    if (frame <= an.keys[0].frame)
    {
      out[an.index] = an.keys[0];
      continue;
    }
    const last = an.keys[an.keys.length - 1];
    if (frame >= last.frame)
    {
      out[an.index] = last;
      continue;
    }

    for (let i = 1; i < an.keys.length; i++)
    {
      if (an.keys[i].frame >= frame)
      {
        const k0 = an.keys[i - 1];
        const k1 = an.keys[i];
        const span = k1.frame - k0.frame;
        const t = span > 1e-6 ? (frame - k0.frame) / span : 0;
        out[an.index] = interpolate(k0, k1, t);
        break;
      }
    }
  }
}

function localForNode(node, cycle, sampled)
{
  if (!cycle || node.index === 0)
  {
    return node.matrix;
  }

  let base = null;
  if (node.index < cycle.states.length)
  {
    base = cycle.states[node.index];
  }

  const key = node.index < sampled.length ? sampled[node.index] : null;

  if (!base && !key)
  {
    return node.matrix;
  }

  const src = base || { quat: [1, 0, 0, 0], pos: [0, 0, 0], scale: [1, 1, 1], type: 0 };
  const out = {
    frame: 0,
    type: src.type || AK_POS | AK_QUAT | AK_SCALE,
    quat: src.quat.slice(),
    pos: src.pos.slice(),
    scale: src.scale.slice(),
  };

  if (key)
  {
    if (key.type & AK_QUAT)
    {
      out.quat = key.quat.slice();
    }
    if (key.type & AK_POS)
    {
      out.pos = key.pos.slice();
    }
    if (key.type & AK_SCALE)
    {
      out.scale = key.scale.slice();
    }
  }
  else
  {
    out.type = AK_POS | AK_QUAT | AK_SCALE;
  }

  if (!out.type)
  {
    out.type = AK_POS | AK_QUAT | AK_SCALE;
  }
  return matFromKeyFull(out);
}

function walkNodes(node, parentWorld, cycle, sampled, out)
{
  const world = matMul(localForNode(node, cycle, sampled), parentWorld);
  out.push({ index: node.index, world });
  for (const c of node.children)
  {
    walkNodes(c, world, cycle, sampled, out);
  }
  for (const s of node.siblings)
  {
    walkNodes(s, parentWorld, cycle, sampled, out);
  }
}

export function buildMatrices(model, cycle, frame, animate)
{
  const n = model.states.length;
  const sampled = new Array(n).fill(null);

  let active = null;
  if (animate && cycle)
  {
    sampleCycle(cycle, frame, sampled);
    active = cycle;
  }

  const world = new Array(n).fill(null).map(() => matIdentity());
  const nodes = [];
  walkNodes(model.mesh, matIdentity(), active, sampled, nodes);

  for (const nd of nodes)
  {
    if (nd.index < n)
    {
      world[nd.index] = nd.world;
    }
  }

  const mats = new Array(n);
  for (let i = 0; i < n; i++)
  {
    mats[i] = i < model.stateMats.length ? matMul(model.stateMats[i], world[i]) : world[i];
  }
  return mats;
}

function pick(arr, i)
{
  if (!arr)
  {
    return 0;
  }
  const v = arr[i];
  return v === undefined ? 0 : v;
}

function teamMask(colors, index)
{
  if (!colors || colors[index] === undefined)
  {
    return 0;
  }
  const packed = colors[index] >>> 0;
  const r = packed & 0xff;
  const g = (packed >>> 8) & 0xff;
  const b = (packed >>> 16) & 0xff;
  return r === g && g === b ? 0 : 1;
}

export function buildBatches(model)
{
  const batches = [];
  const facing = model.faces;

  if (facing && model.buckys.length)
  {
    const slots = new Array(model.buckys.length).fill(-1);
    for (let i = 0; i < facing.bucky.length; i++)
    {
      const b = facing.bucky[i];
      if (slots[b] === -1)
      {
        slots[b] = batches.length;
        const bk = model.buckys[b];
        batches.push({
          rest: [],
          skin: [],
          nodeIndex: -1,
          tex: b,
          diffuse: bk ? bk.diffuse : [1, 1, 1, 1],
materialTeamMask: bk && bk.teamColor ? 1 : 0,
            teamMask: [],
        });
      }
      const batch = batches[slots[b]];
      for (let k = 0; k < 3; k++)
      {
        const fi = i * 3 + k;
        const vi = facing.v[fi];
        const ni = facing.n[fi];
        const ui = facing.uv[fi];
        batch.rest.push(
          pick(model.verts, vi * 3), pick(model.verts, vi * 3 + 1), pick(model.verts, vi * 3 + 2),
          pick(model.norms, ni * 3), pick(model.norms, ni * 3 + 1), pick(model.norms, ni * 3 + 2),
          pick(model.uvs, ui * 2), pick(model.uvs, ui * 2 + 1)
        );
        batch.skin.push(vi < model.weights.length ? model.weights[vi] : null);
batch.teamMask.push(Math.max(teamMask(model.colors, vi), batch.materialTeamMask));
      }
    }
  }

  const emit = (node, parentWorld) =>
  {
    const world = matMul(node.matrix, parentWorld);
    if (node.verts && node.indices && node.indices.length)
    {
const b = { rest: [], skin: null, nodeIndex: node.index, tex: -1, diffuse: [1, 1, 1, 1], materialTeamMask: 0, teamMask: [] };
      for (let i = 0; i + 2 < node.indices.length; i += 3)
      {
        for (let k = 0; k < 3; k++)
        {
          const vi = node.indices[i + k];
          b.rest.push(
            pick(node.verts, vi * 3), pick(node.verts, vi * 3 + 1), pick(node.verts, vi * 3 + 2),
            pick(node.norms, vi * 3), pick(node.norms, vi * 3 + 1), pick(node.norms, vi * 3 + 2),
            pick(node.uvs, vi * 2), pick(node.uvs, vi * 2 + 1)
          );
          b.teamMask.push(teamMask(node.colors, vi));
        }
      }
      batches.push(b);
    }
    for (const c of node.children)
    {
      emit(c, world);
    }
    for (const s of node.siblings)
    {
      emit(s, parentWorld);
    }
  };

  emit(model.mesh, matIdentity());
  return batches;
}

export function skinBatches(model, batches, mats)
{
  const out = [];

  for (const b of batches)
  {
    const n = b.rest.length / 8;
    const pos = new Float32Array(n * 3);
    const nrm = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const team = new Float32Array(n);

    for (let i = 0; i < n; i++)
    {
      const rx = b.rest[i * 8];
      const ry = b.rest[i * 8 + 1];
      const rz = b.rest[i * 8 + 2];
      const nx = b.rest[i * 8 + 3];
      const ny = b.rest[i * 8 + 4];
      const nz = b.rest[i * 8 + 5];

      let px = rx;
      let py = ry;
      let pz = rz;
      let tx = nx;
      let ty = ny;
      let tz = nz;

      if (b.skin)
      {
        const w = b.skin[i];
        if (w && w.count > 0)
        {
          px = 0;
          py = 0;
          pz = 0;
          tx = 0;
          ty = 0;
          tz = 0;
          let total = 0;
          for (let k = 0; k < w.count && k < 2; k++)
          {
            const m = mats[w.index[k]];
            if (!m)
            {
              continue;
            }
            const ww = w.weight[k];
            px += (rx * m[0] + ry * m[4] + rz * m[8] + m[12]) * ww;
            py += (rx * m[1] + ry * m[5] + rz * m[9] + m[13]) * ww;
            pz += (rx * m[2] + ry * m[6] + rz * m[10] + m[14]) * ww;
            tx += (nx * m[0] + ny * m[4] + nz * m[8]) * ww;
            ty += (nx * m[1] + ny * m[5] + nz * m[9]) * ww;
            tz += (nx * m[2] + ny * m[6] + nz * m[10]) * ww;
            total += ww;
          }
          if (total <= 1e-6)
          {
            px = rx;
            py = ry;
            pz = rz;
            tx = nx;
            ty = ny;
            tz = nz;
          }
        }
      }
      else if (b.nodeIndex >= 0 && mats[b.nodeIndex])
      {
        const m = mats[b.nodeIndex];
        px = rx * m[0] + ry * m[4] + rz * m[8] + m[12];
        py = rx * m[1] + ry * m[5] + rz * m[9] + m[13];
        pz = rx * m[2] + ry * m[6] + rz * m[10] + m[14];
        tx = nx * m[0] + ny * m[4] + nz * m[8];
        ty = nx * m[1] + ny * m[5] + nz * m[9];
        tz = nx * m[2] + ny * m[6] + nz * m[10];
      }

      const len = Math.hypot(tx, ty, tz);
      if (len > 1e-6)
      {
        tx /= len;
        ty /= len;
        tz /= len;
      }

      pos[i * 3] = px;
      pos[i * 3 + 1] = py;
      pos[i * 3 + 2] = pz;
      nrm[i * 3] = tx;
      nrm[i * 3 + 1] = ty;
      nrm[i * 3 + 2] = tz;
      uv[i * 2] = b.rest[i * 8 + 6];
      uv[i * 2 + 1] = b.rest[i * 8 + 7];
      team[i] = b.teamMask?.[i] ?? 0;
    }

    out.push({ pos, nrm, uv, teamMask: team, tex: b.tex, diffuse: b.diffuse });
  }
  return out;
}

export function bindBounds(model, batches)
{
  const mats = buildMatrices(model, null, 0, false);
  const skinned = skinBatches(model, batches, mats);

  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];

  for (const s of skinned)
  {
    for (let i = 0; i < s.pos.length; i += 3)
    {
      for (let k = 0; k < 3; k++)
      {
        const v = s.pos[i + k];
        if (v < min[k])
        {
          min[k] = v;
        }
        if (v > max[k])
        {
          max[k] = v;
        }
      }
    }
  }

  if (!isFinite(min[0]) || !isFinite(max[0]))
  {
    return null;
  }

  const center = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  const dx = max[0] - min[0];
  const dy = max[1] - min[1];
  const dz = max[2] - min[2];
  const size = Math.max(dx, dy, dz);
  const diagonal = Math.hypot(dx, dy, dz);
  if (!isFinite(size) || size <= 1e-6)
  {
    return null;
  }

  return { min, max, center, radius: size * 0.5, sphereRadius: diagonal * 0.5 };
}
