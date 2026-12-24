/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { dataFilePlugin } from './server/dataFile';
import { pokemonIconsPlugin } from './server/pokemonIcons';
import { APP_NAME } from './src/app';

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
  server: { port: 5173, open: true },
  preview: { port: 5173 },
  test: {
    environment: 'node',
  },
});
