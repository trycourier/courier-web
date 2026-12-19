import '@jest/globals';
import fetchMock from 'jest-fetch-mock';
import crypto from 'crypto';

// No suite here calls the live API, so there is no .env to load.

// Polyfill fetch for Jest but don't mock it.
fetchMock.enableMocks();
fetchMock.dontMock();

Object.defineProperty(globalThis, 'crypto', {
  value: {
    randomUUID: () => crypto.randomUUID()
  }
});
