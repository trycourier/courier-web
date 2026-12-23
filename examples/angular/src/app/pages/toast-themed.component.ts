import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  CourierService,
  CourierToastComponent,
  type CourierToastTheme,
  type InboxAction,
  type InboxMessage,
} from '@trycourier/courier-angular';
import ToastIcon from '../../toast-icon.svg?raw';

const themedToast: CourierToastTheme = {
  item: {
    title: {
      color: '#6366f1',
      weight: '600',
      family: 'Poppins',
      size: '15px',
    },
    body: {
      family: 'Poppins',
      size: '14px',
    },
    actions: {
      font: {
        family: 'Poppins',
        size: '13px',
        weight: '500',
      },
    },
    backgroundColor: '#edeefc',
    border: '1px solid #cdd1ff',
    borderRadius: '15px',
    icon: {
      svg: ToastIcon,
    },
  },
};

// Toasts are tracked by messageId, so each one needs its own.
let nextId = 1;

@Component({
  selector: 'app-toast-themed',
  standalone: true,
  imports: [CourierToastComponent],
  template: `
    <button type="button" (click)="showToast()">Show a themed toast</button>
    <courier-toast [lightTheme]="themedToast" mode="light" (toastItemActionClick)="onAction($event)" />
  `,
})
export class ToastThemedComponent {
  private readonly courier = inject(CourierService);
  private readonly router = inject(Router);

  readonly themedToast = themedToast;

  showToast(): void {
    this.courier.addToastMessage({
      messageId: `themed-${nextId++}`,
      title: 'New photos from Fred L.',
      body: 'Fred shared 4 photos with you.',
      actions: [
        { content: 'View inbox', href: '/examples/inbox' },
        { content: 'Dismiss' },
      ],
    });
  }

  onAction({ message, action }: { message: InboxMessage; action: InboxAction }): void {
    if (action.href) this.router.navigateByUrl(action.href);
    else this.courier.removeToastMessage(message);
  }
}
