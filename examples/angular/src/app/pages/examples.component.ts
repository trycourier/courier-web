import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catalog } from '../catalog';

@Component({
  selector: 'app-examples',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="catalog">
      <header>
        <h1>Courier Angular examples</h1>
        <p>
          Inbox, popup menu, toast, and preferences demos built with
          <code>&#64;trycourier/courier-angular</code>. Each page links to its source.
        </p>
      </header>

      @for (section of catalog; track section.title) {
        <section>
          <h2>{{ section.title }}</h2>
          <div class="cards">
            @for (example of section.examples; track example.path) {
              <a [routerLink]="example.path" class="card">
                <strong>{{ example.title }}</strong>
                <span>{{ example.description }}</span>
              </a>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class ExamplesComponent {
  readonly catalog = catalog;
}
