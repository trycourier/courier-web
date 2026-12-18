import { Courier, getCourierApiUrlsForRegion } from '@trycourier/courier-ui-inbox';

// Every page signs in once (src/page.js runs this first) as the test user in .env, so
// the examples only show their feature. In your app, sign in after your own login,
// with a short-lived JWT your server mints for that user.

const env = import.meta.env;
const userId = env.VITE_USER_ID?.trim();
const jwt = env.VITE_JWT?.trim();

/** Variables .env still needs before the app can sign in. */
export const missingEnv = [!userId && 'VITE_USER_ID', !jwt && 'VITE_JWT'].filter(Boolean);

export const isSignedIn = missingEnv.length === 0;

export function signIn() {
  if (!isSignedIn) return;
  Courier.shared.signIn({
    userId,
    jwt,
    // EU workspaces set VITE_COURIER_REGION=eu.
    apiUrls: getCourierApiUrlsForRegion(env.VITE_COURIER_REGION === 'eu' ? 'eu' : 'us'),
  });
}
