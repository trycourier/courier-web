import { Component } from '@angular/core';
import { marked } from 'marked';
import { CourierInboxComponent } from '@trycourier/courier-angular';

@Component({
  selector: 'app-markdown-list-item',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <courier-inbox>
      <ng-template #listItem let-props>
        <div style="padding: 14px 16px; border-bottom: 1px solid rgb(127 127 127 / 0.15); font-size: 14px">
          <strong>{{ props.message.title }}</strong>
          <!-- Treat message content as untrusted. Angular sanitizes [innerHTML], so
               scripts, event handlers, and javascript: links never reach the page. -->
          <div [innerHTML]="toHtml(props.message.preview)"></div>
        </div>
      </ng-template>
    </courier-inbox>
  `,
})
export class MarkdownListItemComponent {
  toHtml(markdown: string | undefined): string {
    return marked.parse(markdown ?? '', { async: false });
  }
}
