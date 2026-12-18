import { Component } from '@angular/core';
import { CourierInboxPopupMenuComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-inbox-popup-menu-default',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  template: `
    <courier-inbox-popup-menu />
  `,
})
export class InboxPopupMenuDefaultComponent {}
