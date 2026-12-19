# Courier React Components

`@trycourier/courier-react-components` contains the React-version-agnostic components shared by Courier's React SDKs. It provides the inbox, popup menu, toast, preferences, and `useCourier()` building blocks, while [`@trycourier/courier-react`](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react) and [`@trycourier/courier-react-17`](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react-17) provide the React-version-specific render method on top.

> **Building a React app?** Install [`@trycourier/courier-react`](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react) (React 18+) or [`@trycourier/courier-react-17`](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react-17) (React 17) instead — they wrap this package and are the supported entry points. Install `courier-react-components` directly only when building a custom React integration.

## Installation

```bash
npm install @trycourier/courier-react-components
```

## Quick Start

Use one of the version-specific packages, which wrap these components and re-export `useCourier()`. Their READMEs have the full quick start, with the backend token route it needs:

- [Courier React (React 18+)](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react#quick-start)
- [Courier React 17](https://github.com/trycourier/courier-web/tree/main/%40trycourier/courier-react-17#quick-start)

## Authentication

The SDK requires a JWT (JSON Web Token) for authentication. **Always generate JWTs on your backend server, never in client-side code.** See [Authenticate users with a JWT](https://www.courier.com/docs/in-app/authenticate-users).

## Documentation

Full documentation: **[courier.com/docs/sdk-libraries/courier-react-web](https://www.courier.com/docs/sdk-libraries/courier-react-web)**

## Share feedback with Courier

Have an idea or feedback about our SDKs? Let us know!

Open an issue: [Courier Web Issues](https://github.com/trycourier/courier-web/issues)
