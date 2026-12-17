import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// Smoke-tests the production build of every example app. Build first:
//   ./scripts/check-examples.sh && yarn test:examples
//
// Each app is a project, so `yarn test:examples --project vue` checks one app.
// An app whose build output is missing still gets a project, and its test fails
// with a clear message instead of taking the other apps' servers down with it.

const root = path.resolve(__dirname, '../..');

export type ExampleApp = {
  name: string;
  port: number;
  /** Build output that must exist before the server can start. */
  output: string;
  /** Serves the production build on `port`. */
  command: string;
  /** Catalog page whose links are the routes under test. */
  catalog: string;
  /** Routes the catalog doesn't link to. */
  extraRoutes: string[];
};

export const apps: ExampleApp[] = [
  // The photo-shoot stages are screenshot sets for the docs, not in the catalog.
  vite('react-latest', 4301, [
    'inbox', 'popup', 'split', 'delivered', 'theme', 'custom-render',
    'toast', 'toast-theme', 'preferences', 'preferences-theme',
  ].map(stage => `/examples/photo-shoot/${stage}`)),
  vite('react-17', 4302),
  vite('vue', 4303),
  vite('angular', 4304),
  {
    name: 'next-latest',
    port: 4305,
    output: 'examples/next-latest/.next/BUILD_ID',
    command: 'yarn workspace next-latest run start --hostname 127.0.0.1 --port 4305',
    catalog: '/examples',
    extraRoutes: ['/', '/socket-reconnect', '/popup-menu', '/ref'],
  },
  {
    // Plain static files with no fallback, like most static hosts: a link to a
    // page the build didn't emit is a 404 here, not a copy of the home page.
    name: 'web-js',
    port: 4307,
    output: 'examples/web-js/dist/index.html',
    command: 'python3 -m http.server 4307 --bind 127.0.0.1 --directory examples/web-js/dist',
    catalog: '/examples.html',
    extraRoutes: ['/'],
  },
];

function vite(name: string, port: number, routes: string[] = []): ExampleApp {
  return {
    name,
    port,
    output: `examples/${name}/dist/index.html`,
    command: `yarn workspace ${name} run preview --host 127.0.0.1 --port ${port} --strictPort`,
    catalog: '/examples',
    extraRoutes: ['/', '/examples/toast', ...routes],
  };
}

const built = (app: ExampleApp) => existsSync(path.join(root, app.output));

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
  },
  projects: apps.map(app => ({
    name: app.name,
    use: { baseURL: `http://127.0.0.1:${app.port}` },
    metadata: app,
  })),
  webServer: apps.filter(built).map(app => ({
    command: app.command,
    cwd: root,
    url: `http://127.0.0.1:${app.port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    stdout: 'ignore',
    stderr: 'pipe',
  })),
});
