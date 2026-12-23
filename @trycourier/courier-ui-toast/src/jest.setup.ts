import '@jest/globals';
import fetchMock from 'jest-fetch-mock';
import crypto from 'crypto';

// No suite here calls the live API, so there is no .env to load.

// Polyfill fetch for Jest but don't mock it.
fetchMock.enableMocks();
fetchMock.dontMock();

Object.defineProperty(globalThis, 'crypto', {
  value: {
    randomUUID: () => crypto.randomUUID(),
    getRandomValues: (typedArray: any) => crypto.getRandomValues(typedArray),
  }
});

Object.defineProperty(globalThis, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});
