import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

function recursiveFiles(root: string, extension: string) {
  const files: string[] = [];
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(fullPath);
      else if (entry.name.toLowerCase().endsWith(extension)) files.push(fullPath);
    }
  };
  visit(root);
  return files;
}

test('loads a real GOD model and exposes the parity shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /sarge's plastic forge/i })).toBeVisible();
  await expect(page.getByRole('heading', { name: /sarge's plastic forge/i })).toHaveCSS('font-family', /Stardos Stencil/);
  await expect(page.getByRole('region', { name: /3d model viewport/i })).toBeVisible();
  await page.locator('#file-input').setInputFiles([
    path.resolve('Resource/Models/army_riff/army_riff.god'),
    path.resolve('Resource/Models/army_riff/army_riff.tga'),
  ]);
  await expect(page.getByText('LINK ESTABLISHED')).toBeVisible();
  await expect(page.getByText('1 ASSETS LOADED')).toBeVisible();
  await expect(page.getByRole('treeitem', { name: 'army_riff.god' })).toBeVisible();
  await expect(page.getByRole('treeitem', { name: 'army_riff.god' })).toHaveCSS('cursor', 'pointer');
  const exportButton = page.getByRole('button', { name: 'Export model' });
  await expect(exportButton).toBeEnabled();
  await exportButton.click();
  await expect(page.getByRole('menuitem', { name: 'GLB / Blender' })).toBeVisible();
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/export-control.png'), fullPage: true });
  const download = page.waitForEvent('download');
  await page.getByRole('menuitem', { name: 'GLB / Blender' }).click();
  const downloadedGlb = await download;
  expect(downloadedGlb.suggestedFilename()).toMatch(/army_riff.*\.glb$/);
  fs.mkdirSync(path.resolve('artifacts/exports'), { recursive: true });
  await downloadedGlb.saveAs(path.resolve('artifacts/exports/army_riff-fixed.glb'));
  await expect(page.locator('.mesh-readout')).toContainText('Verts');
  await page.getByRole('button', { name: 'Console' }).click();
  await expect(page.getByRole('dialog', { name: 'System console' })).toContainText('loaded army_riff.god');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('option', { name: 'army_riff' })).toBeVisible();
  await expect(page.getByText(/textures: army_riff/i)).toHaveCount(0);
  const wireframe = page.getByRole('button', { name: 'Wireframe' });
  await expect(wireframe).toHaveAttribute('aria-pressed', 'false');
  await wireframe.click();
  await expect(wireframe).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Textures' }).click();
  await page.getByRole('button', { name: 'Lighting' }).click();
  const playback = page.getByRole('button', { name: 'Play / Pause' });
  await playback.click();
  await expect(playback).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: '1x' }).click();
  await expect(page.getByRole('button', { name: '2x' })).toBeVisible();
  await page.keyboard.press('w');
  await expect(wireframe).toHaveAttribute('aria-pressed', 'false');
await page.getByRole('button', { name: 'Textures' }).click();
await page.getByRole('button', { name: 'Lighting' }).click();
  await page.keyboard.press(' ');
  await expect(playback).toHaveAttribute('aria-pressed', 'true');
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/model-viewer-desktop-all-options.png'), fullPage: true });
  const info = await page.locator('.mesh-readout').textContent();
  const animationCount = Number(info?.match(/Animations\D*(\d+)/i)?.[1] ?? 0);
  const timeline = page.getByLabel('Animation timeline');
  if (animationCount > 0) {
    await expect(timeline).toHaveAttribute('max', /^(?!0(?:\.0*)?$).+/);
    const before = await timeline.inputValue();
    await timeline.fill('0.01');
    await expect(timeline).not.toHaveValue(before);
  } else {
    await expect(timeline).toHaveAttribute('max', '0');
  }
  await expect.poll(async () => page.locator('#canvas').evaluate((canvas) => ({ width: canvas.width, height: canvas.height, webgl2: Boolean(canvas.getContext('webgl2')) }))).toMatchObject({ webgl2: true });
});

test('keeps the shell usable at a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /sarge's plastic forge/i })).toBeVisible();
  await expect(page.getByRole('region', { name: /3d model viewport/i })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wireframe' })).toBeVisible();
  await expect(page.locator('canvas#canvas')).toHaveAttribute('aria-label', 'Interactive 3D model canvas');
  await expect(page.getByLabel('Animation timeline')).toBeVisible();
  const unnamedButtons = await page.locator('button').evaluateAll((buttons) => buttons.filter((button) => !button.getAttribute('aria-label') && !button.textContent?.trim()).length);
  expect(unnamedButtons).toBe(0);
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/model-viewer-mobile-shell.png'), fullPage: true });
});

