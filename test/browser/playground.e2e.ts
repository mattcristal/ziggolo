import { chunk } from './chunks';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

for (const width of [390, 768, 1280]) {
	test(`weather sensor wiring matches console status at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/playground');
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
	const dashboard = chunk('SensorDashboard');
	await page.route(dashboard, route => route.abort());
	await page.goto('/playground/dashboard');
	await expect(page.getByRole('alert')).toContainText('Dashboard could not load');
	await page.unroute(dashboard);
	await page.reload();
	await expect(page.getByRole('button', { name: 'Export CSV' })).toBeEnabled();
});

test('Messages explains a failed Serial Console download and recovers after reload', async ({ page }) => {
	const consoleModule = chunk('SerialConsole');
	await page.route(consoleModule, route => route.abort());
	await page.goto('/playground/console');
	await expect(page.getByRole('alert')).toContainText('Serial Console could not load');
	await page.unroute(consoleModule);
	await page.reload();
	await expect(page.getByRole('textbox', { name: 'RP2350 serial console command' })).toBeVisible();
});

test('virtual polling waits for Playground and pauses on Reference', async ({ page }) => {
	await page.clock.install();
	await page.goto('/');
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
	await page.goto('/reference');
	await page.getByRole('button', { name: /BH1750 Lux/ }).click();
	await page.getByRole('button', { name: 'How it works', exact: true }).click();
	await expect(page.getByText(/Recorded replay/)).toBeVisible();
	expect(await page.evaluate(() => window.__ziggolo.getHistory().length)).toBe(0);
});

test('workbench hotspots and trace follow toolbar actions and wiring', async ({ page }) => {
	await page.goto('/playground');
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
	await page.route(chunk('EnvironmentControls'), route => route.abort());
	await page.goto('/playground/environment');
	await expect(page.getByRole('alert')).toContainText('environment controls could not load');
	await page.getByRole('link', { name: 'My Board' }).click();
	await expect(page.getByRole('button', { name: 'Trace last cycle' })).toBeVisible();
});

test('a failed hardware guide can be dismissed from the keyboard', async ({ page }) => {
	await page.route(chunk('HardwareDocsDialog'), route => route.abort());
	await page.goto('/reference');
	const trigger = page.getByRole('button', { name: /BH1750 Lux/ });
	await trigger.click();
	await expect(page.getByRole('alert')).toContainText('hardware guide could not load');
	await page.getByRole('button', { name: 'Dismiss', exact: true }).press('Enter');
	await expect(page.getByRole('alert')).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('Environment presets update Dashboard readings, export CSV and clear history', async ({ page }) => {
	await page.goto('/playground/environment');
	const steam = page.getByRole('button', { name: /Espresso Steam/ });
	await steam.click();
	await expect(steam).toHaveAttribute('aria-pressed', 'true');

	await page.getByRole('navigation', { name: 'Playground tools' }).getByRole('link', { name: 'Dashboard' }).click();
	await expect(page.getByText('Simulated sensor readings')).toBeVisible();
	await expect.poll(() => page.evaluate(() => window.__ziggolo.getLatest()?.temp_c ?? 0)).toBeGreaterThan(30);

	const downloadPromise = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Export CSV' }).click();
	const download = await downloadPromise;
	expect(download.suggestedFilename()).toMatch(/^ziggolo-telemetry-\d+\.csv$/);
	const csv = await readFile(await download.path(), 'utf8');
	const rows = csv.trim().split('\n');
	expect(rows[0]).toBe('timestamp_iso,t_ms,source,temp_c,hum_pct,press_hpa,lux,led,neopixel');
	expect(rows.length).toBeGreaterThan(1);
	expect(rows.at(-1)).toContain(',virtual,');

	await page.getByRole('button', { name: 'Clear readings' }).click();
	await expect(page.getByText('0 samples')).toBeVisible();
});

test('Serial Console supports filters, command history and quick commands', async ({ page }) => {
	await page.goto('/playground/console');
	const input = page.getByRole('textbox', { name: 'RP2350 serial console command' });

	await input.fill('help');
	await input.press('Enter');
	await input.fill('status');
	await input.press('Enter');
	await expect(page.getByText(/RP2350=running/)).toBeVisible();

	await input.press('ArrowUp');
	await expect(input).toHaveValue('status');
	await input.press('ArrowUp');
	await expect(input).toHaveValue('help');
	await input.press('ArrowDown');
	await expect(input).toHaveValue('status');
	await input.press('ArrowDown');
	await expect(input).toHaveValue('');

	await page.getByRole('button', { name: /^Commands\b/ }).click();
	await expect(page.getByText('> status')).toBeVisible();
	await expect(page.getByText(/RP2350=running/)).toBeHidden();

	await page.getByRole('button', { name: /^Events\b/ }).click();
	await expect(page.getByText(/RP2350=running/)).toBeVisible();

	await page.getByRole('button', { name: /^All\b/ }).click();
	const guide = page.getByRole('button', { name: 'Guide' });
	await guide.click();
	await expect(guide).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByText('What is the Serial Console?')).toBeVisible();
});

test('I2C Bus Monitor filters frames, freezes capture and opens the message inspector', async ({ page }) => {
	await page.clock.install();
	await page.goto('/playground');
	await page.getByRole('button', { name: /^Weather sensor cable/ }).click();
	await page.clock.fastForward(900);
	await page.getByRole('navigation', { name: 'Playground tools' }).getByRole('link', { name: /Messages/ }).click();
	await page.getByRole('tab', { name: /I2C1 Bus/ }).click();

	await expect(page.getByRole('button', { name: /^NACK\b/ })).not.toContainText('NACK0');
	await page.getByRole('button', { name: /^NACK\b/ }).click();
	await expect(page.getByRole('cell', { name: 'NACK', exact: true }).first()).toBeVisible();

	const freeze = page.getByRole('button', { name: 'Freeze' });
	await freeze.click();
	await expect(page.getByText('CAPTURE FROZEN')).toBeVisible();
	const frozenBadge = await page.getByRole('button', { name: /^All\b/ }).innerText();
	await page.clock.fastForward(1600);
	await expect(page.getByRole('button', { name: /^All\b/ })).toHaveText(frozenBadge);

	await page.getByRole('button', { name: 'Inspect latest message' }).click();
	const inspector = page.getByRole('dialog', { name: 'Inspect I²C message' });
	await expect(inspector).toBeVisible();
	await inspector.getByRole('button', { name: 'Close' }).click();
	await expect(inspector).toBeHidden();

	await page.getByRole('button', { name: 'Resume' }).click();
	await expect(page.getByText('CAPTURE FROZEN')).toBeHidden();
});

test('Learning tips preference persists across reload in Playground', async ({ page }) => {
	await page.goto('/playground');
	const tips = page.getByRole('combobox', { name: 'Learning tips' });
	await expect(tips).toHaveValue('all');
	await tips.selectOption('off');
	await page.reload();
	await expect(tips).toHaveValue('off');
	await tips.selectOption('problems');
	await page.reload();
	await expect(tips).toHaveValue('problems');
});
