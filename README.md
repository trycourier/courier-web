# Courier web SDKs

Drop-in notification inbox, toasts, and preference center for React, Vue, Angular, and plain web components. Courier hosts each user's message feed and syncs read and archive state across their devices, and the same API sends to email, SMS, push, and Slack.

## Install

| Framework | Package | Install | Docs |
|---|---|---|---|
| React 18+ and Next.js | [`@trycourier/courier-react`](./@trycourier/courier-react) | `npm install @trycourier/courier-react` | [React SDK](https://www.courier.com/docs/sdk-libraries/courier-react-web) |
| React 17 | [`@trycourier/courier-react-17`](./@trycourier/courier-react-17) | `npm install @trycourier/courier-react-17` | [React SDK](https://www.courier.com/docs/sdk-libraries/courier-react-web) |
| Vue 3.3+ | [`@trycourier/courier-vue`](./@trycourier/courier-vue) | `npm install @trycourier/courier-vue` | [Vue SDK](https://www.courier.com/docs/sdk-libraries/courier-vue-web) |
| Angular 17+ | [`@trycourier/courier-angular`](./@trycourier/courier-angular) | `npm install @trycourier/courier-angular` | [Angular SDK](https://www.courier.com/docs/sdk-libraries/courier-angular-web) |
| Any framework, or none | [`@trycourier/courier-ui-inbox`](./@trycourier/courier-ui-inbox), [`courier-ui-toast`](./@trycourier/courier-ui-toast), and [`courier-ui-preferences`](./@trycourier/courier-ui-preferences) | `npm install @trycourier/courier-ui-inbox` | [Web Components](https://www.courier.com/docs/sdk-libraries/courier-web-components) |

## Quick start

Sign the user in with a JWT, then render the inbox. In React:

```tsx
import { useEffect } from 'react';
import { CourierInbox, useCourier } from '@trycourier/courier-react';

export default function Notifications({ userId, jwt }: { userId: string; jwt: string }) {
  const courier = useCourier();

  useEffect(() => {
    courier.shared.signIn({ userId, jwt });
  }, [userId, jwt]);

  return <CourierInbox />;
}
```

Your server mints the JWT with your Courier API key, so the key never reaches the browser. [Authenticate users](https://www.courier.com/docs/in-app/authenticate-users) shows the token route, the [inbox guide](https://www.courier.com/docs/in-app/add-an-inbox) covers every framework, and the [React quickstart](https://github.com/trycourier/courier-react-quickstart) is a finished app to clone.

## Examples

[`examples/`](./examples/) has a runnable app for each SDK: [React](./examples/react-latest/), [Next.js](./examples/next-latest/), [React 17](./examples/react-17/), [Vue](./examples/vue/), [Angular](./examples/angular/), and [web components](./examples/web-js/). The React, React 17, Vue, Angular, and Next.js apps share the same 25 pages, and the web components app has 23. They cover the main inbox, popup menu, toast, and preferences features, built from this repo's SDK source. The [examples README](./examples/README.md) maps each feature to its source file in every framework. To run the React example from a fresh clone:

```bash
yarn install
yarn build-packages
yarn workspace react-latest dev
```

Then open [localhost:5173](http://localhost:5173). Pages render signed out until you add a user ID and JWT, as the [examples README](./examples/README.md#run-an-example) shows.

## Packages

| Package | Description |
|---------|-------------|
| [`courier-js`](./@trycourier/courier-js) | The base API client and shared instance singleton for Courier's JavaScript Browser SDK |
| [`courier-ui-core`](./@trycourier/courier-ui-core) | Web components used in UI level packages |
| [`courier-ui-inbox`](./@trycourier/courier-ui-inbox) | Web components for Courier Inbox |
| [`courier-ui-toast`](./@trycourier/courier-ui-toast) | Web components for Courier Toast |
| [`courier-ui-preferences`](./@trycourier/courier-ui-preferences) | Web components for Courier Preferences |
| [`courier-react-components`](./@trycourier/courier-react-components/) | Shared package of React components for `courier-react` and `courier-react-17` |
| [`courier-react`](./@trycourier/courier-react) | React 18+ components for Courier Inbox |
| [`courier-react-17`](./@trycourier/courier-react-17/) | React 17 components for Courier Inbox |
| [`courier-vue`](./@trycourier/courier-vue) | Vue 3.3+ components for Courier Inbox |
| [`courier-angular`](./@trycourier/courier-angular) | Angular 17+ components for Courier Inbox |

### Architecture

```mermaid
%%{init: {'flowchart': {'curve': 'linear'}}}%%
graph BT
    subgraph foundation["Foundation"]
        js["courier-js<br/><i>API client</i>"]
        core["courier-ui-core<br/><i>base web components</i>"]
    end

    subgraph webcomponents["Web Component UI"]
        inbox["courier-ui-inbox"]
        toast["courier-ui-toast"]
        prefs["courier-ui-preferences"]
    end

    subgraph reactsdks["React SDKs"]
        rc["courier-react-components<br/><i>shared</i>"]
        r18["courier-react<br/><i>React 18+</i>"]
        r17["courier-react-17<br/><i>React 17</i>"]
    end

    subgraph nativesdks["Native Framework SDKs"]
        vue["courier-vue<br/><i>Vue 3</i>"]
        ng["courier-angular<br/><i>Angular 17+</i>"]
    end

    foundation --> webcomponents
    webcomponents --> rc
    webcomponents --> nativesdks
    rc --> r18 & r17
```

The `courier-js` API client and `courier-ui-core` web components form the foundation. The `courier-ui-*` packages build the framework-agnostic web component UI on top of them. Framework SDKs wrap those web components: the React SDKs share logic through `courier-react-components`, while `courier-vue` and `courier-angular` wrap the web components directly.

## Contribute

This is a Yarn workspaces monorepo: the SDK packages live in [`@trycourier/`](./@trycourier/) and the example apps in [`examples/`](./examples/).

### Set up in VS Code

1. Open the `.vscode` folder, click `courier-web.code-workspace` then click the blue **"Open Workspace"** button in the bottom right
![VSCode workspace selection](https://github.com/user-attachments/assets/0d7d1a5f-6664-4b9f-8071-26d1e7521cba)

2. Click the **"Sync Packages"** button to install all dependencies
!["Sync Packages" button in VSCode](https://github.com/user-attachments/assets/8326a66d-2d8a-4831-880a-d165e48a7fa4)

This will set up your development environment with all the necessary packages and configurations.

> You may need to click **"Sync Packages"** during development if some local packages get out of sync with each other.

### Set up from the terminal

The Courier Web monorepo uses [Yarn workspaces](https://classic.yarnpkg.com/blog/2017/08/02/introducing-workspaces/) to manage dependencies.

1. Get setup with Node (using [nvm](https://github.com/nvm-sh/nvm?tab=readme-ov-file#installing-and-updating)) and [Yarn](https://classic.yarnpkg.com/lang/en/docs/install)

    ```sh
    nvm use
    ```

2. From the `courier-web` directory, install workspace dependencies. This will:

    - Install top-level dependencies
    - symlink each workspace into the top-level **node_modules**
    - Install workspaces' dependencies in their respective **node_modules**.

    ```sh
    yarn install
    ```

3. Build the packages

    ```sh
    yarn build-packages
    ```

### API Extractor

Each package's public API is tracked in [**api**](./api/) via [API Extractor](https://api-extractor.com), and CI fails if the committed spec is out of date. If you change a public API, regenerate the spec in the same PR:

```sh
yarn generate-api-docs
```

### Versioning and releasing

Versions and changelogs are managed by [changesets](https://github.com/changesets/changesets). Add a changeset to your PR:

```sh
yarn changeset
```

Changesets maintains a "Version Packages" PR that bumps versions and updates changelogs. Merging it publishes the packages to npm automatically via [trusted publishing](https://docs.npmjs.com/trusted-publishers).
