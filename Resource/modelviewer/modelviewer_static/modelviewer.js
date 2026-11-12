import { parseGod, parsePack, packExtract } from './god.js';
import { buildBatches, buildMatrices, skinBatches, bindBounds } from './skin.js';
import { decodeImage } from './tga.js';
import { Renderer } from './render.js';

const state = {
  renderer: null,
  model: null,
  batches: [],
  cycle: 0,
  frame: 0,
  playing: true,
  speed: 1,
  wire: false,
  textured: true,
  light: true,
  camera: { yaw: 0.7, pitch: 0.35, dist: 5, panX: 0, panY: 0, radius: 1, center: [0, 0, 0] },
  textures: new Map(),
  packs: [],
  tree: null,
  rows: [],
  expanded: new Set(),
  selected: null,
  settingsKey: 'pandemic.modelviewer.v1',
};

const $ = (id) => document.getElementById(id);

function baseName(p)
{
  const s = p.replace(/\\/g, '/');
  return s.substring(s.lastIndexOf('/') + 1);
}

function stemOf(p)
{
  const b = baseName(p);
  const d = b.lastIndexOf('.');
  return (d === -1 ? b : b.substring(0, d)).toLowerCase();
}

function loadSettings()
{
  try
  {
    const raw = localStorage.getItem(state.settingsKey);
    if (!raw)
    {
      return;
    }
    const s = JSON.parse(raw);
    state.wire = !!s.wire;
    state.textured = s.textured !== false;
    state.light = s.light !== false;
    state.speed = typeof s.speed === 'number' ? s.speed : 1;
  }
  catch (e)
  {
    /* ignore */
  }
}

function saveSettings()
{
  try
  {
    localStorage.setItem(state.settingsKey, JSON.stringify({
      wire: state.wire,
      textured: state.textured,
      light: state.light,
      speed: state.speed,
    }));
  }
  catch (e)
  {
    /* ignore */
  }
}

function setStatus(text)
{
  $('status').textContent = text;
}

function updateToggles()
{
  $('btn-wire').classList.toggle('on', state.wire);
  $('btn-tex').classList.toggle('on', state.textured);
  $('btn-light').classList.toggle('on', state.light);
  $('btn-play').classList.toggle('on', state.playing);
  $('btn-speed').textContent = state.speed + 'x';
}

function setModel(model, label)
{
  state.model = model;
  state.batches = buildBatches(model);
  state.cycle = 0;
  state.frame = 0;
  state.playing = true;

  const bb = bindBounds(model, state.batches);
  let radius = model.radius > 0.001 ? model.radius : 1;
  let center = model.center.slice();
  if (bb)
  {
    radius = bb.sphereRadius;
    center = bb.center;
  }
  state.camera.radius = radius;
  state.camera.center = center;
  state.camera.dist = radius * 3;
  state.camera.panX = 0;
  state.camera.panY = 0;
  state.camera.yaw = 0.7;
  state.camera.pitch = 0.35;

  $('model-label').textContent = label;
  $('info').textContent =
    'MeshRoot ' + model.version + '.0   ' + model.numVerts + ' verts   ' +
    model.numFaces + ' faces   ' + model.buckys.length + ' buckets   ' +
    model.anims.length + ' anims';

  buildCycleButtons();
  applyTextures();
  updateTimeline();
  setStatus('loaded ' + baseName(label));
}

function currentCycle()
{
  if (!state.model || !state.model.anims.length)
  {
    return null;
  }
  return state.model.anims[state.cycle];
}

function buildCycleButtons()
{
  const host = $('cycles');
  host.innerHTML = '';
  if (!state.model)
  {
    return;
  }

  state.model.anims.forEach((a, i) =>
  {
    const b = document.createElement('button');
    b.className = 'cycle-btn';
    b.textContent = a.name;
    b.title = a.name + '  (0 .. ' + a.maxFrame.toFixed(0) + ' frames)';
    b.addEventListener('click', () =>
    {
      state.cycle = i;
      state.frame = 0;
      state.playing = true;
      updateCycleHighlight();
      updateToggles();
      updateTimeline();
    });
    host.appendChild(b);
  });
  updateCycleHighlight();
}

function updateCycleHighlight()
{
  const host = $('cycles');
  for (let i = 0; i < host.children.length; i++)
  {
    host.children[i].classList.toggle('on', i === state.cycle);
  }
  $('cycle-count').textContent = state.model && state.model.anims.length
    ? (state.cycle + 1) + ' / ' + state.model.anims.length
    : '';
}

