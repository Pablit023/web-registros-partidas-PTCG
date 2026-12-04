/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { dataFilePlugin } from './server/dataFile';
import { pokemonIconsPlugin } from './server/pokemonIcons';

export default defineConfig({
  plugins: [react(), dataFilePlugin(), pokemonIconsPlugin()],
  server: { port: 5173, open: true },
  preview: { port: 5173 },
  test: {
    environment: 'node',
  },
});
