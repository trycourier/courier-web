import { examples, sourceUrl } from './catalog.js';
import { missingEnv, signIn } from './courier.js';

// Runs first on every page: signs in, shows a notice while .env is incomplete, and adds
// the example's header above its <main>.
signIn();

const name = location.pathname.match(/\/examples\/([\w-]+)(\.html)?$/)?.[1];
const example = examples.find(e => e.name === name);
const main = document.querySelector('main');

if (example && main) {
  const header = document.createElement('header');
  header.className = 'page-header';
  header.innerHTML = `
    <nav>
      <a href="/examples.html">← All examples</a>
      <a target="_blank" rel="noreferrer">View source</a>
    </nav>
    <h1></h1>
    <p></p>`;
  header.querySelector('a[target]').href = sourceUrl(example.name);
  header.querySelector('h1').textContent = example.title;
  header.querySelector('p').textContent = example.description;
  main.before(header);
}

if (missingEnv.length) {
  const notice = document.createElement('div');
  notice.className = 'setup-notice';
  notice.setAttribute('role', 'status');
  const names = missingEnv.map(name => `<code>${name}</code>`).join(' and ');
  notice.innerHTML = `<strong>Not signed in.</strong> Add ${names} to <code>examples/web-js/.env</code> and restart the dev server. Until then, the components render without any messages.`;
  document.body.prepend(notice);
}
