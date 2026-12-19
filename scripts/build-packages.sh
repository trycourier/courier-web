#!/bin/bash

# Stop at the first package that fails to build. The packages depend on each
# other's dist/, so carrying on would only bury the real error under later ones,
# and anything that runs this script needs a nonzero exit to notice.
set -euo pipefail

echo "Removing the following dist directories:"
find ./@trycourier -type d -name dist -maxdepth 2 -print
find ./@trycourier -type d -name dist -maxdepth 2 -exec rm -rf {} +

# The packages here are sorted topologically
echo "Building @trycourier packages..."
yarn workspace @trycourier/courier-js run build
yarn workspace @trycourier/courier-ui-core run build
yarn workspace @trycourier/courier-ui-inbox run build
yarn workspace @trycourier/courier-ui-toast run build
yarn workspace @trycourier/courier-ui-preferences run build
yarn workspace @trycourier/courier-react-components run build
yarn workspace @trycourier/courier-react-17 run build
yarn workspace @trycourier/courier-react run build
yarn workspace @trycourier/courier-vue run build
yarn workspace @trycourier/courier-angular run build
