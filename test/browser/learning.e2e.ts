import { expect, test } from '@playwright/test';

test('a learner can retry a prediction, resume after reload and finish the first lesson', async ({ page }) => {
	await page.goto('/#welcome');
	await page.getByRole('link', { name: 'Learn', exact: true }).click();
	await page.getByRole('link', { name: 'Start your first lesson' }).click();
	const next = page.getByRole('button', { name: 'Continue', exact: true });
	await next.click();
	await page.getByRole('button', { name: 'Yes, the instructions are stored' }).click();
	await expect(next).toBeDisabled();
	await expect(page.getByText('Try again', { exact: true })).toBeVisible();
	await page.getByRole('button', { name: 'No, the chip needs energy' }).click();
	await next.click();
	const power = page.getByRole('button', { name: 'Turn on the board' });
	await expect(power).toBeVisible();
	await page.reload();
	await expect(next).toBeDisabled();
	await power.click();
	await next.click();
	await expect(page.getByRole('heading', { name: 'Observe' })).toBeFocused();
	await next.click();
	await expect(page.getByRole('heading', { name: 'Understand' })).toBeFocused();
	await next.click();
	await page.getByRole('button', { name: 'The red light blinks' }).click();
	await page.getByRole('button', { name: 'Finish lesson' }).click();
	await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
});
