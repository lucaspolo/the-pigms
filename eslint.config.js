import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'dist-previa/', 'node_modules/'] },
  js.configs.recommended,
  {
    rules: {
      // as funções de cor dos modelos recebem (x, y, z) e usam só parte: parâmetro não usado não conta
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
  { files: ['src/**/*.js'], languageOptions: { globals: { ...globals.browser } } },
  { files: ['*.config.js', 'tests/**/*.js', 'scripts/**/*.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
];
