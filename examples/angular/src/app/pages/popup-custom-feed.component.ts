import { Component } from '@angular/core';
import { CourierInboxPopupMenuComponent, type CourierInboxFeed } from '@trycourier/courier-angular';

const feeds: CourierInboxFeed[] = [
  {
    feedId: 'all',
    title: 'All',
    tabs: [
      {
        datasetId: 'all',
        title: 'All',
        filter: {}
      }
    ]
  },
  {
    feedId: 'jobs',
    title: 'Jobs',
    tabs: [
      {
        datasetId: 'jobs',
        title: 'Jobs',
        filter: { tags: ['job'] }
      }
    ]
  },
  {
    feedId: 'my-posts',
    title: 'My Posts',
    tabs: [
      {
        datasetId: 'all-my-posts',
        title: 'All',
        filter: { tags: ['my_post'] }
      },
      {
        datasetId: 'comments',
        title: 'Comments',
        filter: { tags: ['comment'] }
      },
      {
        datasetId: 'reactions',
        title: 'Reactions',
        filter: { tags: ['reaction'] }
      },
      {
        datasetId: 'reposts',
        title: 'Reposts',
        filter: { tags: ['repost'] }
      }
    ]
  },
  {
    feedId: 'mentions',
    title: 'Mentions',
    tabs: [
      {
        datasetId: 'mentions',
        title: 'Mentions',
        filter: { tags: ['mention'] }
      }
    ]
  }
];

@Component({
  selector: 'app-popup-custom-feed',
  standalone: true,
  imports: [CourierInboxPopupMenuComponent],
  template: `
    <courier-inbox-popup-menu [feeds]="feeds" />
  `,
})
export class PopupCustomFeedComponent {
  readonly feeds = feeds;
}
