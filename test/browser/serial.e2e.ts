import { expect, test, type Page } from '@playwright/test';

declare global {
	interface Window {
		testPort: EventTarget & { closed: boolean };
	}
}

// Replace only the browser's port picker and device. The application still opens
// the port, decodes bytes, parses telemetry and releases both stream locks.
async function mockSerial(page: Page, sample: Record<string, unknown>) {
	await page.addInitScript(sample => {
		class TestPort extends EventTarget {
			closed = false;
			readable = new ReadableStream<Uint8Array>({
				start(controller) {
					controller.enqueue(new TextEncoder().encode(JSON.stringify(sample) + '\r\n'));
				},
			});
			writable = new WritableStream<Uint8Array>();

			async open({ baudRate }: { baudRate: number }) {
				if (baudRate !== 115200) throw new Error('Unexpected baud rate');
			}

			async close() {
				this.closed = !this.readable.locked && !this.writable.locked;
			}
		}

		window.testPort = new TestPort();
		Object.defineProperty(navigator, 'serial', { value: { requestPort: async () => window.testPort } });
	}, sample);
}

test('a board running Blink opens its workspace and disconnecting restores the editor', async ({ page }) => {
	await mockSerial(page, { program: 'blink', t_ms: 1000, led: true });
	await page.goto('/#welcome');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	const setup = page.getByRole('dialog');
	await setup.getByRole('checkbox', { name: /Board only/ }).check();
	await setup.getByRole('button', { name: /Skip to USB/ }).click();
	await setup.getByRole('button', { name: 'Choose a USB device' }).click();
	await setup.getByRole('button', { name: 'Open Blink LED' }).click();
	await expect(page.getByRole('heading', { name: 'Blink LED', exact: true })).toBeFocused();
	await expect(page.getByText('Red LED on', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'Disconnect real board' }).click();
	await expect(page.getByRole('heading', { name: 'Code Editor' })).toBeVisible();
});

for (const action of ['disconnect', 'unplug']) {
	test(`USB telemetry returns to simulation after ${action}`, async ({ page }) => {
		await mockSerial(page, { t_ms: 800, lux: 42, temp_c: 19.5, hum_pct: 61, press_hpa: 1013 });
		await page.goto('/#welcome');
		await page.getByRole('button', { name: 'Connect a real board' }).click();
		const setup = page.getByRole('dialog');
		await setup.getByRole('button', { name: /Skip to USB/ }).click();
		await setup.getByRole('button', { name: 'Choose a USB device' }).click();
		await expect(setup.getByText('42.0 lux')).toBeVisible();
		await setup.getByRole('button', { name: 'Open Dashboard' }).click();
		await expect(page.getByText('Physical sensor readings')).toBeVisible();
		await expect(page.getByText('19.5 °C', { exact: true })).toBeVisible();

		if (action === 'disconnect') {
			await page.getByRole('button', { name: /Connection mode: Real hardware/ }).click();
			await page.getByRole('button', { name: 'Disconnect real board' }).click();
		} else {
			await page.evaluate(() => window.testPort.dispatchEvent(new Event('disconnect')));
			await expect(page.getByText(/Your real board disconnected/)).toBeVisible();
			await page.getByRole('button', { name: 'Dismiss disconnection notice' }).click();
		}
		await expect.poll(() => page.evaluate(() => window.testPort.closed)).toBe(true);
		await expect(page.getByText(/Your real board disconnected/)).toBeHidden();
		await expect(page.getByText('Simulated sensor readings')).toBeVisible();
		await expect(page.getByRole('button', { name: /Connection mode: Simulation/ })).toBeVisible();
		const samples = page.getByText(/^\d+ samples$/);
		const before = await samples.innerText();
		await expect(samples).not.toHaveText(before);
	});
}
