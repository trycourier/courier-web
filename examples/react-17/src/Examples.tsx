import { Link } from 'react-router-dom';
import { catalog } from './catalog';

export default function Examples() {
  return (
    <div className="catalog">
      <header>
        <h1>Courier React 17 examples</h1>
        <p>
          Inbox, popup menu, toast, and preferences demos built with{' '}
          <code>@trycourier/courier-react-17</code>. Each page links to its source.
        </p>
      </header>

      {catalog.map(section => (
        <section key={section.title}>
          <h2>{section.title}</h2>
          <div className="cards">
            {section.examples.map(example => (
              <Link key={example.path} to={example.path} className="card">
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
