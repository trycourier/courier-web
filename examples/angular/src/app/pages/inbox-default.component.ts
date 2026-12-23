import { Component } from '@angular/core';
import { CourierInboxComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-inbox-default',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <courier-inbox />
  `,
})
export class InboxDefaultComponent {}
