import { expect, test } from '@playwright/test';

test('back and forward restore the selected Messages tab and Playground page', async ({ page }) => {
	await page.goto('/#workbench');
	await page.getByRole('link', { name: 'Messages' }).click();
	const serial = page.getByRole('tab', { name: /Serial Console/ });
	const bus = page.getByRole('tab', { name: /I2C1 Bus/ });
	await bus.click();
	await expect(page).toHaveURL(/#console\/i2c$/);
	await page.goBack();
	await expect(serial).toHaveAttribute('aria-selected', 'true');
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
	await page.goForward();
	await expect(serial).toHaveAttribute('aria-selected', 'true');
	await page.goForward();
	await expect(bus).toHaveAttribute('aria-selected', 'true');
	await expect(page).toHaveURL(/#console\/i2c$/);
});

test('keyboard navigation opens setup and Escape returns focus to the launcher', async ({ page }) => {
	await page.goto('/#welcome');
	const learn = page.getByRole('main').getByRole('link', { name: 'Learn', exact: true });
	const connect = page.getByRole('button', { name: 'Connect a real board' });
	await learn.focus();
	await page.keyboard.press('Tab');
	await expect(connect).toBeFocused();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('heading', { name: /Gather your parts/ })).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(dialog.getByRole('checkbox', { name: /Board only/ })).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(connect).toBeFocused();
});

test('theme changes survive reload and System follows the browser', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/#welcome');
	const toggle = page.getByRole('button', { name: 'Toggle color theme' });
	const root = page.locator('html');
	for (const theme of ['Dark', 'Light', 'System']) {
		await toggle.click();
		await page.getByRole('menuitem', { name: theme }).click();
		const expected = theme === 'Dark' ? 'dark' : 'light';
		await expect(root).toHaveCSS('color-scheme', expected);
		await page.reload();
		await expect(toggle).toBeVisible();
		await expect(root).toHaveCSS('color-scheme', expected);
	}
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect(root).toHaveCSS('color-scheme', 'dark');
});

for (const width of [320, 768, 1280]) {
	test(`Welcome exposes all three header destinations at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await page.goto('/#welcome');
		const nav = page.getByRole('banner').getByRole('navigation', { name: 'Main navigation' });
		await expect(nav.getByRole('link')).toHaveText(['Learn', 'Playground', 'Reference']);
		await expect(nav.locator('[aria-current]')).toHaveCount(0);
		for (const name of ['Learn', 'Playground', 'Reference']) {
			await expect(nav.getByRole('link', { name })).toBeInViewport({ ratio: 1 });
		}
		await nav.getByRole('link', { name: 'Playground' }).click();
		await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
	});
}
