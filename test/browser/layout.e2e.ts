import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [320, 390, 768, 1280] as const;

async function expectNoHorizontalOverflow(page: Page, width: number, label: string) {
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
			message: `Expected no horizontal overflow on ${label} at ${width}px`,
		})
		.toBeLessThanOrEqual(width);
}

const VIEWS: { hash: string; ready: (page: Page) => Promise<void> }[] = [
	{
		hash: '#learn',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
		},
	},
	{
		hash: '#dashboard',
		ready: async (page) => {
			await expect(page.getByText('Simulated sensor readings')).toBeVisible();
		},
	},
	{
		hash: '#environment',
		ready: async (page) => {
			await expect(page.getByRole('button', { name: /Espresso Steam/ })).toBeVisible();
		},
	},
	{
		hash: '#reference',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible();
			await expect(page.getByRole('searchbox', { name: 'Search glossary' })).toBeVisible();
		},
	},
	{
		hash: '#workshop',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'From a blinking light to live data' })).toBeVisible();
		},
	},
];

for (const width of VIEWPORTS) {
	test.describe(`no horizontal overflow at ${width}px`, () => {
		test.use({ viewport: { width, height: 900 } });

		for (const view of VIEWS) {
			test(`${view.hash} fits within ${width}px`, async ({ page }) => {
				await page.goto(`/${view.hash}`);
				await view.ready(page);
				await expectNoHorizontalOverflow(page, width, view.hash);
			});
		}

		test(`#code fits within ${width}px across all 3 modes`, async ({ page }) => {
			await page.goto('/#code');
			await expect(page.getByRole('button', { name: 'Blink LED' })).toHaveAttribute('aria-pressed', 'true');
			await expect(page.getByRole('heading', { name: 'Try a sensor template' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '#code (Blink LED)');

			await page.getByRole('button', { name: 'Guided coding' }).click();
			await expect(page.getByRole('heading', { name: 'Change the darkness limit' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '#code (Guided coding)');

			await page.getByRole('button', { name: 'Full editor' }).click();
			await expect(page.getByRole('textbox', { name: 'MicroZig source code' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '#code (Full editor)');
		});
	});
}
