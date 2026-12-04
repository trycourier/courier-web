---
"@trycourier/courier-js": patch
---

Make `Courier.shared.signIn` idempotent when the same user and client configuration are already signed in; integrators should call `signIn` once per session. Any changed sign-in input, including the JWT, still creates a new client.