function applyTextures()
{
  if (!state.model)
  {
    return;
  }
  const texNames = state.model.buckys.map((b) => b.tex0);

  texNames.forEach((name) =>
  {
    if (!name)
    {
      return;
    }
    const key = stemOf(name);
    if (state.renderer.hasTexture(key))
    {
      return;
    }

    let bytes = null;
    for (const [k, v] of state.textures)
    {
      if (k === key)
      {
        bytes = v.bytes;
        break;
      }
    }
    if (!bytes)
    {
      for (const pack of state.packs)
      {
        for (const ext of ['.tga', '.TGA', '.bmp', '.BMP'])
        {
          bytes = packExtract(pack, stemOf(name) + ext);
          if (bytes)
          {
            break;
          }
        }
        if (bytes)
        {
          break;
        }
      }
    }
    if (!bytes)
    {
      return;
    }

    const img = decodeImage(name, bytes);
    if (img)
    {
      state.renderer.setTexture(key, img);
    }
  });

  let hint = 'textures: ';
  const found = [];
  texNames.forEach((n) =>
  {
    if (!n)
    {
      return;
    }
    const key = stemOf(n);
    if (state.renderer.hasTexture(key) && found.indexOf(n) === -1)
    {
      found.push(n);
    }
  });
  hint += found.length ? found.join(', ') : 'none (drop .tga or .x files)';
  $('tex-hint').textContent = hint;
}

function updateTimeline()
{
  const c = currentCycle();
  const range = $('timeline');
  if (!c)
  {
    range.max = '0';
    range.value = '0';
    $('frame-label').textContent = 'no animation';
    return;
  }
  range.max = String(c.maxFrame);
  range.value = String(state.frame);
  $('frame-label').textContent =
    c.name + '   frame ' + state.frame.toFixed(2) + ' / ' + c.maxFrame.toFixed(2);
}

function renderFrame()
{
  if (!state.renderer || !state.model)
  {
    return;
  }

  const cycle = currentCycle();
  const c = state.camera;
  const mats = buildMatrices(state.model, cycle, state.frame, !!cycle);
  const skinned = skinBatches(state.model, state.batches, mats);

  for (const b of skinned)
  {
    const name = b.tex >= 0 && state.model.buckys[b.tex] ? state.model.buckys[b.tex].tex0 : '';
    b.texKey = name ? stemOf(name) : '';
  }

  state.renderer.draw(skinned, c, { wire: state.wire, textured: state.textured, light: state.light });
}

let last = performance.now();
function loop(now)
{
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;

  if (state.playing)
  {
    const c = currentCycle();
    if (c && c.maxFrame > 0)
    {
      state.frame += dt * 30 * state.speed;
      while (state.frame > c.maxFrame)
      {
        state.frame -= c.maxFrame;
      }
      updateTimeline();
    }
  }

  renderFrame();
  requestAnimationFrame(loop);
}

function addTextureFile(name, bytes)
{
  state.textures.set(stemOf(name), { name, bytes });
}

function buildTreeFromPaths(items)
{
  const root = { name: '', path: '', folder: true, children: [], map: new Map() };

  for (const item of items)
  {
    const parts = item.path.replace(/\\/g, '/').split('/');
    let cur = root;
    let walked = '';
    for (let i = 0; i < parts.length - 1; i++)
    {
      walked = walked ? walked + '/' + parts[i] : parts[i];
      let next = cur.map.get(parts[i]);
      if (!next)
      {
        next = { name: parts[i], path: walked, folder: true, children: [], map: new Map() };
        cur.map.set(parts[i], next);
        cur.children.push(next);
      }
      cur = next;
    }
    const leaf = { name: parts[parts.length - 1], path: item.path, folder: false, file: item.file };
    cur.children.push(leaf);
  }

  const sortNode = (n) =>
  {
    n.children.sort((a, b) =>
    {
      if (a.folder !== b.folder)
      {
        return a.folder ? -1 : 1;
      }
      return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;
    });
    n.children.forEach((c) =>
    {
      if (c.folder)
      {
        sortNode(c);
      }
    });
  };
  sortNode(root);

  state.tree = root;
  if (state.expanded.size === 0)
  {
    root.children.forEach((c) =>
    {
      if (c.folder)
      {
        state.expanded.add(c.path);
      }
    });
  }
  flattenTree();
}

function flattenTree()
{
  const rows = [];
  const walk = (node, depth) =>
  {
    for (const c of node.children)
    {
      rows.push({ node: c, depth });
      if (c.folder && state.expanded.has(c.path))
      {
        walk(c, depth + 1);
      }
    }
  };
  if (state.tree)
  {
    walk(state.tree, 0);
  }
  state.rows = rows;
  drawTree();
}

