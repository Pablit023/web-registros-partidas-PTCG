import { defineConfig } from 'drizzle-kit';

// `pnpm --filter @pokehub/api db:generate` compara el esquema con las migraciones y crea la que falte.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
