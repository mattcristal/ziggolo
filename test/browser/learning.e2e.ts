import { expect, test } from '@playwright/test';

test('a learner can retry a prediction, resume after reload and finish the first lesson', async ({ page }) => {
	await page.goto('/#welcome');
	await page.getByRole('main').getByRole('link', { name: 'Learn', exact: true }).click();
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

test('lesson progress and Playground wiring stay independent across workspace switches', async ({ page }) => {
	await page.goto('/#workbench');
	const cable = page.getByRole('button', { name: /^Light sensor cable/ });
	await cable.click();
	await expect(cable).toHaveAttribute('aria-pressed', 'false');

	const navigation = page.getByRole('navigation', { name: 'Main navigation' });
	const learn = navigation.getByRole('link', { name: 'Learn' });
	const playground = navigation.getByRole('link', { name: 'Playground' });
	await learn.click();
	await page.getByRole('link', { name: 'Start your first lesson' }).click();
	await page.getByRole('button', { name: 'Continue', exact: true }).click();
	const prediction = page.getByRole('heading', { name: 'Predict' });
	await expect(prediction).toBeVisible();

	await playground.click();
	await expect(cable).toHaveAttribute('aria-pressed', 'false');
	await cable.click();
	await expect(cable).toHaveAttribute('aria-pressed', 'true');
	await learn.click();
	await page.getByRole('link', { name: 'Continue learning' }).click();
	await expect(prediction).toBeVisible();
	await playground.click();
	await expect(cable).toHaveAttribute('aria-pressed', 'true');
});
