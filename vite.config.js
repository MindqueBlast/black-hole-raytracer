import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pages = ['index', 'observe', 'research', 'lab', 'trajectories', 'guide', 'reproducibility'];
export default defineConfig({
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map(page => [page, resolve(import.meta.dirname, page + '.html')])),
    },
  },
});
