import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, filter, map } from 'rxjs';
import {
  CourierService,
  defaultFeeds,
  type CourierInboxState,
  type CourierUserPreferencesTopic,
} from '@trycourier/courier-angular';

// A topic the user hasn't changed reports UNKNOWN. Show its default instead, the
// same way the preferences component does.
const statusLabels: Record<string, string> = { OPTED_IN: 'on', OPTED_OUT: 'off', REQUIRED: 'required' };
const statusLabel = (topic: CourierUserPreferencesTopic) =>
  statusLabels[topic.status === 'UNKNOWN' ? topic.defaultStatus : topic.status] ?? 'not set';

// Your own UI on top of Courier's data: no inbox or preferences component.
@Component({
  selector: 'app-hooks',
  standalone: true,
  template: `
    <div style="display: grid; gap: 24px; max-width: 560px; font-size: 14px">
      <section>
        <h2 style="font-size: 16px">Messages · {{ inbox().totalUnreadCount ?? 0 }} unread</h2>
        @if (inbox().error; as error) {
          <p style="color: #dc2626">{{ error.message }}</p>
        }
        <ul style="margin: 0; padding: 0; list-style: none">
          @for (message of messages()?.messages ?? []; track message.messageId) {
            <li
              style="padding: 10px 0; border-bottom: 1px solid rgb(127 127 127 / 0.15)"
              [style.font-weight]="message.read ? 400 : 600"
            >
              {{ message.title }}
              @if (!message.read) {
                <button type="button" style="margin-left: 12px" (click)="courier.readMessage(message)">Mark read</button>
              }
            </li>
          }
        </ul>
        @if (messages()?.canPaginate) {
          <button type="button" style="margin-top: 12px" (click)="loadMore()">Load more</button>
        }
      </section>

      <section>
        <h2 style="font-size: 16px">Preferences</h2>
        @if (preferencesError(); as error) {
          <p style="color: #dc2626">{{ error }}</p>
        }
        <ul style="margin: 0; padding-left: 18px">
          @for (topic of topics(); track topic.topicId) {
            <li>{{ topic.topicName }}: {{ statusLabel(topic) }}</li>
          }
        </ul>
      </section>
    </div>
  `,
})
export class HooksComponent {
  readonly courier = inject(CourierService);
  readonly inbox = toSignal(this.courier.inbox$, { requireSync: true });
  // Undefined until the feed loads.
  readonly messages = computed((): CourierInboxState['feeds'][string] | undefined => this.inbox().feeds['all_messages']);
  readonly topics = signal<CourierUserPreferencesTopic[]>([]);
  readonly preferencesError = signal<string | undefined>(undefined);
  readonly statusLabel = statusLabel;

  constructor() {
    // Wait for sign-in, then load once per signed-in user.
    this.courier.auth$
      .pipe(
        map(auth => auth.userId),
        distinctUntilChanged(),
        filter(Boolean),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.load());
  }

  private load(): void {
    this.courier.registerFeeds(defaultFeeds());
    this.courier.listenForUpdates().then(() => this.courier.load());

    this.courier
      .getUserPreferences()
      .then(result => this.topics.set(result.items))
      .catch((error: Error) => this.preferencesError.set(error.message));
  }

  loadMore(): void {
    this.courier.fetchNextPageOfMessages({ datasetId: 'all_messages' });
  }
}
