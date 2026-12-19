import dotenv from 'dotenv';
import path from 'path';

// Live-API suites read their credentials from the repo-root .env.test (copy
// .env.test.example). In CI they come from secrets instead, and dotenv never
// overrides a variable that is already set.
dotenv.config({ path: path.resolve(__dirname, '../../../.env.test') });

// Jest's jsdom environment does not provide fetch; courier-js uses it for HTTP.
import 'cross-fetch/polyfill';

// Simple polyfill for matchMedia (the web component datastores read it for theming).
global.matchMedia = jest.fn().mockImplementation((query) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}));
