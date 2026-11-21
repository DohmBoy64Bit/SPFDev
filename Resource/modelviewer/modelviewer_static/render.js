const VS = `#version 300 es
in vec3 aPos;
in vec3 aNrm;
in vec2 aUV;
in float aTeamMask;
uniform mat4 uViewProj;
out vec3 vNrm;
out vec2 vUV;
out float vTeamMask;
void main()
{
  vNrm = aNrm;
  vUV = aUV;
  vTeamMask = aTeamMask;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vNrm;
in vec2 vUV;
in float vTeamMask;
uniform vec3 uLightDir;
uniform vec4 uDiffuse;
uniform sampler2D uTex;
uniform float uUseTex;
uniform float uWire;
uniform float uLit;
uniform vec3 uTeamColor;
uniform float uTeamFallback;
out vec4 outColor;
void main()
{
  vec3 base = uDiffuse.rgb;
  if (uUseTex > 0.5)
  {
    vec4 t = texture(uTex, vUV);
    base *= t.rgb;
  }
  float teamMask = max(vTeamMask, uTeamFallback);
  if (teamMask > 0.0)
  {
    float luminance = dot(base, vec3(0.299, 0.587, 0.114));
    base = mix(base, luminance * uTeamColor, min(teamMask, 1.0));
  }
  if (uWire > 0.5)
  {
    outColor = vec4(base * 0.9 + 0.1, 1.0);
    return;
  }
  if (uLit < 0.5)
  {
    outColor = vec4(base, 1.0);
    return;
  }
  vec3 n = normalize(vNrm);
  float d = max(abs(dot(n, uLightDir)), 0.0);
  float amb = 0.44;
  vec3 c = base * (amb + 0.72 * d);
  outColor = vec4(c, 1.0);
}`;

export function perspective(out, fovy, aspect, near, far)
{
  const f = 1 / Math.tan(fovy / 2);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
  return out;
}

