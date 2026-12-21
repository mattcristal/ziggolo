import { expect, test } from '@playwright/test';

test('MQTT delivers new readings only to matching subscriptions and saves the lesson checkpoint', async ({ page }) => {
	await page.goto('/reference/mqtt');
	await page.getByRole('link', { name: /Lesson · Send sensor data with MQTT/ }).click();
	await expect(page).toHaveURL('/learn/mqtt');
	const next = page.getByRole('button', { name: 'Continue', exact: true });
	await next.click();
	await page.getByRole('button', { name: 'Both devices' }).click();
	await next.click();
	const network = page.getByRole('region', { name: 'Simulated MQTT network' });
	const phone = network.getByRole('combobox', { name: 'Phone subscription' });
	const publish = network.getByRole('button', { name: 'Publish temperature' });
	const slider = network.getByRole('slider');
	await expect(phone).toBeDisabled();
	await slider.press('Home');
	await publish.click();
	await expect(network).toContainText('10.0 °C reached only the dashboard');
	await phone.selectOption('home/room/temperature');
	await expect(network.getByText('Waiting', { exact: true })).toBeVisible();
	await publish.click();
	await expect(network).toContainText('10.0 °C reached both displays');
	await phone.selectOption('home/room/humidity');
	await slider.press('End');
	await expect(next).toBeDisabled();
	await publish.click();
	await expect(network).toContainText('40.0 °C reached only the dashboard');
	await expect(network.getByText('Message 2', { exact: true })).toBeVisible();
	for (const width of [320, 390, 768, 1280]) {
		await page.setViewportSize({ width, height: 900 });
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
	await next.click();
	await page.reload();
	await page.getByRole('button', { name: 'The phone asked for a different topic' }).click();
	await next.click();
	await next.click();
	await page.getByRole('button', { name: 'greenhouse/humidity' }).click();
	await page.getByRole('button', { name: 'Finish lesson' }).click();
	await expect(page.getByRole('heading', { name: 'Lesson complete' })).toBeVisible();
});

test('a learner can retry a prediction, resume after reload and finish the first lesson', async ({ page }) => {
	await page.goto('/');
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
	await page.goto('/playground');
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

test('interactive memory, dual-core and hardware-helper labs unlock Continue only after verification', async ({ page }) => {
	await page.clock.install();
	await page.goto('/learn/remember');
	const next = page.getByRole('button', { name: 'Continue', exact: true });
	await next.click();
	await page.getByRole('button', { name: 'Working memory' }).click();
	await next.click();
	await expect(next).toBeDisabled();

	await page.getByRole('button', { name: 'Start program' }).click();
	await page.clock.fastForward(1100);
	await expect(page.getByText('Measurements · 1')).toBeVisible();
	await page.getByRole('button', { name: 'Disconnect USB power' }).click();
	const reconnect = page.getByRole('button', { name: 'Reconnect USB power' });
	await expect(reconnect).toBeDisabled();
	await page.getByRole('radio').first().check();
	await reconnect.click();
	await expect(page.getByText(/The count went from 1 to 0 at startup/)).toBeVisible();
	await expect(next).toBeEnabled();
	await next.click();
	await expect(page.getByRole('heading', { name: 'Observe' })).toBeFocused();

	await page.goto('/learn/cores');
	await next.click();
	await page.getByRole('button', { name: 'Yes, it has its own instructions' }).click();
	await next.click();
	await expect(next).toBeDisabled();
	await page.getByRole('button', { name: 'Run both cores' }).click();
	await expect(next).toBeDisabled();
	await page.getByRole('button', { name: 'Pause Core 0 and advance' }).click();
	await expect(page.getByText('Frames 2')).toBeVisible();
	await expect(next).toBeEnabled();

	await page.goto('/learn/helpers');
	await next.click();
	await page.getByRole('button', { name: 'DMA', exact: true }).click();
	await next.click();
	await expect(next).toBeDisabled();
	await page.getByRole('button', { name: 'Start transfer' }).click();
	await page.getByRole('button', { name: 'Advance transfer' }).click();
	await page.getByRole('button', { name: 'Advance transfer' }).click();
	await expect(next).toBeDisabled();
	await page.getByRole('button', { name: 'Check button and send last color' }).click();
	await expect(page.getByText('Core · Button checked')).toBeVisible();
	await expect(next).toBeEnabled();
});

test('resetting learning progress clears saved steps only after confirmation', async ({ page }) => {
	await page.goto('/learn/board');
	await page.getByRole('button', { name: 'Continue', exact: true }).click();
	await page.goto('/learn');
	await expect(page.getByRole('heading', { name: 'Welcome back!' })).toBeVisible();

	const reset = page.getByRole('button', { name: 'Reset learning progress' });
	page.once('dialog', dialog => dialog.dismiss());
	await reset.click();
	await page.reload();
	await page.getByRole('link', { name: 'Continue learning' }).click();
	await expect(page.getByRole('heading', { name: 'Predict' })).toBeVisible();
	await page.getByRole('link', { name: 'All activities' }).click();

	page.once('dialog', dialog => dialog.accept());
	await reset.click();
	await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
	await expect(reset).toBeHidden();
	await page.reload();
	await page.getByRole('link', { name: 'Start your first lesson' }).click();
	await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
});

test('reset clears completed lessons, projects and coding milestones but keeps the Playground page', async ({ page }) => {
	await page.goto('/playground/dashboard');
	await expect(page.getByText('Simulated sensor readings')).toBeVisible();
	await page.evaluate(() => {
		localStorage.setItem('ziggolo:learning', JSON.stringify({
			version: 2, active: 'night-light', coding: [0],
			entries: { board: { index: 6 }, 'night-light': { index: 3 } },
		}));
	});
	await page.goto('/learn');
	await expect(page.getByText(/First board powered/)).toContainText('First project completed');
	await expect(page.getByRole('link', { name: /Guided coding · 1\/5/ })).toBeVisible();

	page.once('dialog', dialog => dialog.accept());
	await page.getByRole('button', { name: 'Reset learning progress' }).click();
	await expect(page.getByRole('heading', { name: 'Learn electronics by doing' })).toBeVisible();
	await page.reload();
	await expect(page.getByRole('link', { name: 'Start your first lesson' })).toHaveAttribute('href', '/learn/board');
	await expect(page.getByText(/0\/\d+ lessons · 0\/\d+ projects/)).toBeVisible();
	await expect(page.getByRole('heading', { name: 'What you’ve learned' })).toBeHidden();
	await expect(page.getByRole('navigation', { name: 'Main navigation' })
		.getByRole('link', { name: 'Playground' })).toHaveAttribute('href', '/playground/dashboard');
});

test('unavailable learning storage shows the fallback notice and preserves session progress', async ({ page }) => {
	await page.addInitScript(() => {
		const originalGet = Storage.prototype.getItem;
		const originalSet = Storage.prototype.setItem;
		Storage.prototype.getItem = function (key: string) {
			if (key.startsWith('ziggolo:')) throw new DOMException('Storage blocked', 'SecurityError');
			return originalGet.call(this, key);
		};
		Storage.prototype.setItem = function (key: string, value: string) {
			if (key.startsWith('ziggolo:')) throw new DOMException('Storage full', 'QuotaExceededError');
			return originalSet.call(this, key, value);
		};
	});
	await page.goto('/learn/board');
	await expect(page.getByText(/Storage is unavailable/)).toBeVisible();
	await page.getByRole('button', { name: 'Continue', exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Predict' })).toBeVisible();

	await page.getByRole('link', { name: 'All activities' }).click();
	await expect(page.getByRole('heading', { name: 'Welcome back!' })).toBeVisible();

	page.once('dialog', dialog => dialog.accept());
	await page.getByRole('button', { name: 'Reset learning progress' }).click();
	await expect(page.getByRole('link', { name: 'Start your first lesson' })).toBeVisible();
	await page.goto('/learn/board');
	await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible();
});