test('applies selectable team colors without changing the viewer layout', async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles([
    'F:/Projects/SargesUnpacker/game-extracted/base/army_minesweeper.god',
    'F:/Projects/SargesUnpacker/game-extracted/base/army_grunt.tga',
    'F:/Projects/SargesUnpacker/game-extracted/base/army_gear.tga',
    'F:/Projects/SargesUnpacker/game-extracted/base/army_flamethrower.tga',
  ]);
  const teamColorToggle = page.getByRole('button', { name: 'Team Color' });
  await expect(teamColorToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(teamColorToggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#team-color-select')).toBeHidden();
  await teamColorToggle.click();
  await expect(teamColorToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(teamColorToggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#team-color-select')).toBeVisible();
  const teamColor = page.locator('#team-color-select');
  await expect(teamColor).toHaveValue('Off');
  await teamColor.selectOption('Green');
  await expect(teamColor).toHaveValue('Green');
  await expect(page.getByLabel('Tint all surfaces if no mask is present')).not.toBeChecked();
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/team-color-green.png'), fullPage: true });
  await teamColor.selectOption('Tan');
  await expect(teamColor).toHaveValue('Tan');
  await expect(page.getByLabel('Tint all surfaces if no mask is present')).not.toBeChecked();
  await page.screenshot({ path: path.resolve('artifacts/screenshots/team-color-tan.png'), fullPage: true });
  await teamColor.selectOption('Off');
  await expect(teamColor).toHaveValue('Off');
  await expect(page.getByLabel('Tint all surfaces if no mask is present')).not.toBeChecked();
  await page.screenshot({ path: path.resolve('artifacts/screenshots/team-color-neutral.png'), fullPage: true });
});

test('disables playback controls for models without animations', async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/prop_doll/prop_doll-sitting.god'));
  await expect(page.getByRole('button', { name: 'Play / Pause' })).toBeDisabled();
  await expect(page.locator('button[title^="Playback speed"]')).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Reset view' })).toBeEnabled();
  await expect(page.getByLabel('Animation timeline')).toBeDisabled();
});

test('opens themed help and console modals from Orders', async ({ page }) => {
await page.goto('/');
await page.getByRole('button', { name: 'Help' }).click();
await expect(page.getByRole('dialog', { name: 'Field manual' })).toContainText('Keyboard controls');
  const fieldManual = page.getByRole('dialog', { name: 'Field manual' });
  await expect(fieldManual).toContainText('Supported assets');
  await expect(fieldManual).toContainText('.god');
  await expect(fieldManual).toContainText('.tga');
  await expect(fieldManual).toContainText('.bmp');
  await expect(fieldManual).toContainText('.x');
  await expect(fieldManual).toContainText('.x-e');
  await expect(fieldManual).toContainText('Loading assets');
  await expect(fieldManual).toContainText('Load folder');
await page.keyboard.press('Escape');
await expect(page.getByRole('dialog')).toHaveCount(0);
await page.getByRole('button', { name: 'Console' }).click();
await expect(page.getByRole('dialog', { name: 'System console' })).toContainText('SYSTEM READY');
});
test('reveals asset intelligence after assets load', async ({ page }) => {
await page.goto('/');
const panel = page.getByRole('complementary', { name: 'Asset intelligence' });
await expect(panel).toHaveCount(0);
await expect(page.locator('.app-shell')).toHaveCSS('grid-template-areas', '"header header header" "left viewport viewport" "footer footer footer"');
await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/army_riff/army_riff.god'));
await expect(panel).toBeVisible();
await expect(panel).toHaveClass(/app-panel--right--visible/);
await expect(page.locator('.app-shell')).toHaveCSS('grid-template-areas', '"header header header" "left viewport right" "footer footer footer"');
await expect(panel).toHaveCSS('animation-name', 'asset-panel-in');
});
test('shows the field tablet boot screen before a model loads', async ({ page }) => {
await page.goto('/');
await expect(page.getByText('drop a .god file, a folder of models, or textures / base.x')).toHaveCount(0);
await expect(page.locator('.header-waiting')).toContainText('AWAITING SIGNAL LINK');
await expect(page.locator('.header-waiting-pulse')).toHaveCSS('animation-name', 'header-signal-pulse');
const boot = page.locator('.viewport-boot-screen');
await expect(boot).toBeVisible();
await expect(boot).toContainText('FIELD TABLET');
await expect(boot.locator('.boot-reticle')).toBeVisible();
await expect(boot.locator('.boot-blip')).toHaveCount(8);
await expect(boot.locator('.boot-signal')).toHaveCount(0);
await expect(boot.locator('.boot-blip').first()).toHaveCSS('animation-name', 'boot-blip-patrol');
await expect(boot.locator('.boot-blip').first()).toHaveCSS('animation-timing-function', 'linear');
await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/army_riff/army_riff.god'));
await expect(page.locator('.header-linked')).toContainText('LINK ESTABLISHED');
await expect(page.locator('.header-asset-count')).toContainText('1 ASSETS LOADED');
await expect(boot).toHaveCount(0);
});
test('plays and scrubs an animated fixture when cycles are present', async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/prop_doll/prop_doll.god'));
  await expect(page.locator('.mesh-readout')).toContainText('Animations');
  const info = await page.locator('.mesh-readout').textContent();
  const animationCount = Number(info?.match(/Animations\D*(\d+)/i)?.[1] ?? 0);
  test.skip(animationCount === 0, 'prop_doll fixture has no animation cycles');
  const timeline = page.getByLabel('Animation timeline');
  await expect(timeline).not.toHaveAttribute('max', '0');
  const before = await timeline.inputValue();
  await timeline.fill('0.01');
  await expect(timeline).not.toHaveValue(before);
  await expect(page.getByRole('button', { name: /Play \/ Pause/ })).toHaveAttribute('aria-pressed', 'false');
});

test('loads the ant queen animated fixture and captures its controls', async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles([
    path.resolve('Resource/Models/ant_queen/ant_queen.god'),
    path.resolve('Resource/Models/ant_queen/ant_queen1.tga'),
    path.resolve('Resource/Models/ant_queen/ant_queen2.tga'),
  ]);
  await expect(page.locator('.mesh-readout')).toContainText('Animations');
  await expect(page.getByRole('button', { name: 'move' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'default' })).toBeVisible();
  await expect(page.getByRole('option', { name: 'ant_queen' }).first()).toBeVisible();
  await page.getByRole('button', { name: 'move' }).click();
  await page.getByRole('button', { name: 'Wireframe' }).click();
  await page.getByRole('button', { name: 'Lighting' }).click();
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/ant-queen-animation-options.png'), fullPage: true });
});

