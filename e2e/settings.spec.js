import { readFile } from 'node:fs/promises';

import { answers, expect, noteNames, openNotes, openSettings, openWith, test, toast } from './helpers';

test('settings apply right away and survive a reload', async ({ page }) => {
  await openWith(page, { a: '12345.678' });
  for (const name of ['0.0', '1,000', 'Dracula']) {
    await openSettings(page);
    await page.getByRole('button', { exact: true, name }).click();
  }
  for (const reload of [false, true]) {
    if (reload) {
      await page.reload();
    }
    await expect(answers(page)).toHaveText(['12,345.7']);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dracula');
  }
});

test('an export can be imported, skipped and undone', async ({ page }, testInfo) => {
  await openWith(page, { a: '# Road trip', b: '# Groceries' }, { pinned: ['b'] });
  await openSettings(page);
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export notes' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toMatch(/^CalcNotes \d{4}-\d\d-\d\d\.json$/);
  const file = testInfo.outputPath('backup.json');
  await download.saveAs(file);
  expect(JSON.parse(await readFile(file, 'utf8')).notes).toHaveLength(2);

  async function importFile() {
    await openSettings(page);
    const choosing = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Import notes' }).click();
    await (await choosing).setFiles(file);
  }

  await importFile();
  await expect(toast(page)).toHaveText('You already have all of those notes');

  await page.evaluate(() => localStorage.clear());
  await openWith(page, { c: '# Rent' });
  await importFile();
  await expect(toast(page)).toContainText('Imported 2 notes');
  await openNotes(page);
  await expect(noteNames(page)).toHaveText(['Groceries', 'Road trip', 'Rent']);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Undo' }).click();
  await openNotes(page);
  await expect(noteNames(page)).toHaveText(['Rent']);
});
