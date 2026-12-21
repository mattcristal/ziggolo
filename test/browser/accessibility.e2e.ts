import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

type Theme = 'light' | 'dark';

async function settleAnimations(page: Page) {
	await page.evaluate(async () => {
		const animations = document.getAnimations().filter((animation) => {
			const timing = animation.effect?.getComputedTiming();
			return timing && timing.iterations !== Infinity && Number(timing.duration ?? 0) <= 1000;
		});
		await Promise.all(animations.map((animation) => animation.finished.catch(() => {})));
	});
}

async function expectNoA11yViolations(page: Page, context: string) {
	await settleAnimations(page);
	const results = await new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
		.analyze();

	const summary = results.violations.map((v) => ({
		id: v.id,
		impact: v.impact,
		help: v.help,
		nodes: v.nodes.map((n) => ({
			target: n.target,
			html: n.html.slice(0, 160),
			failureSummary: n.failureSummary,
		})),
	}));

	expect(summary, `Accessibility violations on ${context}`).toEqual([]);
}

async function applyTheme(page: Page, theme: Theme) {
	await page.emulateMedia({ colorScheme: theme });
}

const ROUTES: { path: string; ready: (page: Page) => Promise<void> }[] = [
	{
		path: '/',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: /room monitor/ })).toBeVisible();
		},
	},
	{
		path: '/learn',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
		},
	},
	{
		path: '/learn/board',
		ready: async (page) => {
			await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible();
		},
	},
	{
		path: '/playground',
		ready: async (page) => {
			await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();
		},
	},
	{
		path: '/playground/dashboard',
		ready: async (page) => {
			await expect(page.getByText('Simulated sensor readings')).toBeVisible();
			await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
		},
	},
	{
		path: '/playground/code',
		ready: async (page) => {
			await expect(page.getByRole('button', { name: 'Blink LED' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Try a sensor template' })).toBeVisible();
		},
	},
	{
		path: '/playground/console',
		ready: async (page) => {
			await expect(page.getByRole('textbox', { name: 'RP2350 serial console command' })).toBeVisible();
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

for (const theme of ['light', 'dark'] as const) {
	test.describe(`automated accessibility (${theme} theme)`, () => {
		for (const route of ROUTES) {
			test(`${route.path} has no WCAG A/AA violations`, async ({ page }) => {
				await applyTheme(page, theme);
				await page.goto(`${route.path}`);
				await route.ready(page);
				await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
				await expectNoA11yViolations(page, `${route.path} (${theme})`);
			});
		}

		test('/playground/code guided and full editor modes have no WCAG A/AA violations', async ({ page }) => {
			await applyTheme(page, theme);
			await page.goto('/playground/code');
			await expect(page.getByRole('button', { name: 'Guided coding' })).toBeVisible();

			await page.getByRole('button', { name: 'Guided coding' }).click();
			await expect(page.getByRole('heading', { name: 'Change the darkness limit' })).toBeVisible();
			await expectNoA11yViolations(page, `/playground/code guided (${theme})`);

			await page.getByRole('button', { name: 'Full editor' }).click();
			await expect(page.getByRole('textbox', { name: 'MicroZig source code' })).toBeVisible();
			await expectNoA11yViolations(page, `/playground/code full (${theme})`);
		});

		test('open dialogs have no WCAG A/AA violations', async ({ page }) => {
			await applyTheme(page, theme);

			// Board Setup dialog
			await page.goto('/');
			await page.getByRole('button', { name: 'Connect a real board' }).click();
			const setupDialog = page.getByRole('dialog');
			await expect(setupDialog.getByRole('heading', { name: /Gather your parts/ })).toBeVisible();
			await expectNoA11yViolations(page, `BoardSetup dialog (${theme})`);
			await page.keyboard.press('Escape');
			await expect(setupDialog).toBeHidden();

			// Hardware Docs dialog
			await page.goto('/reference');
			await page.getByRole('button', { name: /BH1750 Lux/ }).click();
			const docsDialog = page.getByRole('dialog');
			await expect(docsDialog.getByRole('tab', { name: 'Discover' })).toBeVisible();
			await expectNoA11yViolations(page, `HardwareDocs dialog (${theme})`);
			await page.keyboard.press('Escape');
			await expect(docsDialog).toBeHidden();

			// I2C Message Inspector dialog
			await page.goto('/playground/console/i2c');
			const inspect = page.getByRole('button', { name: 'Inspect latest message' });
			await expect(inspect).toBeEnabled();
			await inspect.click();
			const inspector = page.getByRole('dialog', { name: 'Inspect I²C message' });
			await expect(inspector).toBeVisible();
			await expectNoA11yViolations(page, `I2C MessageDialog (${theme})`);
			await inspector.getByRole('button', { name: 'Close' }).click();
			await expect(inspector).toBeHidden();

			// Follow Your Code dialog
			await page.goto('/playground/code');
			await page.getByRole('button', { name: 'Full editor' }).click();
			await page.getByRole('button', { name: 'Follow your code' }).click();
			const followDialog = page.getByRole('dialog', { name: 'Follow your code' });
			await expect(followDialog).toBeVisible();
			await expectNoA11yViolations(page, `FollowCode dialog (${theme})`);
			await followDialog.getByRole('button', { name: 'Exit' }).click();
			await expect(followDialog).toBeHidden();
		});
	});
}

test('Skip to content link becomes visible on focus and moves focus to main without changing the path', async ({ page }) => {
	await page.goto('/playground');
	await expect(page.getByRole('heading', { name: 'My Board' })).toBeVisible();

	const skip = page.getByRole('link', { name: 'Skip to content' });
	await page.keyboard.press('Tab');
	await expect(skip).toBeFocused();

	const box = await skip.boundingBox();
	expect(box).not.toBeNull();
	expect(box!.width).toBeGreaterThan(40);
	expect(box!.height).toBeGreaterThan(20);

	await page.keyboard.press('Enter');
	await expect(page.locator('#main-content')).toBeFocused();
	await expect(page).toHaveURL(/\/playground$/);

	// Next Tab lands inside <main>, skipping the header navigation links.
	await page.keyboard.press('Tab');
	const focusedInMain = await page.evaluate(() => {
		const main = document.getElementById('main-content');
		return !!main && !!document.activeElement && main.contains(document.activeElement);
	});
	expect(focusedInMain).toBe(true);
});

test('SparklineChart supports keyboard scrubbing with arrow, Home, and End keys', async ({ page }) => {
	await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
	await page.goto('/playground/dashboard');
	await expect(page.getByText('Simulated sensor readings')).toBeVisible();
	await page.clock.pauseAt(new Date('2026-01-01T12:00:01Z'));

	// Record distinct, noise-free temperature readings at one poll tick each.
	await page.getByRole('button', { name: 'Clear readings' }).click();
	for (const tempC of [20.0, 25.0, 30.0]) {
		await page.evaluate((value) => {
			window.__ziggolo.setEnvironment({ noiseEnabled: false, tempC: value });
		}, tempC);
		await page.clock.fastForward(800);
	}

	const slider = page.getByRole('slider', { name: 'Explore readings in °C with the arrow keys' });
	await expect(slider).toBeAttached();
	await expect(slider).toHaveAttribute('max', '2');

	const card = slider.locator('xpath=ancestor::*[@data-slot="card"][1]');
	await expect(card).toContainText('Min 20.0 °C');
	await expect(card).toContainText('Max 30.0 °C');

	await slider.focus();
	await expect(slider).toBeFocused();
	await expect(slider).toHaveValue('2');

	const latestText = await slider.getAttribute('aria-valuetext');
	expect(latestText).toMatch(/^30\.0 °C \d{2}:\d{2}:\d{2}$/);
	await expect(card).not.toContainText('Min ');

	await slider.press('ArrowLeft');
	await expect(slider).toHaveValue('1');
	await expect(slider).toHaveAttribute('aria-valuetext', /^25\.0 °C \d{2}:\d{2}:\d{2}$/);

	await slider.press('Home');
	await expect(slider).toHaveValue('0');
	await expect(slider).toHaveAttribute('aria-valuetext', /^20\.0 °C \d{2}:\d{2}:\d{2}$/);

	await slider.press('ArrowRight');
	await expect(slider).toHaveValue('1');
	await expect(slider).toHaveAttribute('aria-valuetext', /^25\.0 °C \d{2}:\d{2}:\d{2}$/);

	await slider.press('End');
	await expect(slider).toHaveValue('2');
	await expect(slider).toHaveAttribute('aria-valuetext', latestText!);

	await slider.blur();
	await expect(card).toContainText('Min 20.0 °C');
	await expect(card).toContainText('Max 30.0 °C');
});

test('reduced motion disables navigation underline and view-enter animations while preserving focus management', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.addInitScript(() => {
		const calls: string[] = [];
		(window as unknown as { __animateCalls: string[] }).__animateCalls = calls;
		const original = Element.prototype.animate;
		Element.prototype.animate = function (...args) {
			calls.push(this.tagName.toLowerCase());
			return original.apply(this, args);
		};
	});

	await page.goto('/learn');
	await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
	expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);

	const nav = page.getByRole('navigation', { name: 'Main navigation' });
	const destinations: [string, string][] = [
		['Playground', 'My Board'],
		['Reference', 'Reference'],
		['Learn', 'Learn electronics by doing'],
	];

	for (const [linkName, headingName] of destinations) {
		await nav.getByRole('link', { name: linkName, exact: true }).click();
		await expect(page.getByRole('heading', { name: headingName, exact: true })).toBeFocused();

		const motionState = await page.evaluate(() => {
			const section = document.querySelector('main > section');
			const style = section ? getComputedStyle(section) : null;
			return {
				animationName: style?.animationName ?? 'none',
				animateCalls: (window as unknown as { __animateCalls: string[] }).__animateCalls.slice(),
			};
		});
		expect(motionState.animationName).toBe('none');
		expect(motionState.animateCalls).toEqual([]);
	}
});
