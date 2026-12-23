import { Component } from '@angular/core';
import {
  CourierInboxComponent,
  type CourierInboxListItemActionFactoryProps,
  type CourierInboxListItemFactoryProps,
} from '@trycourier/courier-angular';

@Component({
  selector: 'app-inbox-actions',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <p
      role="status"
      style="margin: 0 0 12px; padding: 10px 12px; border-radius: 8px; background: rgb(127 127 127 / 0.12); font-size: 14px"
    >
      {{ lastEvent }}
    </p>
    <courier-inbox
      (messageClick)="onMessageClick($event)"
      (messageActionClick)="onMessageActionClick($event)"
      (messageLongPress)="onMessageLongPress($event)"
    />
  `,
})
export class InboxActionsComponent {
  lastEvent = 'Click, long-press, or use an action on a message.';

  onMessageClick({ message, index }: CourierInboxListItemFactoryProps): void {
    this.lastEvent = `Clicked message ${index + 1}: "${message.title}"`;
  }

  onMessageActionClick({ message, action }: CourierInboxListItemActionFactoryProps): void {
    this.lastEvent = `Clicked "${action.content}" on "${message.title}"`;
  }

  onMessageLongPress({ message }: CourierInboxListItemFactoryProps): void {
    this.lastEvent = `Long-pressed "${message.title}"`;
  }
}
