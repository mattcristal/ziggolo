import { expect, test, type Locator } from '@playwright/test';
import { parseFirmwareSource } from '../../src/lib/sim/firmwareParser';
import { FIRMWARE_EXAMPLES } from '../../src/lib/sim/presets';

test('one Playground session survives 20 round trips through Dashboard, Reference and Learn', async ({ page }) => {
	test.setTimeout(90_000);
	const firmware = FIRMWARE_EXAMPLES[0];
	const interval = parseFirmwareSource(firmware.code, firmware.mode).pollIntervalMs;
	await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
	await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'));
	await page.goto('/playground');
	const cable = page.getByRole('button', { name: /^Weather sensor cable/ });
	await cable.click();
	await expect(cable).toHaveAttribute('aria-pressed', 'false');
	const session = await page.evaluateHandle(() => window.__ziggolo);
	const timestamps = () => page.evaluate(() => window.__ziggolo.getHistory().map(sample => sample.timestamp));

	// Inspect the browser's real listener registrations without patching application code.
	const cdp = await page.context().newCDPSession(page);
	const { result } = await cdp.send('Runtime.evaluate', { expression: 'window' });
	async function workbenchListeners() {
		const { listeners } = await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId! });
		return listeners.map(listener => listener.type).filter(type => ['keydown', 'scroll', 'resize'].includes(type)).sort();
	}

	async function follow(link: Locator) {
		await link.click();
		// SvelteKit waits for a repaint before following a link, even with a paused clock.
		await page.clock.runFor(32);
	}

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	const tools = page.getByRole('navigation', { name: 'Playground tools' });
	const baseline = await workbenchListeners();
	expect(baseline).toEqual(expect.arrayContaining(['scroll', 'resize', 'keydown']));
	for (let round = 1; round <= 20; round++) {
		await test.step('Round ' + round, async () => {
			await follow(tools.getByRole('link', { name: 'Dashboard' }));
			await expect(page.getByText('Simulated sensor readings')).toBeVisible();
			const before = await timestamps();
			await page.clock.runFor(2 * interval);
			const active = await timestamps();
			expect(active).toHaveLength(before.length + 2);
			expect(active.at(-1)! - active.at(-2)!).toBe(interval);
			expect(await page.evaluate(() => window.__ziggolo.getLatest()?.bme280_ok)).toBe(false);

			await follow(nav.getByRole('link', { name: 'Reference' }));
			await expect(page.locator('main h1')).toHaveText('Reference');
			await page.clock.runFor(interval);
			expect(await timestamps()).toEqual(active);

			await follow(nav.getByRole('link', { name: 'Learn' }));
			await follow(page.getByRole('link', { name: /Start your first lesson|Continue learning/ }));
			if (round === 1) await page.getByRole('button', { name: 'Continue', exact: true }).click();
			await expect(page.getByRole('heading', { name: 'Predict' })).toBeVisible();
			await page.clock.runFor(interval);
			expect(await timestamps()).toEqual(active);

			await follow(nav.getByRole('link', { name: 'Playground' }));
			await follow(tools.getByRole('link', { name: 'My Board' }));
			await expect(cable).toHaveAttribute('aria-pressed', 'false');
			expect(await session.evaluate(api => api === window.__ziggolo)).toBe(true);
			expect(await timestamps()).toEqual(active);
			expect(await workbenchListeners()).toEqual(baseline);
		});
	}
});
