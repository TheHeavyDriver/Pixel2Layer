import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

const POSTER_PATH = 'e2e/fixtures/poster.png';

async function reconstruct(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Upload an image' }).click();
  const modal = page.getByTestId('upload-modal');
  await expect(modal).toBeVisible();
  await modal.locator('input[type="file"]').setInputFiles(POSTER_PATH);
  await expect(page.getByTestId('upload-preview')).toBeVisible();
  await modal.getByTestId('reconstruct-button').click();
  await expect(page.getByTestId('overall-progress')).toBeVisible();
  await expect(page.getByTestId('editor-screen')).toBeVisible({ timeout: 90_000 });
}

test('recolours a segmented image part from the color wheel/hex field', async ({ page }) => {
  await reconstruct(page);

  // Find the raster cutout layer: its properties panel shows the "image" type.
  const layers = page.getByRole('option');
  const layerCount = await layers.count();
  let imageSelected = false;
  for (let i = 0; i < layerCount; i += 1) {
    await layers.nth(i).click();
    const panel = page.getByTestId('properties-panel');
    if (await panel.getByText('image', { exact: true }).count()) {
      imageSelected = true;
      break;
    }
  }
  expect(imageSelected).toBe(true);

  // The recolor controls sit alongside brightness/contrast.
  const hex = page.getByTestId('recolor-hex');
  await expect(hex).toBeVisible();
  await hex.fill('#FF00FF');
  await hex.press('Enter');

  // Adjusting strength keeps the chosen color.
  const strength = page.getByTestId('recolor-strength');
  await expect(strength).toBeVisible();
  await strength.fill('60');

  // Saving the project persists the recolor filter.
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save .p2l' }).click();
  const p2l = await download;
  const path = test.info().outputPath('recolored.p2l');
  await p2l.saveAs(path);

  const payload = JSON.parse(await readFile(path, 'utf8')) as {
    scene: { layers: Array<{ filters?: { color?: string; colorStrength?: number } }> };
  };
  const recolored = payload.scene.layers.find((l) => l.filters?.color === '#FF00FF');
  expect(recolored).toBeTruthy();
  expect(recolored?.filters?.colorStrength).toBe(0.6);

  // Clearing the color restores the original cutout.
  await page.getByTestId('recolor-clear').click();
  await expect(page.getByTestId('recolor-clear')).toHaveCount(0);
});
