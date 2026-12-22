import { ChangeDetectionStrategy, Component, HostListener, OnDestroy, ViewChild, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { activeRoutedFormHasUnsavedChanges } from '../utils/active-routed-form-unsaved.utils';
import { FinesFpuStore } from './stores/fines-fpu.store';

@Component({
  selector: 'app-fines-fpu',
  imports: [RouterOutlet],
  templateUrl: './fines-fpu.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesFpuComponent implements OnDestroy {
  @ViewChild(RouterOutlet) private readonly routerOutlet?: RouterOutlet;
  private readonly finesFpuStore = inject(FinesFpuStore);
  private readonly opalFines = inject(OpalFines);

  /**
   * Checks the active form and the journey store before a browser refresh or tab close.
   *
   * @returns Whether the journey has no unsaved changes.
   */
  @HostListener('window:beforeunload')
  public handleBeforeUnload(): boolean {
    return !(activeRoutedFormHasUnsavedChanges(this.routerOutlet) || this.finesFpuStore.unsavedChanges());
  }

  /**
   * Supplies the journey's unsaved state to the route leave guard.
   *
   * @returns Whether navigation can proceed without confirmation.
   */
  public canDeactivate(): boolean {
    return !this.finesFpuStore.unsavedChanges();
  }

  /** Clears journey state and cached draft accounts so the next visit resolves current data. */
  public ngOnDestroy(): void {
    this.finesFpuStore.resetFinesFpuState();
    this.opalFines.clearDraftAccountsCache();
  }
}
