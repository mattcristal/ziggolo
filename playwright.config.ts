import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';

export default defineConfig({
	testDir: './test/browser',
	testMatch: '**/*.e2e.ts',
	forbidOnly: !!process.env.CI,
	use: { baseURL },
	projects: [
		{
			name: 'chromium',
			testIgnore: '**/lightpanda.e2e.ts',
			use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
		},
		{
			name: 'lightpanda',
			testMatch: '**/lightpanda.e2e.ts',
		},
	],
	webServer: {
		command: 'bun run build && bun run preview --host 127.0.0.1 --port 4173 --strictPort',
		url: baseURL,
	},
});
