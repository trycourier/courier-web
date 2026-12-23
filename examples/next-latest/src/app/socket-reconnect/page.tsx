'use client';

import { useEffect, useState } from 'react';
import { CourierInbox, useCourier } from '@trycourier/courier-react';
import { signInProps } from '@/courier';

const SIGN_IN_COUNT = 3;

// SDK regression check, not an example. Signing in again with the same props for the
// same user should do nothing: the socket stays open, messages aren't fetched again,
// and the inbox doesn't reload.
export default function SocketReconnect() {
  const { shared } = useCourier();
  const [signInCount, setSignInCount] = useState(0);

  useEffect(() => {
    if (!signInProps || signInCount >= SIGN_IN_COUNT) return;
    shared.signIn(signInProps);
    const timer = setTimeout(() => setSignInCount(count => count + 1), 0);
    return () => clearTimeout(timer);
  }, [shared, signInCount]);

  return (
    <div className="home">
      <p>Repeated sign-ins: {signInCount}</p>
      <CourierInbox height="70vh" />
    </div>
  );
}
