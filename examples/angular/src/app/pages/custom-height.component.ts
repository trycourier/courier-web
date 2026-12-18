import { Component } from '@angular/core';
import { CourierInboxComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-custom-height',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <!-- Any CSS height. Messages past it scroll inside the inbox. -->
    <courier-inbox height="50vh" />
  `,
})
export class CustomHeightComponent {}
