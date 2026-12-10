import { Directive, EmbeddedViewRef, inject, OnDestroy, OnInit, TemplateRef, ViewContainerRef } from '@angular/core';
import { PageBackLinkService } from './page-back-link.service';

/** Renders a page-owned Back-link template in the shell, preserving its bindings and injector. */
@Directive({
  selector: '[appPageBackLink]',
})
export class PageBackLinkDirective implements OnInit, OnDestroy {
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly localContainer = inject(ViewContainerRef);
  private readonly backLinkService = inject(PageBackLinkService, { optional: true });
  private view?: EmbeddedViewRef<unknown>;

  public ngOnInit(): void {
    // Standalone consumers without an application shell render at the declaration site.
    const container = this.backLinkService?.viewContainerRef ?? this.localContainer;
    this.view = container.createEmbeddedView(this.template);
    // The shell outlet precedes the routed page and has already been checked on initial navigation.
    this.view.detectChanges();
  }

  public ngOnDestroy(): void {
    // The view lives in the shell container, so release it when its declaring page/condition is destroyed.
    this.view?.destroy();
  }
}
