import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { CourierService, CourierToastComponent } from '@trycourier/courier-angular';

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

@Component({
  selector: 'app-toast-custom',
  standalone: true,
  imports: [CourierToastComponent],
  styles: `
    .toast-button {
      padding: 6px 12px;
      border: 0;
      border-radius: 6px;
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
  `,
  template: `
    <button type="button" (click)="showToast()">Show a custom toast</button>
    <courier-toast>
      <!-- Replaces the whole toast, including its buttons. System colors (Canvas,
           CanvasText) follow the page's light or dark scheme. -->
      <ng-template #toastItem let-props>
        <div
          style="margin-bottom: 8px; padding: 16px; border: 1px solid rgb(127 127 127 / 0.25); border-radius: 12px;
                 background: Canvas; color: CanvasText; box-shadow: 0 4px 12px rgb(0 0 0 / 0.08);
                 font-family: system-ui, sans-serif"
        >
          <strong style="display: block; font-size: 14px">{{ props.message.title }}</strong>
          <p style="margin: 4px 0 12px; opacity: 0.7; font-size: 13px">{{ props.message.body }}</p>
          <div style="display: flex; gap: 8px">
            <button type="button" class="toast-button" style="background: #4f46e5; color: #fff" (click)="viewInbox()">
              View inbox
            </button>
            <button
              type="button"
              class="toast-button"
              style="background: rgb(127 127 127 / 0.15); color: inherit"
              (click)="courier.removeToastMessage(props.message)"
            >
              Dismiss
            </button>
          </div>
        </div>
      </ng-template>
    </courier-toast>
  `,
})
export class ToastCustomComponent {
  readonly courier = inject(CourierService);
  private readonly router = inject(Router);

  showToast(): void {
    this.courier.addToastMessage({
      messageId: `custom-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  }

  viewInbox(): void {
    this.router.navigateByUrl('/examples/inbox');
  }
}
