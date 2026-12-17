import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

// Build every page, not only index.html.
const pages = Object.fromEntries([
  ['index', path.resolve(__dirname, 'index.html')],
  ['examples', path.resolve(__dirname, 'examples.html')],
  ...fs
    .readdirSync(path.resolve(__dirname, 'examples'))
    .filter(file => file.endsWith('.html'))
    .map(file => [`examples/${file.slice(0, -5)}`, path.resolve(__dirname, 'examples', file)]),
]);

export default defineConfig({
  build: {
    rollupOptions: { input: pages },
  },
  define: {
    // __PACKAGE_VERSION__ is inlined from packages' respective package.json at build time.
    // We define it here for the example, since we depend on src (rather than the built dist).
    "__PACKAGE_VERSION__": JSON.stringify("dev-version"),
  },
  server: {
    watch: {
      ignored: [
        '!../../@trycourier/courier-ui-inbox/src/**',
        '!../../@trycourier/courier-ui-toast/src/**',
        '!../../@trycourier/courier-ui-preferences/src/**',
        '!../../@trycourier/courier-js/src/**',
        '!../../@trycourier/courier-ui-core/src/**'
      ]
    }
  },
  resolve: {
    alias: {
      '@trycourier/courier-ui-inbox': path.resolve(__dirname, '../../@trycourier/courier-ui-inbox/src'),
      '@trycourier/courier-ui-toast': path.resolve(__dirname, '../../@trycourier/courier-ui-toast/src'),
      '@trycourier/courier-ui-preferences': path.resolve(__dirname, '../../@trycourier/courier-ui-preferences/src'),
      '@trycourier/courier-js': path.resolve(__dirname, '../../@trycourier/courier-js/src'),
      '@trycourier/courier-ui-core': path.resolve(__dirname, '../../@trycourier/courier-ui-core/src')
    }
  },
  optimizeDeps: {
    force: true,
    include: [
      '@trycourier/courier-ui-inbox',
      '@trycourier/courier-ui-toast',
      '@trycourier/courier-ui-preferences',
      '@trycourier/courier-js',
      '@trycourier/courier-ui-core'
    ]
  }
});