export function lookAt(out, eye, target, up)
{
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let zl = Math.hypot(zx, zy, zz) || 1;
  zx /= zl;
  zy /= zl;
  zz /= zl;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  let xl = Math.hypot(xx, xy, xz);
  if (xl < 1e-6)
  {
    xx = 1;
    xy = 0;
    xz = 0;
    xl = 1;
  }
  xx /= xl;
  xy /= xl;
  xz /= xl;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

export function multiply(out, a, b)
{
  for (let i = 0; i < 4; i++)
  {
    for (let j = 0; j < 4; j++)
    {
      let s = 0;
      for (let k = 0; k < 4; k++)
      {
        s += a[k * 4 + j] * b[i * 4 + k];
      }
      out[i * 4 + j] = s;
    }
  }
  return out;
}

function compile(gl, type, src)
{
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
  {
    throw new Error(gl.getShaderInfoLog(sh) || 'shader compile failed');
  }
  return sh;
}

export class Renderer
{
  constructor(canvas)
  {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl)
    {
      throw new Error('WebGL2 is not available in this browser');
    }
    this.gl = gl;

    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
    {
      throw new Error(gl.getProgramInfoLog(prog) || 'program link failed');
    }
    this.prog = prog;

    this.aPos = gl.getAttribLocation(prog, 'aPos');
    this.aNrm = gl.getAttribLocation(prog, 'aNrm');
    this.aUV = gl.getAttribLocation(prog, 'aUV');
    this.aTeamMask = gl.getAttribLocation(prog, 'aTeamMask');
    this.uViewProj = gl.getUniformLocation(prog, 'uViewProj');
    this.uLightDir = gl.getUniformLocation(prog, 'uLightDir');
    this.uDiffuse = gl.getUniformLocation(prog, 'uDiffuse');
    this.uTex = gl.getUniformLocation(prog, 'uTex');
    this.uUseTex = gl.getUniformLocation(prog, 'uUseTex');
    this.uWire = gl.getUniformLocation(prog, 'uWire');
    this.uLit = gl.getUniformLocation(prog, 'uLit');
    this.uTeamColor = gl.getUniformLocation(prog, 'uTeamColor');
    this.uTeamFallback = gl.getUniformLocation(prog, 'uTeamFallback');

    this.view = new Float32Array(16);
    this.proj = new Float32Array(16);
    this.viewProj = new Float32Array(16);
    this.textures = new Map();
    this.buffers = [];
    this.scratch = null;

    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(0.09, 0.11, 0.09, 1.0);
  }

  resize()
  {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h)
    {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return { w, h };
  }

  setTexture(key, image)
  {
    const gl = this.gl;
    const existing = this.textures.get(key);
    if (existing)
    {
      gl.deleteTexture(existing);
    }

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, image.width, image.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, image.rgba);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.textures.set(key, tex);
  }

  hasTexture(key)
  {
    return this.textures.has(key);
  }

  draw(skinned, camera, opts)
  {
    const gl = this.gl;
    const { w, h } = this.resize();
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    const fitScale = Math.min(Math.max(1, h / Math.max(w, 1)), 2.25);
    const fitDist = camera.dist * fitScale;
    const cy = Math.cos(camera.yaw);
    const sy = Math.sin(camera.yaw);
    const cp = Math.cos(camera.pitch);
    const sp = Math.sin(camera.pitch);
    const cx = camera.center[0] + camera.panX;
    const cyy = camera.center[1] + camera.panY;
    const cz = camera.center[2];

    const eye = [cx + fitDist * cp * cy, cyy + fitDist * sp, cz + fitDist * cp * sy];

    lookAt(this.view, eye, [cx, cyy, cz], [0, 1, 0]);
    perspective(this.proj, 0.9, w / h, Math.max(fitDist * 0.01, 0.01), fitDist + camera.radius * 10 + 100);
    multiply(this.viewProj, this.proj, this.view);

    gl.useProgram(this.prog);
    gl.uniformMatrix4fv(this.uViewProj, false, this.viewProj);
    gl.uniform3f(this.uLightDir, 0.35, -0.72, 0.6);
    gl.uniform1i(this.uTex, 0);
    gl.uniform1f(this.uLit, opts.light === false ? 0 : 1);
    const teamColor = opts.teamColor || [1, 1, 1];
    gl.uniform3f(this.uTeamColor, teamColor[0], teamColor[1], teamColor[2]);
gl.uniform1f(this.uTeamFallback, opts.teamColor && opts.teamFallback ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);

    while (this.buffers.length < skinned.length)
    {
      this.buffers.push(gl.createBuffer());
    }

    for (let bi = 0; bi < skinned.length; bi++)
    {
      const b = skinned[bi];
      if (!b.pos.length)
      {
        continue;
      }

      const count = b.pos.length / 3;
      if (!this.scratch || this.scratch.length < count * 9)
      {
        this.scratch = new Float32Array(count * 9);
      }

      const verts = this.scratch;
      for (let i = 0; i < count; i++)
      {
        verts[i * 9] = b.pos[i * 3];
        verts[i * 9 + 1] = b.pos[i * 3 + 1];
        verts[i * 9 + 2] = b.pos[i * 3 + 2];
        verts[i * 9 + 3] = b.nrm[i * 3];
        verts[i * 9 + 4] = b.nrm[i * 3 + 1];
        verts[i * 9 + 5] = b.nrm[i * 3 + 2];
        verts[i * 9 + 6] = b.uv[i * 2];
        verts[i * 9 + 7] = b.uv[i * 2 + 1];
        verts[i * 9 + 8] = b.teamMask?.[i] || 0;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers[bi]);
      gl.bufferData(gl.ARRAY_BUFFER, verts.subarray(0, count * 9), gl.STREAM_DRAW);

      gl.enableVertexAttribArray(this.aPos);
      gl.vertexAttribPointer(this.aPos, 3, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(this.aNrm);
      gl.vertexAttribPointer(this.aNrm, 3, gl.FLOAT, false, 36, 12);
      gl.enableVertexAttribArray(this.aUV);
      gl.vertexAttribPointer(this.aUV, 2, gl.FLOAT, false, 36, 24);
      gl.enableVertexAttribArray(this.aTeamMask);
      gl.vertexAttribPointer(this.aTeamMask, 1, gl.FLOAT, false, 36, 32);

      const texKey = b.texKey;
      const tex = texKey ? this.textures.get(texKey) : null;
      if (opts.textured && tex)
      {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1f(this.uUseTex, 1);
      }
      else
      {
        gl.uniform1f(this.uUseTex, 0);
      }

      gl.uniform4f(this.uDiffuse, b.diffuse[0], b.diffuse[1], b.diffuse[2], 1);
      gl.uniform1f(this.uWire, opts.wire ? 1 : 0);

      gl.drawArrays(opts.wire ? gl.LINE_LOOP : gl.TRIANGLES, 0, count);
    }
  }
}
