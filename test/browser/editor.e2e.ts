import { expect, test } from '@playwright/test';

test('Continue advances through multiple operations and Pause stops playback', async ({ page }) => {
	await page.clock.install();
	await page.goto('/playground/code');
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
	await page.goto('/playground/code');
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

test('Blink LED template cards open the chosen template in Full editor', async ({ page }) => {
	await page.goto('/playground/code');
	await expect(page.getByRole('button', { name: 'Blink LED' })).toHaveAttribute('aria-pressed', 'true');
	await page.getByRole('button', { name: /Find connected sensors/ }).click();
	await expect(page.getByRole('button', { name: 'Full editor' })).toHaveAttribute('aria-pressed', 'true');
	const source = page.getByRole('textbox', { name: 'MicroZig source code' });
	await expect(source).toContainText('STEMMA QT I2C1 Bus Scanner');
	await expect(source).toContainText('POLL_INTERVAL_MS: u32 = 1600');
});

test('Guided coding validates edits, completes challenge 1 and persists progress', async ({ page }) => {
	await page.goto('/playground/code');
	await page.getByRole('button', { name: 'Guided coding' }).click();
	await expect(page.getByRole('heading', { name: 'Change the darkness limit' })).toBeVisible();

	const input = page.getByRole('textbox', { name: 'LUX_DARK_THRESHOLD' });
	const run = page.getByRole('button', { name: 'Run program' });
	const next = page.getByRole('button', { name: 'Continue' });
	await expect(run).toBeDisabled();

	await input.fill('abc');
	await expect(page.getByRole('alert')).toBeVisible();
	await page.getByRole('button', { name: 'Purple', exact: true }).click();
	await expect(run).toBeDisabled();

	const hint = page.getByRole('button', { name: 'Hint' });
	await hint.click();
	await expect(hint).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByText(/Compare 640 with 700/)).toBeVisible();

	await page.getByRole('button', { name: 'Reset code' }).click();
	await expect(input).toHaveValue('80.0');
	await expect(page.getByRole('alert')).toBeHidden();

	await input.fill('700');
	await page.getByRole('button', { name: 'Purple', exact: true }).click();
	await run.click();
	await expect(page.getByText('Challenge complete')).toBeVisible();
	await expect(next).toBeEnabled();

	await next.click();
	await expect(page.getByRole('heading', { name: 'Change how often the board checks the sensors' })).toBeFocused();

	await page.reload();
	await expect(page.getByRole('button', { name: 'Guided coding' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.getByRole('heading', { name: 'Change how often the board checks the sensors' })).toBeVisible();

	await page.goto('/learn');
	await expect(page.getByRole('link', { name: 'Guided coding · 1/5 challenges completed' })).toBeVisible();
});

test('completing the final guided challenge transfers code to Full editor and guards overwrites', async ({ page }) => {
	await page.goto('/');
	await page.evaluate(() => {
		localStorage.setItem('ziggolo:guided-editor:v1', JSON.stringify({ mode: 'guided', index: 4, drafts: [] }));
	});
	await page.goto('/playground/code');
	await page.reload();
	await expect(page.getByRole('heading', { name: 'Build a smart room indicator' })).toBeVisible();

	await page.getByRole('textbox', { name: 'LUX_DARK_THRESHOLD' }).fill('400');
	await page.getByRole('textbox', { name: 'TEMP_WARN_C' }).fill('30');
	await page.getByRole('button', { name: 'Red', exact: true }).click();
	await page.getByRole('button', { name: 'Run program' }).click();
	await page.getByRole('button', { name: /^Night/ }).click();
	await page.getByRole('button', { name: /^Warm room/ }).click();
	await expect(page.getByText('Challenge complete')).toBeVisible();

	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByText(/All five challenges complete/)).toBeVisible();
	await page.getByRole('button', { name: 'Continue in full editor' }).click();

	await expect(page.getByRole('button', { name: 'Full editor' })).toHaveAttribute('aria-pressed', 'true');
	const source = page.getByRole('textbox', { name: 'MicroZig source code' });
	await expect(source).toContainText('LUX_DARK_THRESHOLD: f32 = 400;');
	await expect(source).toContainText('TEMP_WARN_C: f32 = 30;');

	await page.getByRole('button', { name: 'Guided coding' }).click();
	let dialogMessage = '';
	page.once('dialog', async (dialog) => {
		dialogMessage = dialog.message();
		await dialog.dismiss();
	});
	await page.getByRole('button', { name: 'Continue in full editor' }).click();
	expect(dialogMessage).toContain('Replace your previous guided copy?');
	await expect(page.getByRole('button', { name: 'Guided coding' })).toHaveAttribute('aria-pressed', 'true');
});

test.describe('mobile editor', () => {
	test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

	test('edit MicroZig, run it and switch between Board, Output and Code by touch', async ({ page }) => {
		await page.goto('/playground/code');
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
