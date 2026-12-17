import { Component, ElementRef, ViewChild } from '@angular/core';
import {
  CourierInboxComponent,
  type CourierInboxElement,
  type CourierInboxFeed,
  type CourierInboxHeaderFactoryProps,
} from '@trycourier/courier-angular';

type HeaderFeed = CourierInboxHeaderFactoryProps['feeds'][number];

const feeds: CourierInboxFeed[] = [
  { feedId: 'inbox', title: 'Inbox', tabs: [{ datasetId: 'inbox', title: 'Inbox', filter: {} }] },
  { feedId: 'archive', title: 'Archive', tabs: [{ datasetId: 'archive', title: 'Archive', filter: { archived: true } }] },
];

@Component({
  selector: 'app-custom-header',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <courier-inbox #inbox [feeds]="feeds">
      <!-- Your header gets every feed, with its tabs, unread counts, and which one is
           selected. Switch feeds through the inbox element. -->
      <ng-template #header let-props>
        <div style="display: flex; gap: 4px; padding: 12px; border-bottom: 1px solid rgb(127 127 127 / 0.25)">
          @for (feed of props?.feeds ?? []; track feed.feedId) {
            <button
              type="button"
              [attr.aria-pressed]="feed.isSelected"
              (click)="selectFeed(feed.feedId)"
              style="padding: 6px 12px; border: 0; border-radius: 6px; color: inherit; font: inherit;
                     font-size: 14px; cursor: pointer"
              [style.background]="feed.isSelected ? 'rgb(99 102 241 / 0.15)' : 'transparent'"
              [style.font-weight]="feed.isSelected ? 600 : 400"
            >
              {{ label(feed) }}
            </button>
          }
        </div>
      </ng-template>
    </courier-inbox>
  `,
})
export class CustomHeaderComponent {
  readonly feeds = feeds;

  @ViewChild('inbox', { read: ElementRef }) inbox?: ElementRef<CourierInboxElement>;

  selectFeed(feedId: string): void {
    this.inbox?.nativeElement.selectFeed(feedId);
  }

  label(feed: HeaderFeed): string {
    const unread = feed.tabs.reduce((sum, tab) => sum + tab.unreadCount, 0);
    return unread > 0 ? `${feed.title} (${unread})` : feed.title;
  }
}
