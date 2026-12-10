import { ChangeDetectionStrategy, Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter, Router, RouterLink } from '@angular/router';
import { GovukBackLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-back-link';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { beforeEach, describe, expect, it } from 'vitest';
import { AppComponent } from '../../app.component';
import { RELEASE_1A_1_2_FEATURE_FLAG } from '../../flows/fines/constants/release-feature-flags.constant';
import { FinesReportsCreateComponent } from '../../flows/fines/fines-reports/fines-reports-create/fines-reports-create.component';
import { FinesReportsReportSummaryComponent } from '../../flows/fines/fines-reports/fines-reports-report-summary/fines-reports-report-summary.component';
import { PageBackLinkDirective } from './page-back-link.directive';
import { PageBackLinkService } from './page-back-link.service';

@Component({
  imports: [PageBackLinkDirective, GovukBackLinkComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (showBack()) {
      <ng-template appPageBackLink>
        <div [hidden]="busy()">
          <opal-lib-govuk-back-link (clickEvent)="goBack()" />
        </div>
      </ng-template>
    }
    <h1>Current page</h1>
  `,
})
class BackLinkPageComponent {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  public readonly showBack = signal(true);
  public readonly busy = signal(false);
  public allowLeave = true;
  public backClicks = 0;

  public goBack(): void {
    this.backClicks++;
    void this.router.navigate(['../previous'], { relativeTo: this.route });
  }
}

@Component({
  imports: [PageBackLinkDirective, RouterLink],
  template: `
    <ng-template appPageBackLink>
      <a class="govuk-back-link" routerLink="../previous" fragment="saved">Back</a>
    </ng-template>
    <h1>Native link page</h1>
  `,
})
class NativeBackLinkPageComponent {}

@Component({ template: '<h1>Previous page</h1>' })
class PreviousPageComponent {}

describe('Page Back links in the application shell', () => {
  let fixture: ComponentFixture<AppComponent>;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        // Avoid browser integrations and verify that the outlet also renders on the server path.
        { provide: PLATFORM_ID, useValue: 'server' },
        provideRouter([
          {
            path: 'journey',
            children: [
              {
                path: 'current',
                component: BackLinkPageComponent,
                canDeactivate: [(page: BackLinkPageComponent) => page.allowLeave],
              },
              { path: 'native', component: NativeBackLinkPageComponent },
              { path: 'previous', component: PreviousPageComponent },
              { path: 'report-create', component: FinesReportsCreateComponent },
              { path: 'report-summary', component: FinesReportsReportSummaryComponent },
            ],
          },
        ]),
      ],
    });
    TestBed.inject(GlobalStore).setFeatureFlags({ [RELEASE_1A_1_2_FEATURE_FLAG]: true });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(AppComponent);
  });

  const navigate = async (url = '/journey/current'): Promise<void> => {
    fixture.detectChanges();
    await router.navigateByUrl(url);
    await fixture.whenStable();
    fixture.detectChanges();
    fixture.checkNoChanges();
  };

  const getBackLink = (): HTMLAnchorElement => fixture.nativeElement.querySelector('a.govuk-back-link');
  const getPage = (): BackLinkPageComponent =>
    fixture.debugElement.query(By.directive(BackLinkPageComponent)).componentInstance;

  it('renders a single Back link after the header and before main on direct navigation', async () => {
    await navigate();
    const root = fixture.nativeElement as HTMLElement;
    const back = getBackLink();
    const main = root.querySelector('main')!;
    const header = root.querySelector('header')!;

    expect(root.querySelectorAll('a.govuk-back-link')).toHaveLength(1);
    expect(root.querySelectorAll('main')).toHaveLength(1);
    expect(main.contains(back)).toBe(false);
    expect(header.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(back.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(root.querySelector('.govuk-width-container')!.contains(back)).toBe(true);
    expect(main.querySelector('h1')?.textContent).toBe('Current page');
    expect(root.querySelector('.govuk-skip-link')?.getAttribute('href')).toContain('#main-content');
    expect(main.id).toBe('main-content');
  });

  it('keeps the page handler and removes the Back link when navigating to a page without one', async () => {
    await navigate();
    const page = getPage();
    getBackLink().click();
    await fixture.whenStable();

    expect(page.backClicks).toBe(1);
    expect(router.url).toBe('/journey/previous');
    expect(getBackLink()).toBeNull();
    expect(fixture.nativeElement.querySelector('main h1').textContent).toBe('Previous page');
  });

  it('retains the same usable Back link when the leave guard cancels navigation', async () => {
    await navigate();
    const page = getPage();
    page.allowLeave = false;
    const back = getBackLink();
    back.click();
    await fixture.whenStable();

    expect(page.backClicks).toBe(1);
    expect(router.url).toBe('/journey/current');
    expect(getBackLink()).toBe(back);
    expect(fixture.nativeElement.querySelectorAll('a.govuk-back-link')).toHaveLength(1);

    page.allowLeave = true;
    back.click();
    await fixture.whenStable();
    expect(page.backClicks).toBe(2);
    expect(router.url).toBe('/journey/previous');
    expect(getBackLink()).toBeNull();
  });

  it('updates visibility and removes conditional Back links as the page state changes', async () => {
    await navigate();
    const page = getPage();
    page.busy.set(true);
    fixture.detectChanges();
    expect(getBackLink().closest('[hidden]')).not.toBeNull();

    page.busy.set(false);
    fixture.detectChanges();
    expect(getBackLink().closest('[hidden]')).toBeNull();

    page.showBack.set(false);
    fixture.detectChanges();
    expect(getBackLink()).toBeNull();

    page.showBack.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('a.govuk-back-link')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('main a.govuk-back-link')).toBeNull();
    fixture.checkNoChanges();
  });

  it('replaces Back links between pages and preserves relative router links and fragments', async () => {
    await navigate();
    const previousBack = getBackLink();
    await navigate('/journey/native');
    const back = getBackLink();
    expect(back).not.toBe(previousBack);
    expect(fixture.nativeElement.querySelectorAll('a.govuk-back-link')).toHaveLength(1);
    expect(back.getAttribute('href')).toBe('/journey/previous#saved');
    expect(back.closest('main')).toBeNull();

    back.click();
    await fixture.whenStable();
    expect(router.url).toBe('/journey/previous#saved');
    expect(getBackLink()).toBeNull();
  });

  it('does not share the outlet between application instances', async () => {
    await navigate();
    const secondFixture = TestBed.createComponent(AppComponent);
    secondFixture.detectChanges();
    expect(secondFixture.debugElement.injector.get(PageBackLinkService)).not.toBe(
      fixture.debugElement.injector.get(PageBackLinkService),
    );
    expect(secondFixture.nativeElement.querySelector('a.govuk-back-link')).not.toBe(getBackLink());
    secondFixture.destroy();
    expect(getBackLink()).not.toBeNull();
  });

  it.each(['report-create', 'report-summary'])(
    'leaves the trailing Back to reports link inside main on %s',
    async (path) => {
      await navigate();
      await navigate(`/journey/${path}`);
      const main = fixture.nativeElement.querySelector('main') as HTMLElement;
      const back = getBackLink();
      expect(back.textContent).toBe('Back to reports');
      expect(main.contains(back)).toBe(true);
      expect(fixture.nativeElement.querySelector('#page-back-link a')).toBeNull();
      expect(fixture.nativeElement.querySelectorAll('a.govuk-back-link')).toHaveLength(1);
    },
  );
});

describe('Page Back links without an application shell', () => {
  it('renders locally for standalone consumers and releases the view on destruction', () => {
    TestBed.configureTestingModule({ imports: [BackLinkPageComponent], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(BackLinkPageComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('a.govuk-back-link')?.textContent).toBe('Back');
    fixture.destroy();
    expect(root.querySelector('a.govuk-back-link')).toBeNull();
  });
});
