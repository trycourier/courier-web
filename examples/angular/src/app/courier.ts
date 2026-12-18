import { getCourierApiUrlsForRegion, type CourierProps } from '@trycourier/courier-angular';

// The whole app signs in once (see layout.component.ts) as the test user in .env, so the demo
// pages only show their feature. In your app, sign in after your own login, with a
// short-lived JWT your backend mints for that user.

const env = import.meta.env;

const userId = env.VITE_USER_ID?.trim();
const jwt = env.VITE_JWT?.trim();

/** Variables .env still needs before the app can sign in. */
export const missingEnv = [
  !userId && 'VITE_USER_ID',
  !jwt && 'VITE_JWT',
].filter((name): name is string => !!name);

/** Courier hosts: EU workspaces set VITE_COURIER_REGION=eu. */
const apiUrls = getCourierApiUrlsForRegion(env.VITE_COURIER_REGION === 'eu' ? 'eu' : 'us');

export const signInProps: CourierProps | undefined =
  userId && jwt ? { userId, jwt, apiUrls } : undefined;
