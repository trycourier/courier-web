import { Component } from '@angular/core';
import { CourierInboxPopupMenuComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-alignment',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  template: `
    <div style="display: flex; justify-content: center; padding: 24px 0 480px">
      <!-- popupAlignment: top-, center-, or bottom- followed by left, center, or right.
           top and right offset the popup from its button. -->
      <courier-inbox-popup-menu
        popupAlignment="top-right"
        popupWidth="340px"
        popupHeight="400px"
        top="44px"
        right="44px"
      />
    </div>
  `,
})
export class AlignmentComponent {}
