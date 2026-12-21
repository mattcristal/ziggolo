import { chunk, routeChunk } from './chunks';
import { expect, test } from '@playwright/test';

test('the browser can load the site favicon', async ({ page }) => {
	await page.goto('/');
	await page.locator('link[rel="icon"]').evaluate(async (link: HTMLLinkElement) => {
		const icon = new Image();
		icon.src = link.href;
		await icon.decode();
	});
});

test('back and forward restore the selected Messages tab and Playground page', async ({ page }) => {
	await page.goto('/playground');
	await page.getByRole('link', { name: 'Messages' }).click();
	const serial = page.getByRole('tab', { name: /Serial Console/ });
	const bus = page.getByRole('tab', { name: /I2C1 Bus/ });
	await bus.click();
	await expect(page).toHaveURL(/\/playground\/console\/i2c$/);
	await page.goBack();
	await expect(serial).toHaveAttribute('aria-selected', 'true');
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
	await page.goForward();
	await expect(serial).toHaveAttribute('aria-selected', 'true');
	await page.goForward();
	await expect(bus).toHaveAttribute('aria-selected', 'true');
	await expect(page).toHaveURL(/\/playground\/console\/i2c$/);
});

test('Simulation shows controls without the board lesson', async ({ page }) => {
	await page.goto('/playground');
	await page.getByRole('button', { name: /Connection mode: Simulation/ }).click();
	await expect(page.getByText('Simulation controls')).toBeVisible();
	await expect(page.getByRole('button', { name: 'From board to browser' })).toHaveCount(0);
});

test('keyboard navigation opens setup and Escape returns focus to the launcher', async ({ page }) => {
	await page.goto('/');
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
	await page.goto('/');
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
		await page.goto('/');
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

test('Welcome defers workspace downloads and navigation focuses each heading', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', request => {
		if (request.resourceType() === 'script') requests.push(request.url());
	});
	await page.goto('/');
	await expect(page.locator('figure .bench-svg').first()).toBeVisible();
	for (const url of [routeChunk('learn'), routeChunk('playground'), routeChunk('reference'), chunk('BoardSetup')]) {
		expect(requests.map(request => new URL(request).pathname)).not.toContain(url);
	}

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	for (const [name, heading] of [['Learn', 'Learn electronics by doing'], ['Playground', 'My Board'], ['Reference', 'Reference']]) {
		await nav.getByRole('link', { name }).click();
		await expect(page.getByRole('heading', { name: heading, exact: true })).toBeFocused();
	}
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeFocused();
});

test('a failed workspace download leaves the other destinations usable', async ({ page }) => {
	await page.route(routeChunk('reference'), route => route.abort());
	await page.goto('/');
	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	await nav.getByRole('link', { name: 'Reference' }).click();
	await expect(page.getByRole('alert')).toContainText('reload the page');
	await expect(page.getByRole('alert')).toBeFocused();
	await nav.getByRole('link', { name: 'Learn' }).click();
	await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeFocused();
});

test('a failed board setup download can be dismissed with Escape', async ({ page }) => {
	await page.route(chunk('BoardSetup'), route => route.abort());
	await page.goto('/');
	const connect = page.getByRole('button', { name: 'Connect a real board' });
	await connect.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('alert')).toContainText('Board setup could not load');
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(connect).toBeFocused();
});

test('old bookmarks open their canonical paths and take priority over saved destinations', async ({ page }) => {
	await page.goto('/#console/i2c');
	await expect(page).toHaveURL('/playground/console/i2c');
	await expect(page.getByRole('tab', { name: /I2C1 Bus/ })).toHaveAttribute('aria-selected', 'true');
	await page.goto('/#reference/cpu');
	await expect(page).toHaveURL('/reference/cpu');
	await expect(page.locator('#term-cpu')).toBeFocused();
	await page.goto('/');
	await expect(page).toHaveURL('/playground/console/i2c');
	await page.goto('/#learn/night-light');
	await expect(page).toHaveURL('/learn/night-light');
	await expect(page.getByRole('heading', { name: 'Automatic night light' })).toBeVisible();
	await page.goto('/#welcome');
	await expect(page).toHaveURL('/');
	await expect(page.getByRole('heading', { name: /room monitor/ })).toBeVisible();
});

test.describe('prerendered content', () => {
	test.use({ javaScriptEnabled: false });

	test('lessons and definitions have readable HTML and individual metadata', async ({ page }) => {
		await page.goto('/learn/night-light');
		await expect(page).toHaveTitle('Automatic night light — Ziggolo');
		await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /hallway/);
		await expect(page.getByText(/Connect the light sensor and choose/)).toBeVisible();
		await page.goto('/reference/cpu');
		await expect(page).toHaveTitle('CPU — Ziggolo');
		await expect(page.locator('#meaning-cpu')).toContainText('follows instructions');
		await expect(page.locator('#meaning-cpu')).toBeVisible();
	});
});
