'use client';

import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCourier } from '@trycourier/courier-react';
import { examples, sourceUrl } from '@/catalog';
import { missingEnv, signInProps } from '@/courier';

/** Wraps every page: signs in, shows a notice while .env.local is incomplete, then the demo's header. */
export function Shell({ children }: { children: ReactNode }) {
  const { shared } = useCourier();
  const pathname = usePathname();

  // Sign in once for every page. Components that mount first pick up the session
  // as soon as it starts.
  useEffect(() => {
    if (signInProps) shared.signIn(signInProps);
  }, [shared]);
  const example = examples.find(e => e.path === pathname);

  return (
    <>
      {missingEnv.length > 0 && <SetupNotice />}
      {example && (
        <header className="page-header">
          <nav>
            <Link href="/examples">← All examples</Link>
            <a href={sourceUrl(example.file)} target="_blank" rel="noreferrer">View source</a>
          </nav>
          <h1>{example.title}</h1>
          <p>{example.description}</p>
        </header>
      )}
      <main className={example ? 'demo' : undefined}>{children}</main>
    </>
  );
}

function SetupNotice() {
  return (
    <div className="setup-notice" role="status">
      <strong>Not signed in.</strong> Add{' '}
      {missingEnv.map((name, i) => (
        <span key={name}>{i > 0 && ' and '}<code>{name}</code></span>
      ))}{' '}
      to <code>examples/next-latest/.env.local</code> and restart the dev server. Until then,
      the components render without any messages.
    </div>
  );
}
