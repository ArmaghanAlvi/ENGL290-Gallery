import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Two entry pages: the game (index.html) and the read-all-text page (reader.html).
// base './' keeps every asset path relative, so the build works on Netlify and in any subfolder.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        reader: resolve(import.meta.dirname, 'reader.html'),
      },
    },
  },
});
