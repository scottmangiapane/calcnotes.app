import { answers, editor, expect, openWith, test, toast } from './helpers';

const NOTE = { a: '79.38 / 5\n1 + oops\nidentity(40)\n7 * 7' };

test('clicking an answer copies it at full precision', async ({ page }) => {
  await openWith(page, NOTE);
  await answers(page).first().click();
  await expect(toast(page)).toHaveText('Copied 15.876');
  expect(await page.evaluate(() => window.copied)).toEqual(['15.876']);
  await expect(editor(page)).toBeFocused();
  await expect(toast(page)).toHaveCount(0);
});

test('a long answer is copied whole but shown cut short', async ({ page }) => {
  await openWith(page, NOTE);
  await answers(page).nth(1).click({ position: { x: 20, y: 5 } });
  await expect(toast(page)).toContainText('Copied [[1, 0, 0');
  const [copied] = await page.evaluate(() => window.copied);
  expect(copied.length).toBeGreaterThan(4000);
  expect((await toast(page).boundingBox()).width).toBeLessThan(500);
});

test('the keyboard reaches every answer', async ({ page }) => {
  await openWith(page, NOTE);
  await expect(editor(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(answers(page).first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: 'Error' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Undefined symbol oops')).toBeVisible();
  await page.keyboard.press('End');
  await expect(answers(page).last()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(toast(page)).toHaveText('Copied 49');
  await page.keyboard.press('Shift+Tab');
  await expect(editor(page)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(answers(page).last()).toBeFocused();
});