function drawTree()
{
  const host = $('tree');
  host.innerHTML = '';

  if (!state.rows.length)
  {
    const empty = document.createElement('div');
    empty.className = 'tree-empty';
    empty.textContent = 'drop a folder of .god files, or use Load folder...';
    host.appendChild(empty);
    return;
  }

  state.rows.forEach((r) =>
  {
    const row = document.createElement('div');
    row.className = 'tree-row';
    row.style.paddingLeft = 8 + r.depth * 15 + 'px';

    if (r.node.folder)
    {
      const arrow = document.createElement('span');
      arrow.className = 'arrow' + (state.expanded.has(r.node.path) ? ' open' : '');
      arrow.textContent = '\u25B6';
      row.appendChild(arrow);

      const label = document.createElement('span');
      label.className = 'folder';
      label.textContent = r.node.name;
      row.appendChild(label);

      row.addEventListener('click', () =>
      {
        if (state.expanded.has(r.node.path))
        {
          state.expanded.delete(r.node.path);
        }
        else
        {
          state.expanded.add(r.node.path);
        }
        flattenTree();
      });
    }
    else
    {
      const pad = document.createElement('span');
      pad.className = 'pad';
      row.appendChild(pad);

      const label = document.createElement('span');
      label.className = 'file' + (state.selected === r.node.path ? ' on' : '');
      label.textContent = r.node.name;
      row.appendChild(label);

      row.addEventListener('click', () => openTreeFile(r.node));
    }

    host.appendChild(row);
  });
}

async function openTreeFile(node)
{
  state.selected = node.path;
  $('path').textContent = node.path;
  drawTree();
  try
  {
    const buf = await node.file.arrayBuffer();
    loadModelBuffer(buf, node.path);
  }
  catch (e)
  {
    setStatus('failed to read ' + node.name);
  }
}

function loadModelBuffer(buf, label)
{
  try
  {
    const model = parseGod(buf);
    setModel(model, label);
  }
  catch (e)
  {
    setStatus('error: ' + e.message);
  }
}

async function handleEntries(entries)
{
  const gods = [];
  let textures = 0;
  let packs = 0;

  for (const e of entries)
  {
    const f = e.file;
    const path = e.path || f.name;
    const name = f.name.toLowerCase();

    if (name.endsWith('.god'))
    {
      gods.push({ path, file: f });
    }
    else if (name.endsWith('.tga') || name.endsWith('.bmp'))
    {
      addTextureFile(f.name, new Uint8Array(await f.arrayBuffer()));
      textures++;
    }
    else if (name.endsWith('.x') || name.endsWith('.x-e'))
    {
      const pack = parsePack(await f.arrayBuffer());
      if (pack)
      {
        state.packs.push(pack);
        packs++;
      }
    }
  }

  if (gods.length)
  {
    buildTreeFromPaths(gods);
    const first = gods.find((g) => g.path.indexOf('/') === -1) || gods[0];
    if (!state.model)
    {
      await openTreeFile(first);
    }
  }

  if (textures)
  {
    applyTextures();
    setStatus('added ' + textures + ' texture(s)');
  }
  if (packs)
  {
    applyTextures();
    setStatus('added ' + packs + ' pack(s) for texture lookup');
  }
  if (gods.length > 1)
  {
    setStatus(gods.length + ' models in tree');
  }
}

async function handleFiles(fileList)
{
  const files = Array.from(fileList);
  await handleEntries(files.map((f) => ({ path: f.webkitRelativePath || f.name, file: f })));
}

