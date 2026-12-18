import { CDPServer } from '@lightpanda/browser';
import { chromium, expect, test as base } from '@playwright/test';

const test = base.extend({
	browser: async ({}, use) => {
		const server = await CDPServer.launch({ env: { LIGHTPANDA_DISABLE_TELEMETRY: 'true' } });
		try {
			const browser = await chromium.connectOverCDP(server.wsEndpoint);
			try {
				await use(browser);
			} finally {
				await browser.close();
			}
		} finally {
			await server.close();
		}
	},
});

test('the welcome link opens the learning path', async ({ page }) => {
	await page.goto('/#welcome');
	await expect(page.locator('h1')).toContainText('room monitor');
	await page.locator('main a[href="#learn"]').evaluate(link => (link as HTMLAnchorElement).click());
	await expect(page.locator('h1')).toHaveText('Learn electronics by doing');
	await expect(page.locator('main a[href="#learn/board"]').first()).toHaveText('Start your first lesson');
});

test('the workbench responds to changes in wiring', async ({ page }) => {
	await page.goto('/#workbench');
	const cable = page.locator('button').filter({ hasText: 'Weather sensor cable' });
	await expect(cable).toHaveAttribute('aria-pressed', 'true');
	await cable.dispatchEvent('click');
	await expect(cable).toHaveAttribute('aria-pressed', 'false');
	await expect(cable).toContainText('Disconnected');
});

test('a glossary deep link reveals the requested definition', async ({ page }) => {
	await page.goto('/#reference/cpu');
	await expect(page.locator('#term-cpu')).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('#meaning-cpu')).toContainText('follows instructions');
	await page.locator('#term-cpu').dispatchEvent('click');
	await expect(page.locator('#term-cpu')).toHaveAttribute('aria-expanded', 'false');
});
