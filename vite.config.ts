import { defineConfig } from 'vite';
import { resolve } from 'path';
import { gamePwaPlugin } from './scripts/pwa-build.mjs';
import { friendRacePlugin } from './scripts/race-plugin.mjs';

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [gamePwaPlugin(), friendRacePlugin()],
  build: {
    rollupOptions: {
      input: command === 'serve'
        ? {
            main: resolve(__dirname, 'index.html'),
            viewer: resolve(__dirname, 'viewer_tuku.html'),
            kit_viewer: resolve(__dirname, 'viewer_kathmandu_kit.html'),
            lakhey_viewer: resolve(__dirname, 'viewer_lakhey.html'),
          }
        : {
            main: resolve(__dirname, 'index.html'),
          },
    },
  },
}));
