import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { devApiPlugin } from './server/dev/devApiPlugin.js';

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), devApiPlugin()],
});
