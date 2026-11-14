import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: [path.resolve(__dirname, 'src/test/setup.ts')],
    exclude: ['dist/**', 'node_modules/**'],
  },
});
