import { expect, test } from '@playwright/test';

test('Glossary filters by search, category and letter, resets filters and follows related terms', async ({ page }) => {
	await page.goto('/reference');
	const search = page.getByRole('searchbox', { name: 'Search glossary' });
	await page.getByRole('button', { name: 'Search the glossary' }).click();
	await expect(search).toBeFocused();

	await search.fill('central processing unit');
	const cpu = page.locator('#term-cpu');
	await expect(cpu).toBeVisible();
	await expect(page.getByText('1 term', { exact: true })).toBeVisible();

	await page.getByRole('button', { name: 'Clear filters' }).click();
	await expect(search).toHaveValue('');

	await page.getByRole('combobox', { name: 'Glossary category' }).selectOption('Communication');
	await page.getByRole('group', { name: 'First letter' }).getByRole('button', { name: 'I', exact: true }).click();
	const i2c = page.locator('#term-i2c');
	await expect(i2c).toBeVisible();
	await expect(cpu).toBeHidden();

	await page.getByRole('button', { name: 'Clear filters' }).click();
	await cpu.click();
	await expect(cpu).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('#meaning-cpu')).toContainText('follows instructions');

	await page.locator('#meaning-cpu').getByRole('link', { name: 'Processor core' }).click();
	await expect(page).toHaveURL('/reference/core');
	const core = page.locator('#term-core');
	await expect(core).toBeFocused();
	await expect(core).toHaveAttribute('aria-expanded', 'true');
	await expect(page.locator('#meaning-core')).toContainText('Core 0');
});

test('Hardware Docs dialog switches across all tabs and Escape restores trigger focus', async ({ page }) => {
	await page.goto('/reference');
	const trigger = page.getByRole('button', { name: /BH1750 Lux/ });
	await trigger.click();

	const dialog = page.getByRole('dialog');
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('tab', { name: 'Discover' })).toHaveAttribute('aria-selected', 'true');

	await dialog.getByRole('button', { name: 'Try the experiment' }).click();
	await expect(dialog.getByRole('tab', { name: 'Explore' })).toHaveAttribute('aria-selected', 'true');

	await dialog.getByRole('tab', { name: 'Specs & Registers' }).click();
	await expect(dialog.getByRole('table')).toBeVisible();

	await dialog.getByRole('tab', { name: 'Wiring & Code' }).click();
	await expect(dialog.getByRole('button', { name: 'Copy snippet' })).toBeVisible();

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(trigger).toBeFocused();
});
