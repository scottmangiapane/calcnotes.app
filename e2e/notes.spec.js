import { answers, editor, expect, noteNames, openNotes, openWith, search, test, toast } from './helpers';

const NOTES = {
  trip: '# Road trip\nmiles = 480',
  food: '# Groceries\neggs = 4.29\nroad_snacks = 12',
  rent: '# Rent\nrent = 1850',
};

test('answers appear while typing and survive a reload', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Welcome to CalcNotes - CalcNotes');
  await openNotes(page);
  await page.getByRole('button', { exact: true, name: 'New note' }).click();
  await expect(editor(page)).toBeFocused();
  await page.keyboard.type('price = 24.50\nprice * 3');
  await expect(answers(page)).toHaveText(['24.5', '73.5']);
  await page.reload();
  await expect(answers(page)).toHaveText(['24.5', '73.5']);
});

test('a new note is ready before anything else can be typed', async ({ page }) => {
  await openWith(page, NOTES);
  await openNotes(page);
  const text = await page.getByRole('button', { exact: true, name: 'New note' }).evaluate(async (button) => {
    button.click();
    // Long enough for React to draw, but not for the browser to announce the new address.
    await Promise.resolve();
    return document.querySelector('#editor-typing').value;
  });
  expect(text).toBe('# New note\n\n');
});

test('searching finds notes by name, then by content', async ({ page }) => {
  await openWith(page, NOTES);
  await openNotes(page);
  await expect(search(page)).toBeFocused();
  await page.keyboard.type('road');
  await expect(noteNames(page)).toHaveText(['Road trip', 'Groceries']);
  await expect(page.locator('.notes-menu-line')).toHaveText(['road_snacks = 12']);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveTitle('Groceries - CalcNotes');
  await expect(search(page)).toBeHidden();
  await expect(editor(page)).toBeFocused();
});

test('pinned notes stay on top', async ({ page }) => {
  await openWith(page, NOTES);
  await openNotes(page);
  await page.getByRole('button', { name: 'Pin Rent' }).click();
  await expect(noteNames(page)).toHaveText(['Rent', 'Road trip', 'Groceries']);
  await page.reload();
  await openNotes(page);
  await expect(noteNames(page)).toHaveText(['Rent', 'Road trip', 'Groceries']);
});

test('several notes can be deleted, then all brought back', async ({ page }) => {
  await openWith(page, NOTES, { pinned: ['rent'] });
  await openNotes(page);
  await page.getByRole('button', { name: 'Delete Road trip' }).click();
  await expect(page).toHaveTitle('Groceries - CalcNotes');
  await expect(search(page)).toBeFocused();
  await page.getByRole('button', { name: 'Delete Rent' }).click();
  await expect(noteNames(page)).toHaveText(['Groceries']);
  await expect(toast(page)).toContainText('Deleted 2 notes');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page).toHaveTitle('Road trip - CalcNotes');
  await expect(toast(page)).toHaveCount(0);
  await expect(search(page)).toBeHidden();
  await openNotes(page);
  await expect(noteNames(page)).toHaveText(['Rent', 'Road trip', 'Groceries']);
});

test('the menus fit on a phone', async ({ page }) => {
  await page.setViewportSize({ height: 667, width: 375 });
  await openWith(page, { ...NOTES, long: '# A very long note name that cannot fit on a phone' });
  for (const [button, menu] of [['Notes', '.notes-menu-list'], ['Settings', '.settings-menu-list']]) {
    await page.getByRole('button', { exact: true, name: button }).click();
    const box = await page.locator(menu).boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(375);
    expect(box.y + box.height).toBeLessThanOrEqual(667);
    await page.keyboard.press('Escape');
    await expect(page.locator(menu)).toBeHidden();
  }
});
