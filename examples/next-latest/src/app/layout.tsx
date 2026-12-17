import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Shell } from './shell';
import './globals.css';

export const metadata: Metadata = {
  title: 'Courier Next.js examples',
  description: 'Inbox, popup menu, toast, and preferences demos built with @trycourier/courier-react.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
