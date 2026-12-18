'use client';

import Link from 'next/link';
import { CourierInbox } from '@trycourier/courier-react';

export default function Home() {
  return (
    <div className="home">
      <header>
        <h1>Courier Next.js</h1>
        <p>
          The inbox for the user in your <code>.env.local</code>.{' '}
          <Link href="/examples">Browse all examples →</Link>
        </p>
      </header>
      <CourierInbox height="70vh" />
    </div>
  );
}
