import Link from 'next/link';
import { catalog } from '@/catalog';

export default function Examples() {
  return (
    <div className="catalog">
      <header>
        <h1>Courier Next.js examples</h1>
        <p>
          Inbox, popup menu, toast, and preferences demos built with{' '}
          <code>@trycourier/courier-react</code> in the App Router. Each page links to its source.
        </p>
      </header>

      {catalog.map(section => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <div className="cards">
            {section.examples.map(example => (
              <Link key={example.path} href={example.path} className="card">
                <strong>{example.title}</strong>
                <span>{example.description}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
