import { CourierClient } from "../client/courier-client";

export function env(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required env var: ${key}`);
  }
  return value;
}

/** What every suite that calls the live API reads: the test user and the endpoints. */
const LIVE_ENV = [
  'USER_ID',
  'JWT',
  'COURIER_REST_URL',
  'COURIER_GRAPHQL_URL',
  'INBOX_GRAPHQL_URL',
  'INBOX_WEBSOCKET_URL',
];

/**
 * `describe` for a suite that calls the live API as the test user.
 *
 * Without credentials (a fresh clone, a fork's pull request) the suite is skipped with
 * one placeholder test naming what is missing, so `yarn test:all` stays green. The body
 * isn't run at all in that case, because jest runs a skipped `describe`'s body to collect
 * its tests and these bodies build clients from the env at that point.
 *
 * CI sets COURIER_TEST_REQUIRE_LIVE=true wherever the secrets are available, so a secret
 * that goes missing there fails the run instead of quietly skipping.
 */
export function describeLive(name: string, fn: () => void): void {
  const missing = LIVE_ENV.filter((key) => !process.env[key]);
  if (missing.length === 0 || process.env.COURIER_TEST_REQUIRE_LIVE === 'true') {
    describe(name, fn);
    return;
  }
  describe.skip(name, () => {
    it(`needs ${missing.join(', ')} (see .env.test.example)`, () => {});
  });
}

export function getClient(tenantId?: string, user?: { userId: string; jwt: string }) {
  return new CourierClient({
    showLogs: false,
    userId: user?.userId ?? env('USER_ID'),
    jwt: user?.jwt ?? env('JWT'),
    tenantId: tenantId,
    apiUrls: {
      courier: {
        rest: env('COURIER_REST_URL'),
        graphql: env('COURIER_GRAPHQL_URL'),
      },
      inbox: {
        graphql: env('INBOX_GRAPHQL_URL'),
        webSocket: env('INBOX_WEBSOCKET_URL'),
      },
    },
  });
}
