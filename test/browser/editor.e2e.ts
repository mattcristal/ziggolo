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

test.describe('mobile editor', () => {
	test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

	test('edit MicroZig, run it and switch between Board, Output and Code by touch', async ({ page }) => {
		await page.goto('/#code');
		await page.getByRole('button', { name: 'Full editor' }).tap();
		const views = page.getByRole('group', { name: 'Editor views' });
		const source = page.getByRole('textbox', { name: 'MicroZig source code' });
		// The setting's line button selects just the literal in CodeMirror.
		await page.getByTitle('Select LUX_DARK_THRESHOLD').tap();
		await expect(source).toBeFocused();
		await page.keyboard.insertText('700.0');
		await expect(source).toContainText('LUX_DARK_THRESHOLD: f32 = 700.0;');
		await page.getByRole('button', { name: 'Flash & Run' }).tap();
		await expect(views.getByRole('button', { name: 'Board' })).toHaveAttribute('aria-pressed', 'true');
		await expect(page.getByRole('region', { name: 'Live board preview' })).toContainText('below 700 lux');
		await views.getByRole('button', { name: 'Output' }).tap();
		await expect(page.getByRole('region', { name: 'Latest serial messages' })).toContainText('"lux"');
		await views.getByRole('button', { name: 'Code' }).tap();
		await expect(source).toBeVisible();
		await expect(page.getByRole('slider', { name: 'Darkness limit' })).toHaveAttribute('aria-valuetext', '700 lux');
	});
});
