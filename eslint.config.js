import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript';
import pluginVue from 'eslint-plugin-vue';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default defineConfigWithVueTs(
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'coverage/**',
      '.llm-bridge/**',
      '.agents/**',
      '.claude/**',
      'openspec/**',
    ],
  },
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Вывод HTML из строк запрещён: текст разговора выводится только интерполяцией.
      'vue/no-v-html': 'error',
      'vue/multi-word-component-names': 'off',
    },
  },
  prettier,
);
