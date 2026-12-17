import { AfterViewInit, Component, ElementRef, ViewChild } from '@angular/core';
import { CourierInboxComponent, type CourierInboxElement } from '@trycourier/courier-angular';

@Component({
  selector: 'app-element-ref',
  standalone: true,
  imports: [CourierInboxComponent],
  template: `
    <courier-inbox #inbox />
  `,
})
export class ElementRefComponent implements AfterViewInit {
  // The component's host element is the <courier-inbox> element itself, so you can
  // call its methods. Here it hides the built-in header as soon as the inbox renders.
  @ViewChild('inbox', { read: ElementRef }) inbox?: ElementRef<CourierInboxElement>;

  ngAfterViewInit(): void {
    this.inbox?.nativeElement.removeHeader();
  }
}
