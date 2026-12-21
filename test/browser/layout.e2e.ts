import { expect, test, type Page } from '@playwright/test';

const VIEWPORTS = [320, 390, 768, 1280] as const;

async function expectNoHorizontalOverflow(page: Page, width: number, label: string) {
	await expect
		.poll(() => page.evaluate(() => document.documentElement.scrollWidth), {
			message: `Expected no horizontal overflow on ${label} at ${width}px`,
		})
		.toBeLessThanOrEqual(width);
}

const VIEWS: { path: string; ready: (page: Page) => Promise<void> }[] = [
	{
		path: '/learn',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
		},
	},
	{
		path: '/playground/dashboard',
		ready: async (page) => {
			await expect(page.getByText('Simulated sensor readings')).toBeVisible();
		},
	},
	{
		path: '/playground/environment',
		ready: async (page) => {
			await expect(page.getByRole('button', { name: /Espresso Steam/ })).toBeVisible();
		},
	},
	{
		path: '/reference',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'Reference' })).toBeVisible();
			await expect(page.getByRole('searchbox', { name: 'Search glossary' })).toBeVisible();
		},
	},
];

for (const width of VIEWPORTS) {
	test.describe(`no horizontal overflow at ${width}px`, () => {
		test.use({ viewport: { width, height: 900 } });

		for (const view of VIEWS) {
			test(`${view.path} fits within ${width}px`, async ({ page }) => {
				await page.goto(`${view.path}`);
				await view.ready(page);
				await expectNoHorizontalOverflow(page, width, view.path);
			});
		}

		test(`/playground/code fits within ${width}px across all 3 modes`, async ({ page }) => {
			await page.goto('/playground/code');
			await expect(page.getByRole('button', { name: 'Blink LED' })).toHaveAttribute('aria-pressed', 'true');
			await expect(page.getByRole('heading', { name: 'Try a sensor template' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '/playground/code (Blink LED)');

			await page.getByRole('button', { name: 'Guided coding' }).click();
			await expect(page.getByRole('heading', { name: 'Change the darkness limit' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '/playground/code (Guided coding)');

			await page.getByRole('button', { name: 'Full editor' }).click();
			await expect(page.getByRole('textbox', { name: 'MicroZig source code' })).toBeVisible();
			await expectNoHorizontalOverflow(page, width, '/playground/code (Full editor)');
		});
	});
}
