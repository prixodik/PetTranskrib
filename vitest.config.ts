import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.js';

// Компонентные тесты включают jsdom комментарием `// @vitest-environment jsdom`.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'node',
      include: ['**/*.test.ts'],
      exclude: ['node_modules/**', 'dist/**', '.llm-bridge/**'],
      restoreMocks: true,
    },
  }),
);
