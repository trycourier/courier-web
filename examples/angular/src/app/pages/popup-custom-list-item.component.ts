import { Component, inject } from '@angular/core';
import { CourierInboxPopupMenuComponent, CourierService } from '@trycourier/courier-angular';

@Component({
  selector: 'app-popup-custom-list-item',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  template: `
    <courier-inbox-popup-menu>
      <!-- Your row replaces the built-in one, so wire up its behavior yourself:
           here a click marks the message read. -->
      <ng-template #listItem let-props>
        <button
          type="button"
          (click)="courier.readMessage(props.message)"
          style="display: block; width: 100%; padding: 12px 16px; border: 0;
                 border-bottom: 1px solid rgb(127 127 127 / 0.15); background: transparent;
                 color: inherit; font: inherit; text-align: left; cursor: pointer"
          [style.border-left]="'3px solid ' + (props.message.read ? 'transparent' : '#4f46e5')"
        >
          <strong style="display: block; font-size: 14px" [style.font-weight]="props.message.read ? 500 : 600">
            {{ props.message.title }}
          </strong>
          <span style="display: block; margin-top: 2px; opacity: 0.7; font-size: 13px">
            {{ props.message.preview ?? props.message.body }}
          </span>
        </button>
      </ng-template>
    </courier-inbox-popup-menu>
  `,
})
export class PopupCustomListItemComponent {
  readonly courier = inject(CourierService);
}
