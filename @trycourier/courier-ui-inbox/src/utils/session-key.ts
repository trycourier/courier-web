import { Courier } from "@trycourier/courier-js";

/**
 * Identifies whose messages the signed-in client loads. The JWT is left out: renewing a
 * token signs the same user in again, and what's already loaded is still theirs.
 */
export function getSessionKey(): string | undefined {
  const options = Courier.shared.client?.options;
  if (!options?.userId) return undefined;
  return JSON.stringify([options.userId, options.tenantId, options.publicApiKey, options.apiUrls]);
}
