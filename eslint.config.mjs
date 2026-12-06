/*
 * ESLint flat configuration: the recommended JavaScript and TypeScript rules,
 * Astro and Svelte plugins for components, Node globals for the data jobs and
 * scripts, browser globals for the islands. The rule against line comments
 * keeps comments out of code lines; the repository standard is one header block per file.
 */
import js from '@eslint/js';
import astro from 'eslint-plugin-astro';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';

export default defineConfig(
  {
    ignores: [
      'dist/**',
      '.astro/**',
      '.tmp/**',
      'node_modules/**',
      'public/a11y/**',
      'public/support/**',
      'data/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  ...svelte.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-warning-comments': 'off',
      'no-inline-comments': 'error',
      'line-comment-position': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
);
