import { defineConfig } from 'vitest/config';
import vercel from './vercel.json' with { type: 'json' };

// `vite preview` serves the same headers as Vercel, so e2e tests run under the production CSP.
const headers = Object.fromEntries(vercel.headers[0]!.headers.map((h) => [h.key, h.value]));

export default defineConfig({
  preview: { port: 4173, strictPort: true, headers },
  test: { include: ['src/**/*.test.ts'] },
});
