import { Link } from 'react-router-dom';
import { CourierInbox } from '@trycourier/courier-react';

export default function Home() {
  return (
    <div className="home">
      <header>
        <h1>Courier React</h1>
        <p>
          The inbox for the user in your <code>.env</code>.{' '}
          <Link to="/examples">Browse all examples →</Link>
        </p>
      </header>
      <CourierInbox height="70vh" />
    </div>
  );
}
