import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

// Copying is recorded in the page, so running the tests leaves the real clipboard alone.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      window.copied = [];
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (text) => { window.copied.push(text); } },
      });
    });
    await use(page);
  },
});

// Starts with these notes, given as { id: text }, and opens the first.
export async function openWith(page, notes, settings = {}) {
  await page.goto('/favicon.svg');
  await page.evaluate(({ notes, settings }) => {
    for (const [id, text] of Object.entries(notes)) {
      localStorage.setItem('note:' + id, JSON.stringify(text));
    }
    localStorage.setItem('notes', JSON.stringify(Object.keys(notes)));
    for (const [key, value] of Object.entries(settings)) {
      localStorage.setItem(key, JSON.stringify(value));
    }
  }, { notes, settings });
  await page.goto('/');
}

export const answers = (page) => page.getByRole('group', { name: 'Answers' }).locator('.solution');
export const editor = (page) => page.locator('#editor-typing');
export const noteNames = (page) => page.locator('.notes-menu-name');
export const openNotes = (page) => page.getByRole('button', { exact: true, name: 'Notes' }).click();
export const openSettings = (page) => page.getByRole('button', { exact: true, name: 'Settings' }).click();
export const search = (page) => page.getByRole('textbox', { name: 'Search notes' });
export const toast = (page) => page.locator('.toast:popover-open');
