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

test('virtual polling waits for Playground and pauses on Reference', async ({ page }) => {
	await page.clock.install();
	await page.goto('/#welcome');
	await expect(page.getByRole('heading', { name: /room monitor/ })).toBeVisible();
	const count = () => page.evaluate(() => window.__ziggolo.getHistory().length);
	await page.clock.fastForward(3000);
	expect(await count()).toBe(0);
	await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Learn', exact: true }).click();
	await page.getByRole('link', { name: 'Playground' }).click();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
	expect(await count()).toBeGreaterThan(0);
	await page.getByRole('link', { name: 'Reference', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible();
	const paused = await count();
	await page.clock.fastForward(3000);
	expect(await count()).toBe(paused);
	await page.getByRole('link', { name: 'Playground' }).click();
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
	await page.clock.fastForward(1000);
	expect(await count()).toBeGreaterThan(paused);
});

test('Reference replays a recorded cycle without starting the Playground', async ({ page }) => {
	await page.goto('/#reference');
	await page.getByRole('button', { name: /BH1750 Lux/ }).click();
	await page.getByRole('button', { name: 'How it works', exact: true }).click();
	await expect(page.getByText(/Recorded replay/)).toBeVisible();
	expect(await page.evaluate(() => window.__ziggolo.getHistory().length)).toBe(0);
});

test('workbench hotspots and trace follow toolbar actions and wiring', async ({ page }) => {
	await page.goto('/#workbench');
	await page.getByRole('button', { name: 'Show Hotspots' }).click();
	const label = page.getByText('RP2350 DOCS', { exact: true });
	await expect(label).toBeVisible();
	await page.getByRole('button', { name: 'Hide Hotspots' }).click();
	await expect(label).toBeHidden();
	await page.getByRole('button', { name: 'Trace last cycle' }).click();
	const trace = page.getByText(/Recorded cycle ·/);
	await expect(trace).toContainText('Weather replied');
	await page.getByRole('button', { name: /^Weather sensor cable/ }).click();
	await expect(trace).toBeHidden();
	await page.getByRole('button', { name: 'Trace last cycle' }).click();
	await expect(trace).toContainText('Weather did not reply');
});

test('a failed environment panel shows a recovery message', async ({ page }) => {
	await page.route('**/assets/EnvironmentControls-*.js', route => route.abort());
	await page.goto('/#environment');
	await expect(page.getByRole('alert')).toContainText('environment controls could not load');
	await page.getByRole('link', { name: 'My Board' }).click();
	await expect(page.getByRole('button', { name: 'Trace last cycle' })).toBeVisible();
});

test('a failed hardware guide can be dismissed from the keyboard', async ({ page }) => {
	await page.route('**/assets/HardwareDocsDialog-*.js', route => route.abort());
	await page.goto('/#reference');
	const trigger = page.getByRole('button', { name: /BH1750 Lux/ });
	await trigger.click();
	await expect(page.getByRole('alert')).toContainText('hardware guide could not load');
	await page.getByRole('button', { name: 'Dismiss', exact: true }).press('Enter');
	await expect(page.getByRole('alert')).toBeHidden();
	await expect(trigger).toBeFocused();
});
