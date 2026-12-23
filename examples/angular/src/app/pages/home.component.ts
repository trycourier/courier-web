import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CourierInboxComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CourierInboxComponent, RouterLink],
  template: `
    <div class="home">
      <header>
        <h1>Courier Angular</h1>
        <p>
          The inbox for the user in your <code>.env</code>.
          <a routerLink="/examples">Browse all examples →</a>
        </p>
      </header>
      <courier-inbox height="70vh" />
    </div>
  `,
})
export class HomeComponent {}
