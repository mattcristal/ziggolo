import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  resolve: { alias: { '$lib': fileURLToPath(new URL('./src/lib', import.meta.url)) } },
  plugins: [
    tailwindcss(),
    sveltekit({
      adapter: adapter(),
      files: { assets: 'public' },
    }),
  ],
});
