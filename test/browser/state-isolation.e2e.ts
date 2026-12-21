import { expect, test } from '@playwright/test';

test('adjacent lessons restore separate experiments and discard unsubmitted answers on history navigation', async ({ page }) => {
	await page.goto('/learn/light');
	const next = page.getByRole('button', { name: 'Continue', exact: true });
	const step = page.locator('#guided-setup-title');
	const connectLight = page.getByRole('button', { name: 'Connect the light sensor', exact: true });
	await next.click();
	await page.getByRole('button', { name: 'It will fall' }).click();
	await next.click();
	await expect(connectLight).toBeVisible();

	await page.locator('main summary').first().click();
	await page.getByRole('link', { name: /Measure the weather/ }).click();
	const heading = page.locator('main h1');
	await expect(heading).toHaveText('Measure the weather');
	await expect(heading).toBeFocused();
	await expect(step).toHaveText('Learn');
	await next.click();
	const temperature = page.getByRole('button', { name: 'Temperature', exact: true });
	await temperature.click();
	await expect(next).toBeEnabled();

	await page.goBack();
	await expect(page).toHaveURL('/learn/light');
	await expect(page).toHaveTitle('Discover light — Ziggolo');
	await expect(heading).toBeFocused();
	await expect(step).toHaveText('Experiment');
	await expect(connectLight).toBeVisible();
	await expect(temperature).toHaveCount(0);

	await page.goForward();
	await expect(page).toHaveURL('/learn/weather');
	await expect(page).toHaveTitle('Measure the weather — Ziggolo');
	await expect(heading).toBeFocused();
	await expect(step).toHaveText('Predict');
	await expect(next).toBeDisabled();
	await expect(temperature).toHaveAttribute('aria-pressed', 'false');
	await temperature.click();
	await next.click();
	await expect(page.getByRole('button', { name: 'Connect the weather sensor', exact: true })).toBeVisible();
	await expect(connectLight).toHaveCount(0);
});

test('glossary history restores the selected definition, focus and metadata without stale filters', async ({ page }) => {
	await page.goto('/reference/cpu');
	const search = page.getByRole('searchbox');
	const cpu = page.locator('#term-cpu');
	const core = page.locator('#term-core');
	await expect(cpu).toBeFocused();
	await search.fill('central processing unit');
	await page.locator('#meaning-cpu').getByRole('link', { name: 'Processor core' }).click();
	await expect(core).toBeFocused();
	await expect(page).toHaveTitle('Processor core — Ziggolo');
	await expect(search).toHaveValue('');
	await expect(page.locator('#meaning-cpu')).toBeHidden();
	await expect(page.locator('#meaning-core')).toBeVisible();

	await page.goBack();
	await expect(page).toHaveURL('/reference/cpu');
	await expect(page).toHaveTitle('CPU — Ziggolo');
	await expect(cpu).toBeFocused();
	await expect(page.locator('#meaning-cpu')).toBeVisible();
	await expect(page.locator('#meaning-core')).toBeHidden();

	await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: 'Reference' }).click();
	await expect(page).toHaveURL('/reference');
	await expect(page.locator('main h1')).toBeFocused();
	await expect(page.locator('#meaning-cpu')).toBeHidden();
});
