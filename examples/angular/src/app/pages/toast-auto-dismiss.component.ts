import { Component, OnDestroy, inject } from '@angular/core';
import { CourierService, CourierToastComponent } from '@trycourier/courier-angular';

const AUTO_DISMISS_TIMEOUT_MS = 6000;
const STACK_STAGGER_MS = 400;

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

@Component({
  selector: 'app-toast-auto-dismiss',
  standalone: true,
  imports: [CourierToastComponent],
  template: `
    <div style="display: flex; gap: 8px">
      <button type="button" (click)="showToast()">Show a toast</button>
      <button type="button" (click)="showThree()">Show three</button>
    </div>
    <p style="opacity: 0.7; font-size: 14px">
      Only the top toast counts down, so a stack closes one at a time. Hover to pause.
    </p>
    <courier-toast [autoDismiss]="true" [autoDismissTimeoutMs]="timeoutMs" />
  `,
})
export class ToastAutoDismissComponent implements OnDestroy {
  private readonly courier = inject(CourierService);
  private readonly timers: number[] = [];

  readonly timeoutMs = AUTO_DISMISS_TIMEOUT_MS;

  // Don't add toasts to another page after you leave this one.
  ngOnDestroy(): void {
    this.timers.forEach(clearTimeout);
  }

  showToast(): void {
    this.courier.addToastMessage({
      messageId: `auto-dismiss-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
    });
  }

  // Spaced out so you can watch the stack build.
  showThree(): void {
    this.showToast();
    this.timers.push(
      window.setTimeout(() => this.showToast(), STACK_STAGGER_MS),
      window.setTimeout(() => this.showToast(), STACK_STAGGER_MS * 2),
    );
  }
}
