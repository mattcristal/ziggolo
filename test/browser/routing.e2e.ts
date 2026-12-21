import { expect, test } from '@playwright/test';
import { paths } from '../routes';

test('every public route serves HTML directly without a redirect', async ({ request }) => {
	for (const path of paths) {
		const response = await request.get(path, { maxRedirects: 0, headers: { Accept: 'text/html' } });
		expect(response.status(), path).toBe(200);
		expect(response.headers()['content-type'], path).toContain('text/html');
		await response.dispose();
	}
});

for (const [path, section, title] of [
	['/learn/board', 'Learn', 'Meet your board — Ziggolo'],
	['/learn/night-light', 'Learn', 'Automatic night light — Ziggolo'],
	['/reference/cpu', 'Reference', 'CPU — Ziggolo'],
	['/playground/code', 'Playground', 'Code Editor — Ziggolo Playground'],
	['/playground/console/i2c', 'Playground', 'Messages — Ziggolo Playground'],
]) {
	test(path + ' opens and refreshes independently of saved preferences', async ({ page }) => {
		await page.addInitScript(() => {
			localStorage.setItem('ziggolo:welcome-complete', '1');
			localStorage.setItem('ziggolo:preferred-mode', 'playground');
			localStorage.setItem('ziggolo:playground-page', '#dashboard');
		});
		const url = path + '?from=bookmark';
		for (const open of [() => page.goto(url), () => page.reload()]) {
			expect((await open())?.status()).toBe(200);
			await expect(page).toHaveURL(url);
			await expect(page).toHaveTitle(title);
			await expect(page.locator('header nav [aria-current=page]')).toHaveText(section);
			if (path.startsWith('/learn/')) await expect(page.locator('#guided-setup-title')).toBeVisible();
			if (path === '/reference/cpu') await expect(page.locator('#meaning-cpu')).toBeVisible();
			if (path === '/playground/code') await expect(page.getByRole('button', { name: 'Blink LED' })).toBeVisible();
			if (path === '/playground/console/i2c') {
				await expect(page.getByRole('tab', { name: /I2C1 Bus/ })).toHaveAttribute('aria-selected', 'true');
			}
		}
	});
}

const missing = ['/learn/nonexistent', '/reference/invalid', '/playground/unknown', '/playground/console/invalid', '/random-page'];

test('unknown paths return HTTP 404 on a fresh document request', async ({ page }) => {
	for (const path of missing) {
		const response = await page.goto(path);
		expect(response?.status(), path).toBe(404);
		await expect(page).toHaveURL(path);
		await expect(page.getByRole('alert')).toContainText('Page not found');
	}
});

for (const path of missing) {
	test('a broken link to ' + path + ' offers a way back to learning', async ({ page }) => {
		await page.goto('/learn/board');
		await expect(page.locator('#guided-setup-title')).toBeVisible();
		// Simulate an outdated internal link through SvelteKit's normal click handler.
		const link = page.getByRole('link', { name: 'All activities' });
		await link.evaluate((node, href) => node.setAttribute('href', href), path);
		await link.click();
		await expect(page).toHaveURL(path);
		const error = page.getByRole('alert');
		await expect(error).toContainText('Page not found');
		await expect(page).toHaveTitle('Page unavailable — Ziggolo');
		await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Learn' }).click();
		await expect(page).toHaveURL('/learn');
		await expect(page.getByRole('link', { name: 'Continue learning' })).toHaveAttribute('href', '/learn/board');
		await expect(error).toHaveCount(0);
	});
}
