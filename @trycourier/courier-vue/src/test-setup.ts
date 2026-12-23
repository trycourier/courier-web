import path from "node:path";
import dotenv from "dotenv";
import { vi } from "vitest";

// Live-API suites read their credentials from the repo-root .env.test (copy
// .env.test.example). In CI they come from secrets instead, and dotenv never
// overrides a variable that is already set.
dotenv.config({ path: path.resolve(__dirname, "../../../.env.test") });

// jsdom does not provide fetch; courier-js uses it for HTTP.
import "cross-fetch/polyfill";

// jsdom does not provide matchMedia; the web components use it for theming.
global.matchMedia = vi.fn().mockImplementation((query: string) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
}));
