import { expect, test, type Page } from '@playwright/test';
import { journey } from '../../src/lib/learning/journey';

function watchHydration(page: Page) {
	const issues: string[] = [];
	page.on('pageerror', error => issues.push(error.message));
	page.on('console', message => {
		if (message.type() === 'error' || (message.type() === 'warning' && /hydrat/i.test(message.text()))) {
			issues.push(message.text());
		}
	});
	return issues;
}

test('hydration keeps the prerendered page, saved dark theme and completed activities', async ({ page }) => {
	const issues = watchHydration(page);
	const completed = journey.slice(0, 10);
	const next = journey[completed.length];
	const saved = {
		version: 2, active: next.id, coding: [0],
		entries: Object.fromEntries(completed.map(item => [item.id, { index: item.steps.length }])),
	};
	await page.emulateMedia({ colorScheme: 'light' });
	await page.addInitScript(progress => {
		localStorage.setItem('mode-watcher-mode', 'dark');
		localStorage.setItem('ziggolo:learning', JSON.stringify(progress));
	}, saved);

	// Hold the client entry until we have observed the actual server-rendered DOM.
	const gate = Promise.withResolvers<void>();
	await page.route('**/_app/immutable/entry/start.*.js', async route => {
		await gate.promise;
		await route.continue();
	});
	await page.goto('/learn', { waitUntil: 'commit' });
	const heading = page.locator('main h1');
	await expect(heading).toHaveText('Learn electronics by doing');
	const original = await heading.elementHandle();
	await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
	gate.resolve();

	await expect(heading).toHaveText('Welcome back!');
	expect(await original.evaluate(node => node === document.querySelector('main h1'))).toBe(true);
	await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
	const resume = page.getByRole('link', { name: 'Continue learning' });
	await expect(resume).toHaveAttribute('href', '/learn/' + next.id);
	const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ziggolo:learning')!));
	expect(stored).toMatchObject(saved);
	await resume.click();
	await expect(page.locator('main h1')).toHaveText(next.title);
	expect(issues).toEqual([]);
});

test('hydrated Welcome, lesson and glossary controls respond once per interaction', async ({ page }) => {
	const issues = watchHydration(page);
	await page.goto('/');
	await page.getByRole('button', { name: 'Connect a real board' }).click();
	await expect(page.getByRole('dialog')).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(page.getByRole('dialog')).toHaveCount(0);

	await page.goto('/learn/board');
	await page.getByRole('button', { name: 'Continue', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Predict' })).toBeVisible();

	await page.goto('/reference/cpu');
	const term = page.locator('#term-cpu');
	await expect(term).toBeFocused();
	await term.click();
	await expect(term).toHaveAttribute('aria-expanded', 'false');
	await term.click();
	await expect(page.locator('#meaning-cpu')).toBeVisible();
	expect(issues).toEqual([]);
});
