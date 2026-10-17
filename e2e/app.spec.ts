import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const value = '#value';
const key = (k: string) => `[data-key="${k}"]`;

let errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text())); // includes CSP violations
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

test('US-0/US-2: clicking 7 + 5 = shows 12, adds history, announces and ripples', async ({ page }) => {
  for (const k of ['7', '+', '5', '=']) await page.click(key(k));
  await expect(page.locator(value)).toHaveText('12');
  await expect(page.locator('#expr')).toHaveText('7 + 5 =');
  await expect(page.locator('#display')).toHaveAttribute('data-phase', 'result');
  await expect(page.locator('#status')).toHaveText('equals 12');
  await expect(page.locator('#history-list li').first()).toContainText('7 + 5 =');
  await expect(page.locator('#bg .spark').first()).toBeAttached();
});

test('US-3: keyboard input, Enter after a click still means equals, Escape clears', async ({ page }) => {
  await page.click(key('2'));
  await page.keyboard.type('+3*4');
  await page.keyboard.press('Enter');
  await expect(page.locator(value)).toHaveText('14');
  await page.keyboard.press('Escape');
  await expect(page.locator(value)).toHaveText('0');
  await page.keyboard.type('5/0');
  await page.keyboard.press('Enter');
  await expect(page.locator(value)).toHaveText("Can't divide by 0");
  await expect(page.locator('#status')).toHaveText("Can't divide by 0");
});

test('US-3: Space after a click does not repeat the key', async ({ page }) => {
  await page.click(key('7'));
  await page.keyboard.press(' ');
  await expect(page.locator(value)).toHaveText('7');
});

test('US-4: history reuse, persistence and clear', async ({ page }) => {
  await page.keyboard.type('6*7');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await page.reload();
  const row = page.locator('#history-list button').first();
  await expect(row).toContainText('42');
  await row.click();
  await expect(page.locator(value)).toHaveText('42');
  await page.keyboard.type('+1');
  await page.keyboard.press('Enter'); // focus is on a history row moved there by a click: Enter must mean "="
  await expect(page.locator(value)).toHaveText('43');
  await page.click('#history-clear');
  await expect(page.locator('#history-empty')).toBeVisible();
  await page.reload();
  await expect(page.locator('#history-list li')).toHaveCount(0);
});

test('US-5: theme toggle switches, persists and has no console errors', async ({ page }) => {
  const toggle = page.locator('#theme-toggle');
  const before = await toggle.getAttribute('aria-pressed');
  await toggle.click();
  await expect(toggle).not.toHaveAttribute('aria-pressed', before!);
  await page.reload();
  await expect(toggle).not.toHaveAttribute('aria-pressed', before!);
});

test('US-1: background has glyphs, pauses on demand and ignores pointer', async ({ page }) => {
  expect(await page.locator('#bg .glyph').count()).toBeGreaterThan(10);
  await page.click('#motion-toggle');
  await expect(page.locator('#bg')).toHaveAttribute('data-user-paused', '');
  await expect(page.locator('#motion-toggle')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#bg')).toHaveCSS('pointer-events', 'none');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`US-6: no axe violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const k of ['7', '+', '5', '=']) await page.click(key(k));
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).exclude('#bg').analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test('US-6: phone width has no sideways scroll and 44px keys, even with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.evaluate(() => (document.documentElement.style.fontSize = '150%')); // text-only enlargement
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const box = await page.locator(key('5')).boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  const keys = await page.locator('.key').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  const overlap = keys.some((a, i) => keys.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
  expect(overlap).toBe(false);
});
