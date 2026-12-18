import path from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { checkBundleBudget } from './scripts/bundleBudget.ts';

export default defineConfig({
  plugins: [
    tailwindcss(),
    svelte(),
    {
      name: 'ziggolo-bundle-budget',
      apply: 'build',
      enforce: 'post',
      writeBundle(_, bundle) {
        const chunks = Object.values(bundle).filter(file => file.type === 'chunk');
        const { bytes, gzipBytes } = checkBundleBudget(chunks);
        this.info(`Startup JS is ${bytes} bytes (${gzipBytes} gzip).`);
      },
    },
  ],
  resolve: {
    alias: {
      $lib: path.resolve('./src/lib'),
    },
  },
  base: './',
});
