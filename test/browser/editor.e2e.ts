import { expect, test } from '@playwright/test';

test('Continue advances through multiple operations and Pause stops playback', async ({ page }) => {
	await page.clock.install();
	await page.goto('/#code');
	await page.getByRole('button', { name: 'Full editor' }).click();
	await page.getByRole('button', { name: 'Follow your code' }).click();
	const replay = page.getByRole('dialog', { name: 'Follow your code' });
	const position = replay.getByText(/^Operation \d+ of/);
	await expect(position).toContainText('Operation 1 of');
	await replay.getByRole('button', { name: 'Continue' }).click();
	for (const operation of [2, 3]) {
		await page.clock.fastForward(5500);
		await expect(position).toContainText(`Operation ${operation} of`);
	}
	await replay.getByRole('button', { name: 'Pause' }).click();
	await page.clock.fastForward(11000);
	await expect(position).toContainText('Operation 3 of');
});

test('flashing an edited darkness limit changes the virtual LED and preserves the draft', async ({ page }) => {
	await page.goto('/#code');
	await page.getByRole('button', { name: 'Full editor' }).click();
	const limit = page.getByRole('slider', { name: 'Darkness limit' });
	await limit.press('End');
	await expect(page.getByText('Board uses 80 lux')).toBeVisible();
	await page.getByRole('button', { name: 'Flash & Run' }).click();
	await expect(page.getByRole('region', { name: 'Live board preview' })).toContainText('LED turns purple');
	await page.reload();
	await expect(limit).toHaveAttribute('aria-valuetext', '65535 lux');
	await expect(page.getByText('Board uses 80 lux')).toBeVisible();
});
