import { Directive, inject, ViewContainerRef } from '@angular/core';
import { PageBackLinkService } from './page-back-link.service';

/** Marks the shell's Back-link insertion point before main. */
@Directive({
  selector: '[appPageBackLinkOutlet]',
})
export class PageBackLinkOutletDirective {
  constructor() {
    inject(PageBackLinkService).viewContainerRef = inject(ViewContainerRef);
  }
}
