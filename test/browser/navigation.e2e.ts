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

test('Welcome defers workspace downloads and navigation focuses each heading', async ({ page }) => {
	const requests: string[] = [];
	page.on('request', request => {
		if (request.resourceType() === 'script') requests.push(request.url());
	});
	await page.goto('/#welcome');
	await expect(page.locator('figure .bench-svg').first()).toBeVisible();
	expect(requests.join('\n')).not.toMatch(/(Workspace|Workshop|BoardSetup|HardwareWorkbench|glossary)-.*\.js/);

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	for (const [name, heading] of [['Learn', 'Learn electronics by doing'], ['Playground', 'My Board'], ['Reference', 'Reference']]) {
		await nav.getByRole('link', { name }).click();
		await expect(page.getByRole('heading', { name: heading, exact: true })).toBeFocused();
	}
	await page.goBack();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeFocused();
});

test('a failed workspace download leaves the other destinations usable', async ({ page }) => {
	await page.route('**/assets/ReferenceWorkspace-*.js', route => route.abort());
	await page.goto('/#welcome');
	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	await nav.getByRole('link', { name: 'Reference' }).click();
	await expect(page.getByRole('alert')).toContainText('reload the page');
	await expect(page.getByRole('alert')).toBeFocused();
	await nav.getByRole('link', { name: 'Learn' }).click();
	await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeFocused();
});

test('a failed board setup download can be dismissed with Escape', async ({ page }) => {
	await page.route('**/assets/BoardSetup-*.js', route => route.abort());
	await page.goto('/#welcome');
	const connect = page.getByRole('button', { name: 'Connect a real board' });
	await connect.click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('alert')).toContainText('Board setup could not load');
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(connect).toBeFocused();
});

test('Workshop opens a lesson and returns to the plan and live setup', async ({ page }) => {
	await page.goto('/#workshop');
	await page.locator('a[href="#workshop/board"]').first().click();
	await expect(page.locator('[data-view-heading]')).toBeFocused();
	await page.getByRole('link', { name: 'Workshop plan' }).click();
	await expect(page.getByRole('heading', { name: 'From a blinking light to live data' })).toBeFocused();
	await page.locator('a[href="#workshop/live"]').first().click();
	await expect(page.getByRole('heading', { name: 'Build your room monitor', level: 1 })).toBeFocused();
	await expect(page.getByRole('button', { name: 'Start guided setup' })).toBeVisible();
});
