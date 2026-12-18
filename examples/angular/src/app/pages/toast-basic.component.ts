import { Component, inject } from '@angular/core';
import { CourierService, CourierToastComponent } from '@trycourier/courier-angular';

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

@Component({
  selector: 'app-toast-basic',
  standalone: true,
  imports: [CourierToastComponent],
  template: `
    <button type="button" (click)="showToast()">Show a toast</button>
    <courier-toast />
  `,
})
export class ToastBasicComponent {
  private readonly courier = inject(CourierService);

  // New inbox messages show up as toasts on their own. This adds one by hand.
  showToast(): void {
    this.courier.addToastMessage({
      messageId: `basic-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  }
}
