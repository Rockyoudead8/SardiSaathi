import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@sardisaathi/shared-contracts': path.resolve(__dirname, '../../packages/shared-contracts/src/index.ts'),
    },
  },
});
