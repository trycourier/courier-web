import { Component, OnInit, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { CourierService } from '@trycourier/courier-angular';
import { filter, map } from 'rxjs';
import { examples, sourceUrl } from './catalog';
import { missingEnv, signInProps } from './courier';

// Wraps every page: signs in, shows a notice while .env is incomplete, then the demo's header.
@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterLink, RouterOutlet],
  template: `
    @if (missingEnv.length) {
      <div class="setup-notice" role="status">
        <strong>Not signed in.</strong> Add
        @for (name of missingEnv; track name; let first = $first) {
          @if (!first) { and }<code>{{ name }}</code>
        }
        to <code>examples/web-js/.env</code> and restart the dev server. Until then, the
        components render without any messages.
      </div>
    }
    @if (example(); as example) {
      <header class="page-header">
        <nav>
          <a routerLink="/examples">← All examples</a>
          <a [href]="sourceUrl(example.file)" target="_blank" rel="noreferrer">View source</a>
        </nav>
        <h1>{{ example.title }}</h1>
        <p>{{ example.description }}</p>
      </header>
    }
    <main [class.demo]="!!example()">
      <router-outlet />
    </main>
  `,
})
export class LayoutComponent implements OnInit {
  private readonly courier = inject(CourierService);
  private readonly router = inject(Router);

  readonly missingEnv = missingEnv;
  readonly sourceUrl = sourceUrl;
  readonly example = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(() => examples.find(e => e.path === this.router.url.split(/[?#]/)[0])),
    ),
  );

  // Sign in once for every page. Components that render first pick up the session
  // as soon as it starts.
  ngOnInit(): void {
    if (signInProps) this.courier.signIn(signInProps);
  }
}
