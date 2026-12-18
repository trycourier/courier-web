import { Component } from '@angular/core';
import { CourierPreferencesComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-preferences-default',
  standalone: true,
  imports: [CourierPreferencesComponent],
  template: `
    <!-- Shows the topics and channels set up in your workspace's preferences. -->
    <courier-preferences />
  `,
})
export class PreferencesDefaultComponent {}
