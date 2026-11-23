import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

function filesWith(root: string, extensions: string[]): string[] {
  const output: string[] = [];
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (extensions.some((extension) => entry.name.toLowerCase().endsWith(extension))) output.push(full);
    }
  };
  visit(root);
  return output;
}

test('exports representative textured models to GLB and OBJ bundles', async ({ page }) => {
  const base = path.resolve('F:/Projects/SargesUnpacker/game-extracted/base');
  const modelNames = ['army_minesweeper.god', 'army_bomb1.god', 'army_bulldozer.god'];
  const models = modelNames.map((name) => path.join(base, name));
  await page.goto('/');
  await page.locator('#file-input').setInputFiles([...models, ...filesWith(base, ['.tga', '.bmp'])]);
  await expect(page.getByText(/LINK ESTABLISHED/)).toBeVisible();
  await page.getByRole('button', { name: 'Team Color' }).click();
  await page.locator('#team-color-select').selectOption({ label: 'Green' });
  await expect(page.locator('#team-color-select')).toHaveValue('Green');
  await page.waitForTimeout(100);
  fs.mkdirSync(path.resolve('artifacts/exports/parity'), { recursive: true });
  for (const name of modelNames) {
    await page.getByRole('treeitem', { name }).click();
    const exportButton = page.getByRole('button', { name: 'Export model' });
    await exportButton.click();
    const glbDownload = page.waitForEvent('download');
    await page.getByRole('menuitem', { name: 'GLB / Blender' }).click();
    await (await glbDownload).saveAs(path.resolve(`artifacts/exports/parity/${name.replace('.god', '')}.glb`));
    await exportButton.click();
    const objDownload = page.waitForEvent('download');
    await page.getByRole('menuitem', { name: 'OBJ + textures' }).click();
    await (await objDownload).saveAs(path.resolve(`artifacts/exports/parity/${name.replace('.god', '')}.zip`));
  }
});
