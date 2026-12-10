import { Injectable, ViewContainerRef } from '@angular/core';

/** Shares the shell's insertion point with routed pages, within one application instance. */
@Injectable()
export class PageBackLinkService {
  public viewContainerRef: ViewContainerRef | null = null;
}
