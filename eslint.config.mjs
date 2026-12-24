// ESLint de todo el proyecto, se ejecuta con `pnpm lint`.
import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // Quitar un campo de un objeto: const { campo: _, ...resto } = objeto.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['apps/web/src/**/*.{ts,tsx}', 'apps/web/public/**/*.js'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
    languageOptions: { globals: globals.browser },
  },
  {
    files: [
      '*.{js,cjs,mjs}',
      '**/vite.config.ts',
      'apps/web/server/**/*.ts',
      'apps/api/**/*.{ts,mjs}',
    ],
    languageOptions: { globals: globals.node },
  },
);
