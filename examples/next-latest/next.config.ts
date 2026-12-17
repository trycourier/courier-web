import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@trycourier/courier-react-components',
    '@trycourier/courier-react',
    '@trycourier/courier-ui-core',
    '@trycourier/courier-ui-inbox',
    '@trycourier/courier-js',
  ],
  // Older links to pages that are now in the catalog.
  async redirects() {
    return [
      { source: '/popup-menu', destination: '/examples/inbox-popup-menu', permanent: false },
      { source: '/ref', destination: '/examples/element-ref', permanent: false },
    ];
  },
};

export default nextConfig;
