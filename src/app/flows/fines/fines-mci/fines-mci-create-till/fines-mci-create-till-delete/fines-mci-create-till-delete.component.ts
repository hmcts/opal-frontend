import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FINES_ROUTING_PATHS } from '@app/flows/fines/routing/constants/fines-routing-paths.constant';
import { FINES_MCI_ROUTING_PATHS } from '../../routing/constants/fines-mci-routing-paths.constant';
import { FinesMciStore } from '../../stores/fines-mci.store';

@Component({
  selector: 'app-fines-mci-create-till-delete',
  template: `
    <div class="govuk-grid-column-two-thirds" id="fines-mci-delete-till-confirmation">
      <h1 class="govuk-heading-l">Are you sure you want to delete this till?</h1>
      <p class="govuk-body">You will lose any payments you have added and will need to start again.</p>
      @if (deleteFailed()) {
        <p class="govuk-error-message" role="alert">The till could not be deleted. Try again.</p>
      }
      <div class="govuk-button-group">
        <button
          type="button"
          class="govuk-button govuk-button--warning"
          id="fines-mci-confirm-delete-till"
          [disabled]="deleting()"
          (click)="deleteTill()"
        >
          Yes – delete till
        </button>
        <a class="govuk-link" id="fines-mci-keep-till" href="#" (click)="$event.preventDefault(); back()"
          >No – go back</a
        >
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesMciCreateTillDeleteComponent implements OnDestroy {
  private allowIntendedNavigation = false;
  private readonly router = inject(Router);
  private readonly store = inject(FinesMciStore);
  private readonly basePath = ['/', FINES_ROUTING_PATHS.root, FINES_MCI_ROUTING_PATHS.root];
  protected readonly deleteFailed = signal(false);
  protected readonly deleting = signal(false);

  /** Returns to the draft till without deleting its payments. */
  protected back(): void {
    this.allowIntendedNavigation = true;
    void this.router
      .navigate([
        ...this.basePath,
        FINES_MCI_ROUTING_PATHS.children.create,
        FINES_MCI_ROUTING_PATHS.children.till,
        FINES_MCI_ROUTING_PATHS.children.details,
      ])
      .catch(() => false)
      .finally(() => {
        this.allowIntendedNavigation = false;
      });
  }

  /** Clears the draft only after navigation back to Manual cash input succeeds. */
  protected async deleteTill(): Promise<void> {
    if (this.deleting()) return;
    this.deleting.set(true);
    this.deleteFailed.set(false);
    const destination = [...this.basePath, FINES_MCI_ROUTING_PATHS.children.createAllocate];
    let navigated: boolean;
    this.allowIntendedNavigation = true;
    try {
      navigated = await this.router.navigate(destination);
    } catch {
      this.deleteFailed.set(true);
      return;
    } finally {
      this.allowIntendedNavigation = false;
      this.deleting.set(false);
    }
    const destinationUrl = this.router.serializeUrl(this.router.createUrlTree(destination));
    if (navigated && this.router.url.split(/[?#]/)[0] === destinationUrl) this.store.reset();
    else if (!navigated) this.deleteFailed.set(true);
  }

  /** Warns before an unintended in-app route change. */
  public canDeactivate(): boolean {
    return this.allowIntendedNavigation;
  }

  /** Discards the in-memory draft after an accepted route change outside this journey. */
  public ngOnDestroy(): void {
    if (!this.allowIntendedNavigation) this.store.reset();
  }

  /** Warns before a browser leave while the till and its payments are in memory. */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return false;
  }
}

/** Compatibility name for the unchanged Cypress component setup import. */
export { FinesMciCreateTillDeleteComponent as FinesMciCreateTillCancelComponent };
