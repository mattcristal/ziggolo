import { expect, test } from '@playwright/test';

for (const width of [390, 768, 1280]) {
	test(`weather sensor wiring matches console status at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/#workbench');
		const tools = page.getByRole('navigation', { name: 'Playground tools' });
		const cable = page.getByRole('button', { name: /^Weather sensor cable/ });
		const command = page.getByRole('textbox', { name: 'RP2350 serial console command' });

		for (const state of ['OFF', 'PWR']) {
			await cable.click();
			await expect(cable).toHaveAttribute('aria-pressed', String(state === 'PWR'));
			await tools.getByRole('link', { name: /Messages/ }).click();
			await command.fill('status');
			await command.press('Enter');
			await expect(page.getByText(`BH1750(0x23)=PWR | BME280(0x76)=${state}`)).toBeVisible();
			await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
			await tools.getByRole('link', { name: 'My Board' }).click();
		}
	});
}

test('Dashboard explains a failed download and recovers after reload', async ({ page }) => {
	// Block both Vite's preload and the dynamic import until the learner reloads.
	const dashboard = '**/assets/SensorDashboard-*.js';
	await page.route(dashboard, route => route.abort());
	await page.goto('/#dashboard');
	await expect(page.getByRole('alert')).toContainText('Dashboard could not load');
	await page.unroute(dashboard);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Export CSV' })).toBeEnabled();
});

test('Messages explains a failed Serial Console download and recovers after reload', async ({ page }) => {
	const consoleModule = '**/assets/SerialConsole-*.js';
	await page.route(consoleModule, route => route.abort());
	await page.goto('/#console');
	await expect(page.getByRole('alert')).toContainText('Serial Console could not load');
	await page.unroute(consoleModule);
	await page.reload();
	await expect(page.getByRole('textbox', { name: 'RP2350 serial console command' })).toBeVisible();
});
