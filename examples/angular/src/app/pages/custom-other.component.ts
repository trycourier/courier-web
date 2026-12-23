import { Component } from '@angular/core';
import { CourierInboxPopupMenuComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-custom-other',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  styles: `
    .state {
      padding: 40px 24px;
      text-align: center;
      opacity: 0.8;
      font-size: 14px;
    }
  `,
  template: `
    <courier-inbox-popup-menu>
      <ng-template #loadingState>
        <div class="state">Loading your messages…</div>
      </ng-template>

      <ng-template #emptyState>
        <div class="state">
          <strong style="display: block">You’re all caught up</strong>
          New messages will show up here.
        </div>
      </ng-template>

      <ng-template #errorState let-props>
        <div class="state">
          <strong style="display: block; color: #dc2626">Couldn’t load messages</strong>
          {{ props?.error?.message }}
        </div>
      </ng-template>

      <!-- Shown at the bottom of the list while the next page loads. -->
      <ng-template #paginationItem>
        <div class="state" style="padding: 16px">Loading more…</div>
      </ng-template>
    </courier-inbox-popup-menu>
  `,
})
export class CustomOtherComponent {}
