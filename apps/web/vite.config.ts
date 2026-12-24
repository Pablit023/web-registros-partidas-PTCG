/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { dataFilePlugin } from './server/dataFile';
import { pokemonIconsPlugin } from './server/pokemonIcons';
import { APP_NAME } from './src/app';

// La API corre aparte (apps/api); para el navegador, todo sale de la misma dirección.
const API_PROXY = { '/api/v1': process.env.API_URL ?? 'http://127.0.0.1:3001' };

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'app-name',
      transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', APP_NAME),
    },
    dataFilePlugin(),
    pokemonIconsPlugin(),
  ],
  server: { port: 5173, strictPort: true, open: true, proxy: API_PROXY },
  preview: { port: 5173, strictPort: true, proxy: API_PROXY },
  test: {
    environment: 'node',
  },
});
