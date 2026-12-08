import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// the built page is loaded from file:// by Electron, so it gets a strict CSP (frames: only the film preview on 127.0.0.1); the dev server needs inline scripts (React refresh)
const csp = {
  name: 'studio-csp',
  apply: 'build',
  transformIndexHtml: html => html.replace('<meta charset="utf-8" />',
    `<meta charset="utf-8" />\n  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src http://127.0.0.1:*" />`),
};

export default defineConfig({
  base: './',
  plugins: [react(), csp],
  build: { outDir: 'renderer', emptyOutDir: true },   // the page; dist/ is electron-builder's (installer, portable)
  server: { port: 5199, strictPort: false },
  test: { include: ['test/**/*.test.{js,mjs,cjs}'], environment: 'node' },
});