function setupCanvas()
{
  const canvas = $('canvas');
  state.renderer = new Renderer(canvas);

  let dragging = false;
  let button = 0;
  let lx = 0;
  let ly = 0;

  canvas.addEventListener('pointerdown', (e) =>
  {
    dragging = true;
    button = e.button;
    lx = e.clientX;
    ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) =>
  {
    if (!dragging)
    {
      return;
    }
    const dx = e.clientX - lx;
    const dy = e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;

    if (button === 2)
    {
      state.camera.panX -= dx * 0.002 * state.camera.dist;
      state.camera.panY += dy * 0.002 * state.camera.dist;
    }
    else
    {
      state.camera.yaw += dx * 0.01;
      state.camera.pitch = Math.max(-1.5, Math.min(1.5, state.camera.pitch + dy * 0.01));
    }
  });

  const stop = () =>
  {
    dragging = false;
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('wheel', (e) =>
  {
    e.preventDefault();
    state.camera.dist *= e.deltaY > 0 ? 1.1 : 0.9;
    const min = state.camera.radius * 0.05;
    if (state.camera.dist < min)
    {
      state.camera.dist = min;
    }
  }, { passive: false });

  window.addEventListener('resize', () => state.renderer.resize());
}

function setupDrop()
{
  const zone = document.body;

  const over = (e) =>
  {
    e.preventDefault();
    document.body.classList.add('dragging');
  };
  const out = (e) =>
  {
    e.preventDefault();
    if (e.target === document.body)
    {
      document.body.classList.remove('dragging');
    }
  };
  const drop = async (e) =>
  {
    e.preventDefault();
    document.body.classList.remove('dragging');

    const items = e.dataTransfer.items;
    const collected = [];

    const walkEntry = async (entry, prefix) =>
    {
      if (entry.isFile)
      {
        const file = await new Promise((res, rej) => entry.file(res, rej));
        collected.push({ path: prefix ? prefix + '/' + entry.name : entry.name, file });
      }
      else if (entry.isDirectory)
      {
        const reader = entry.createReader();
        let batch = await new Promise((res) => reader.readEntries(res));
        while (batch.length)
        {
          for (const child of batch)
          {
            await walkEntry(child, prefix ? prefix + '/' + entry.name : entry.name);
          }
          batch = await new Promise((res) => reader.readEntries(res));
        }
      }
    };

    if (items && items.length && items[0].webkitGetAsEntry)
    {
      const entries = [];
      for (const it of items)
      {
        const entry = it.webkitGetAsEntry();
        if (entry)
        {
          entries.push(entry);
        }
      }
      for (const entry of entries)
      {
        await walkEntry(entry, '');
      }
      await handleEntries(collected);
    }
    else
    {
      await handleFiles(e.dataTransfer.files);
    }
  };

  document.addEventListener('dragover', over);
  document.addEventListener('dragleave', out);
  document.addEventListener('drop', drop);
}

function setupUi()
{
  $('btn-wire').addEventListener('click', () =>
  {
    state.wire = !state.wire;
    updateToggles();
    saveSettings();
  });

  $('btn-tex').addEventListener('click', () =>
  {
    state.textured = !state.textured;
    updateToggles();
    saveSettings();
  });

  $('btn-light').addEventListener('click', () =>
  {
    state.light = !state.light;
    updateToggles();
    saveSettings();
  });

  $('btn-play').addEventListener('click', () =>
  {
    state.playing = !state.playing;
    updateToggles();
  });

  $('btn-speed').addEventListener('click', () =>
  {
    const order = [0.25, 0.5, 1, 2, 4];
    const i = order.indexOf(state.speed);
    state.speed = order[(i + 1) % order.length];
    updateToggles();
    saveSettings();
  });

  $('btn-reset').addEventListener('click', () =>
  {
    const c = state.camera;
    c.yaw = 0.7;
    c.pitch = 0.35;
    c.dist = c.radius * 3;
    c.panX = 0;
    c.panY = 0;
  });

  $('timeline').addEventListener('input', (e) =>
  {
    state.playing = false;
    state.frame = parseFloat(e.target.value);
    updateToggles();
    updateTimeline();
  });

  $('file-input').addEventListener('change', (e) =>
  {
    handleFiles(e.target.files);
    e.target.value = '';
  });

  $('folder-input').addEventListener('change', (e) =>
  {
    handleFiles(e.target.files);
    e.target.value = '';
  });

  window.addEventListener('keydown', (e) =>
  {
    if (e.target && e.target.tagName === 'INPUT')
    {
      return;
    }
    switch (e.key.toLowerCase())
    {
      case 'w':
        state.wire = !state.wire;
        updateToggles();
        saveSettings();
        break;
      case 't':
        state.textured = !state.textured;
        updateToggles();
        saveSettings();
        break;
      case 'k':
        state.light = !state.light;
        updateToggles();
        saveSettings();
        break;
      case ' ':
        state.playing = !state.playing;
        updateToggles();
        e.preventDefault();
        break;
      case 'n':
        if (state.model && state.model.anims.length)
        {
          state.cycle = (state.cycle + 1) % state.model.anims.length;
          state.frame = 0;
          updateCycleHighlight();
          updateTimeline();
        }
        break;
      case 'p':
        if (state.model && state.model.anims.length)
        {
          state.cycle = (state.cycle + state.model.anims.length - 1) % state.model.anims.length;
          state.frame = 0;
          updateCycleHighlight();
          updateTimeline();
        }
        break;
      case '0':
        $('btn-reset').click();
        break;
      default:
        break;
    }
  });
}

loadSettings();
setupCanvas();
setupDrop();
setupUi();
updateToggles();
setStatus('drop a .god file, a folder of models, or textures / base.x');
requestAnimationFrame(loop);
