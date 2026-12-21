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
	await page.goto('/');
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
		await page.goto('/');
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

test('Board setup wizard updates UF2 download links for Blink and sensor address combinations', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	const setup = page.getByRole('dialog');

	await setup.getByRole('checkbox', { name: /Board only/ }).check();
	await setup.getByRole('button', { name: 'Get Blink' }).click();
	const blinkDownload = setup.getByRole('link', { name: /Download ziggolo-blink\.uf2/ });
	await expect(blinkDownload).toHaveAttribute('href', '/firmware/ziggolo-blink.uf2');
	await expect(blinkDownload).toHaveAttribute('download', 'ziggolo-blink.uf2');

	await setup.getByRole('button', { name: 'Back' }).click();
	await setup.getByRole('checkbox', { name: /Board only/ }).uncheck();
	await setup.getByRole('button', { name: 'Start wiring' }).click();
	await setup.getByRole('button', { name: 'Next cable' }).click();
	await setup.getByRole('button', { name: 'Get firmware' }).click();
	await expect(setup.getByRole('link', { name: /Download ziggolo-23-77\.uf2/ })).toHaveAttribute(
		'href',
		'/firmware/ziggolo-23-77.uf2'
	);

	await setup.getByText('Check or change sensor addresses').click();
	await setup.getByLabel('BME280 address').selectOption('76');
	await setup.getByLabel('BH1750 address').selectOption('5c');
	const customDownload = setup.getByRole('link', { name: /Download ziggolo-5c-76\.uf2/ });
	await expect(customDownload).toHaveAttribute('href', '/firmware/ziggolo-5c-76.uf2');
	await expect(customDownload).toHaveAttribute('download', 'ziggolo-5c-76.uf2');
});

test('Board setup explains unavailable Web Serial and disables device selection', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'serial', { value: undefined, configurable: true });
	});
	await page.goto('/');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	const setup = page.getByRole('dialog');
	await expect(setup.getByText(/Web Serial is unavailable here/)).toBeVisible();
	await setup.getByRole('button', { name: /Skip to USB/ }).click();
	await expect(setup.getByRole('button', { name: 'Choose a USB device' })).toBeDisabled();
});

test('cancelling the USB port picker leaves the learner in simulation with retry feedback', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'serial', {
			value: { requestPort: async () => { throw new DOMException('Cancelled', 'NotFoundError'); } },
			configurable: true,
		});
	});
	await page.goto('/');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	const setup = page.getByRole('dialog');
	await setup.getByRole('button', { name: /Skip to USB/ }).click();
	const choose = setup.getByRole('button', { name: 'Choose a USB device' });
	await choose.click();
	await expect(setup.getByText('No board selected. You can try again.')).toBeVisible();
	await expect(choose).toBeEnabled();
});

test('Messages hides virtual I2C frames while a real board is connected', async ({ page }) => {
	await mockSerial(page, { t_ms: 800, lux: 42, temp_c: 19.5, hum_pct: 61, press_hpa: 1013 });
	await page.goto('/');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	const setup = page.getByRole('dialog');
	await setup.getByRole('button', { name: /Skip to USB/ }).click();
	await setup.getByRole('button', { name: 'Choose a USB device' }).click();
	await expect(setup.getByText('42.0 lux')).toBeVisible();
	await setup.getByRole('button', { name: 'Open Dashboard' }).click();
	await expect(page.getByText('19.5 °C', { exact: true })).toBeVisible();

	await page.getByRole('link', { name: 'Reference', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible();
	await page.getByRole('link', { name: 'Playground', exact: true }).click();
	await expect(page.getByText('19.5 °C', { exact: true })).toBeVisible();
	await page.getByRole('link', { name: 'Messages' }).click();
	await page.getByRole('tab', { name: /I2C1 Bus/ }).click();
	await expect(page).toHaveURL('/playground/console/i2c');
	expect(await page.evaluate(() => window.testPort.closed)).toBe(false);
	await expect(page.getByText(/The I2C monitor shows messages between the virtual board and its sensors/)).toBeVisible();
	await page.getByRole('button', { name: 'Open Serial Console' }).click();
	await expect(page.getByRole('tab', { name: /Serial Console/ })).toHaveAttribute('aria-selected', 'true');
});
