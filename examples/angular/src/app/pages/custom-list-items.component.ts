import { Component, inject } from '@angular/core';
import { CourierInboxComponent, CourierService } from '@trycourier/courier-angular';

@Component({
  selector: 'app-custom-list-items',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <courier-inbox>
      <!-- Your row replaces the built-in one, so wire up its behavior yourself:
           here a click marks the message read. -->
      <ng-template #listItem let-props>
        <button
          type="button"
          (click)="courier.readMessage(props.message)"
          style="display: flex; gap: 12px; width: 100%; padding: 14px 16px; border: 0;
                 border-bottom: 1px solid rgb(127 127 127 / 0.15); color: inherit; font: inherit;
                 text-align: left; cursor: pointer"
          [style.background]="props.message.read ? 'transparent' : 'rgb(99 102 241 / 0.08)'"
        >
          <span
            [attr.aria-label]="props.message.read ? null : 'Unread'"
            style="flex: none; width: 8px; height: 8px; margin-top: 6px; border-radius: 50%"
            [style.background]="props.message.read ? 'transparent' : '#4f46e5'"
          ></span>
          <span style="flex: 1; min-width: 0">
            <strong style="display: block; font-size: 14px" [style.font-weight]="props.message.read ? 500 : 600">
              {{ props.message.title }}
            </strong>
            <span style="display: block; margin-top: 2px; opacity: 0.7; font-size: 13px">
              {{ props.message.preview ?? props.message.body }}
            </span>
          </span>
          @if (props.message.created) {
            <time [attr.datetime]="props.message.created" style="flex: none; color: #a1a1aa; font-size: 12px">
              {{ toDate(props.message.created) }}
            </time>
          }
        </button>
      </ng-template>
    </courier-inbox>
  `,
})
export class CustomListItemsComponent {
  readonly courier = inject(CourierService);

  toDate(created: string): string {
    return new Date(created).toLocaleDateString();
  }
}
