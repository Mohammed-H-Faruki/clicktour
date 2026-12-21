import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Vitest does not apply esbuild's `.css` text loader, so return CSS files as strings.
  plugins: [
    {
      name: 'css-as-text',
      enforce: 'pre',
      transform(code, id) {
        if (id.endsWith('.css'))
          return { code: `export default ${JSON.stringify(code)};`, map: null };
      },
    },
  ],
  test: { include: ['test/**/*.test.ts'] },
});