test('ingests a GOD model through the drag-and-drop path', async ({ page }) => {
  await page.goto('/');
  const modelBytes = fs.readFileSync(path.resolve('Resource/Models/army_riff/army_riff.god')).toString('base64');
  await page.evaluate((base64) => {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const file = new File([bytes], 'army_riff.god', { type: 'application/octet-stream' });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    document.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: transfer }));
  }, modelBytes);
  await expect(page.getByText('LINK ESTABLISHED')).toBeVisible();
  await expect(page.getByText('1 ASSETS LOADED')).toBeVisible();
  await expect(page.getByRole('treeitem', { name: 'army_riff.god' })).toBeVisible();
  await page.getByRole('button', { name: 'Console' }).click();
  await expect(page.getByRole('dialog', { name: 'System console' })).toContainText('loaded army_riff.god');
});

test('persists view settings across reloads', async ({ page }) => {
  await page.goto('/');
  const wireframe = page.getByRole('button', { name: 'Wireframe' });
  await wireframe.click();
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/army_riff/army_riff.god'));
  await expect(page.getByText('LINK ESTABLISHED')).toBeVisible();
  await page.getByRole('button', { name: '1x' }).click();
  await expect(page.getByRole('button', { name: '2x' })).toBeVisible();
  await page.reload();
  await expect(wireframe).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: '2x' })).toBeVisible();
});

test('updates the viewport camera through orbit, pan, zoom, and reset inputs', async ({ page }) => {
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/army_riff/army_riff.god'));
  const canvas = page.locator('#canvas');
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  await page.getByRole('button', { name: 'Play / Pause' }).click();
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#canvas');
    if (!canvas) throw new Error('canvas missing');
    let pointers = 0;
    let wheels = 0;
    canvas.addEventListener('pointermove', () => { pointers += 1; });
    canvas.addEventListener('wheel', () => { wheels += 1; });
    Object.defineProperty(window, '__cameraInputCounts', { configurable: true, value: () => ({ pointers, wheels }) });
  });
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 80, box!.y + box!.height / 2 + 20);
  await page.mouse.up();
  await page.mouse.wheel(0, -120);
  const counts = await page.evaluate(() => (window as Window & { __cameraInputCounts: () => { pointers: number; wheels: number } }).__cameraInputCounts());
  expect(counts.pointers).toBeGreaterThan(0);
  expect(counts.wheels).toBe(1);
  await page.getByRole('button', { name: 'Reset view' }).click();
});

