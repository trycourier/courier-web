import { Component } from '@angular/core';
import { CourierInboxPopupMenuComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-custom-menu-button',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  template: `
    <courier-inbox-popup-menu>
      <ng-template #menuButton let-props>
        <button
          type="button"
          style="display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px;
                 border: 1px solid rgb(127 127 127 / 0.35); border-radius: 999px;
                 background: transparent; color: inherit; font: inherit; font-size: 14px; cursor: pointer"
        >
          Notifications
          @if (props?.totalUnreadCount > 0) {
            <span
              style="min-width: 20px; padding: 1px 6px; border-radius: 999px; background: #4f46e5;
                     color: #fff; font-size: 12px; font-weight: 600"
            >{{ props.totalUnreadCount }}</span>
          }
        </button>
      </ng-template>
    </courier-inbox-popup-menu>
  `,
})
export class CustomMenuButtonComponent {}
