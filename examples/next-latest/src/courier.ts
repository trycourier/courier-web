import { getCourierApiUrlsForRegion, type CourierProps } from '@trycourier/courier-react';

// The whole app signs in once (see shell.tsx) as the test user in .env.local, so the
// demo pages only show their feature. In your app, sign in after your own login, with
// a short-lived JWT your server mints for that user.

// Next.js inlines NEXT_PUBLIC_ variables at build time, so read each one by name.
const userId = process.env.NEXT_PUBLIC_USER_ID?.trim();
const jwt = process.env.NEXT_PUBLIC_JWT?.trim();

/** Variables .env.local still needs before the app can sign in. */
export const missingEnv = [
  !userId && 'NEXT_PUBLIC_USER_ID',
  !jwt && 'NEXT_PUBLIC_JWT',
].filter((name): name is string => !!name);

/** Courier hosts: EU workspaces set NEXT_PUBLIC_COURIER_REGION=eu. */
const apiUrls = getCourierApiUrlsForRegion(process.env.NEXT_PUBLIC_COURIER_REGION === 'eu' ? 'eu' : 'us');

export const signInProps: CourierProps | undefined =
  userId && jwt ? { userId, jwt, apiUrls } : undefined;