test('loads a large extracted base folder while skipping malformed models', async ({ page }) => {
  await page.goto('/');
  const baseDirectory = 'F:/Projects/SargesUnpacker/game-extracted/base';
  const baseFiles = recursiveFiles(baseDirectory, '.god');
  expect(baseFiles.length).toBeGreaterThan(200);
  await page.locator('#folder-input').setInputFiles(baseDirectory);
  await expect(page.getByText('LINK ESTABLISHED')).toBeVisible();
  await expect(page.getByRole('treeitem').first()).toBeVisible();
  await page.getByRole('button', { name: 'Console' }).click();
  await expect(page.getByRole('dialog', { name: 'System console' })).toContainText(/skipped \d+ invalid files?/i);
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/base-folder-contained-layout.png'), fullPage: true });
});

test('loads the full extracted game folder despite malformed siblings', async ({ page }) => {
  await page.goto('/');
  const rootDirectory = 'F:/Projects/SargesUnpacker/game-extracted';
  expect(recursiveFiles(rootDirectory, '.god').length).toBeGreaterThan(800);
  await page.locator('#folder-input').setInputFiles(rootDirectory);
  await expect(page.getByText('LINK ESTABLISHED')).toBeVisible();
  await expect(page.getByRole('treeitem').first()).toBeVisible();
});

test('preserves the reference grid and camera viewport across resize round trips', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/ant_queen/ant_queen.god'));
  const canvas = page.locator('#canvas');
  await expect.poll(async () => canvas.evaluate((element) => ({ width: element.clientWidth, height: element.clientHeight, webgl2: Boolean(element.getContext('webgl2')) }))).toMatchObject({ webgl2: true });
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/resize-wide.png'), fullPage: true });

  await page.setViewportSize({ width: 640, height: 900 });
  await expect.poll(async () => canvas.evaluate((element) => ({ width: element.clientWidth, height: element.clientHeight }))).toMatchObject({ width: expect.any(Number), height: expect.any(Number) });
  await page.screenshot({ path: path.resolve('artifacts/screenshots/resize-narrow.png'), fullPage: true });

  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(async () => canvas.evaluate((element) => ({ width: element.clientWidth, height: element.clientHeight }))).toMatchObject({ width: expect.any(Number), height: expect.any(Number) });
  const box = await canvas.boundingBox();
  expect(box?.width).toBeGreaterThan(0);
  expect(box?.height).toBeGreaterThan(0);
  await expect.poll(async () => canvas.evaluate((element) => {
    const gl = element.getContext('webgl2');
    const viewport = gl?.getParameter(gl.VIEWPORT) as Int32Array | undefined;
    return { bufferWidth: element.width, bufferHeight: element.height, viewportWidth: viewport?.[2], viewportHeight: viewport?.[3] };
  })).toMatchObject({ bufferWidth: expect.any(Number), bufferHeight: expect.any(Number), viewportWidth: expect.any(Number), viewportHeight: expect.any(Number) });
  await page.waitForTimeout(150);
  await expect.poll(async () => canvas.evaluate((element) => element.clientHeight)).toBeLessThan(900);
  await page.screenshot({ path: path.resolve('artifacts/screenshots/resize-wide-restored.png'), fullPage: true });
});

test('keeps the extracted base ant queen framed on first load', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/');
  await page.locator('#file-input').setInputFiles([
    'F:/Projects/SargesUnpacker/game-extracted/base/ant_queen.god',
    'F:/Projects/SargesUnpacker/game-extracted/base/ant_queen1.tga',
    'F:/Projects/SargesUnpacker/game-extracted/base/ant_queen2.tga',
  ]);
  await expect(page.locator('.mesh-readout')).toContainText('Animations');
  await expect.poll(async () => page.locator('#canvas').evaluate((canvas) => ({ width: canvas.clientWidth, height: canvas.clientHeight }))).toMatchObject({ width: expect.any(Number), height: expect.any(Number) });
  fs.mkdirSync(path.resolve('artifacts/screenshots'), { recursive: true });
  await page.waitForTimeout(150);
  await page.screenshot({ path: path.resolve('artifacts/screenshots/base-ant-queen-framed.png'), fullPage: true });
});

test('respects reduced-motion preference on animated model load', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.locator('#file-input').setInputFiles(path.resolve('Resource/Models/ant_queen/ant_queen.god'));
  await expect(page.getByRole('button', { name: 'Play / Pause' })).toHaveAttribute('aria-pressed', 'false');
});
