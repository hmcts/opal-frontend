import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FINES_PERMISSIONS } from '@constants/fines-permissions.constant';
import { AbstractFormParentBaseComponent } from '@hmcts/opal-frontend-common/components/abstract/abstract-form-parent-base';
import { GlobalStore } from '@hmcts/opal-frontend-common/stores/global';
import { IOpalFinesWriteOffCode } from '@services/fines/opal-fines-service/interfaces/opal-fines-write-off-code.interface';
import { OpalFines } from '@services/fines/opal-fines-service/opal-fines.service';
import { forkJoin, Observable } from 'rxjs';
import { RELEASE_1C_WRITE_OFF_FEATURE_FLAG } from '../../../constants/release-feature-flags.constant';
import { FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP } from '../../fines-acc-defendant-details/constants/fines-acc-defendant-account-tabs-cache-map.constant';
import { IOpalFinesAccountDefendantDetailsHeader } from '../../fines-acc-defendant-details/interfaces/fines-acc-defendant-details-header.interface';
import { FINES_ACC_WRITE_OFF_ROUTING_PATHS } from '../../routing/constants/fines-acc-write-off-routing-paths.constant';
import { FinesAccPayloadService } from '../../services/fines-acc-payload.service';
import { FinesAccountStore } from '../../stores/fines-acc.store';
import { getWriteOffEntryDecision } from '../fines-acc-write-off-entry-decision.utils';
import {
  getDefendantAccountRoute,
  getWriteOffImpositionsUrl,
  getWriteOffSelectImpositionsUrl,
} from '../fines-acc-write-off-navigation';
import { IFinesAccWriteOffAmountContext } from '../interfaces/fines-acc-write-off-amount-context.interface';
import { getOutstandingImpositionBalance } from '../utils/get-outstanding-imposition-balance.util';
import { FinesAccWriteOffAmountFormComponent } from './fines-acc-write-off-amount-form/fines-acc-write-off-amount-form.component';
import { TFinesAccWriteOffAmountFormData } from './types/fines-acc-write-off-amount-form-data.type';
import { mapWriteOffAmountFormData } from './utils/fines-acc-write-off-amount.utils';

type SubmissionPhase = 'ready' | 'posting' | 'refreshing' | 'review' | 'refreshFailed' | 'blocked' | 'committed';
type CatalogueState = 'loading' | 'ready' | 'empty' | 'failed';

@Component({
  selector: 'app-fines-acc-write-off-amount',
  imports: [FinesAccWriteOffAmountFormComponent, RouterLink],
  templateUrl: './fines-acc-write-off-amount.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesAccWriteOffAmountComponent extends AbstractFormParentBaseComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly writeOffRouter = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly api = inject(OpalFines);
  private readonly store = inject(FinesAccountStore);
  private readonly global = inject(GlobalStore);
  private readonly payloadService = inject(FinesAccPayloadService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly form = viewChild(FinesAccWriteOffAmountFormComponent);
  private readonly catalogue = this.route.snapshot.data['writeOffCodes'] as Observable<
    readonly IOpalFinesWriteOffCode[]
  >;
  private attempt: { version: string; unconfirmed: boolean } | null = null;

  protected readonly context = signal(this.route.snapshot.data['writeOffAmount'] as IFinesAccWriteOffAmountContext);
  protected readonly phase = signal<SubmissionPhase>('ready');
  protected readonly catalogueState = signal<CatalogueState>('loading');
  protected readonly codes = signal<readonly IOpalFinesWriteOffCode[]>([]);
  protected readonly notice = signal('');
  protected readonly returnFailed = signal(false);
  protected readonly title = this.route.snapshot.data['title'] as string;
  protected readonly caption = computed(() => {
    const { accountId, heading } = this.context();
    const account = this.payloadService.transformDefendantAccountHeaderForStore(accountId, heading);
    return `${account.account_number} - ${account.party_name}`;
  });
  protected readonly backUrl = computed(() => {
    const { accountId, type } = this.context();
    if (type === 'partial') return getWriteOffSelectImpositionsUrl(this.writeOffRouter, accountId);
    const { root, selectType } = FINES_ACC_WRITE_OFF_ROUTING_PATHS;
    return this.writeOffRouter.createUrlTree([...getDefendantAccountRoute(accountId), root, ...selectType.split('/')]);
  });

  private navigateToImpositions(): Promise<boolean> {
    return this.writeOffRouter.navigateByUrl(getWriteOffImpositionsUrl(this.writeOffRouter, this.context().accountId));
  }

  private async returnAfterCommit(): Promise<void> {
    this.returnFailed.set(false);
    try {
      if (!(await this.navigateToImpositions())) this.returnFailed.set(true);
    } catch {
      this.returnFailed.set(true);
    }
  }

  private handleResponse(response: HttpResponse<null>, version: string): void {
    if (!this.isCurrentAccount()) return;
    const committedVersion = response.headers.get('ETag');
    if (
      response.status !== 204 ||
      !committedVersion ||
      !/^"\d+"$/.test(committedVersion) ||
      !/^"\d+"$/.test(version) ||
      BigInt(committedVersion.slice(1, -1)) <= BigInt(version.slice(1, -1))
    ) {
      this.refresh({ version, unconfirmed: true });
      return;
    }

    this.phase.set('committed');
    this.form()?.reset();
    this.store.setAccountState({ ...this.store.getAccountState(), base_version: committedVersion });
    this.store.clearWriteOff();
    this.api.clearAccountDetailsCache();
    void this.returnAfterCommit();
  }

  private handleFailure(error: unknown, version: string): void {
    if (!this.isCurrentAccount()) return;
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    if (status === 409 || status === 408 || status === 0 || status >= 500) {
      this.refresh({ version, unconfirmed: status !== 409 });
    } else if (status === 401 || status === 403 || status === 404) {
      this.closeSubmission(
        'You can no longer write off this account. Return to Impositions to check the latest details.',
      );
    } else {
      this.phase.set('ready');
      this.notice.set(
        'The write-off could not be applied. Check the current balances and your details before trying again.',
      );
    }
  }

  private refresh(attempt: { version: string; unconfirmed: boolean }): void {
    this.attempt = attempt;
    this.phase.set('refreshing');
    this.notice.set('');
    const { accountId, rows } = this.context();
    this.api.clearCache(FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP.impositions);
    forkJoin({
      heading: this.api.getDefendantAccountHeadingData(accountId, this.http),
      tab: this.api.getDefendantAccountImpositionsTabData(accountId, this.http),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ heading, tab }) => {
          if (!this.isCurrentAccount()) return;
          if (heading.defendant_account_id !== String(accountId) || !tab.version || tab.version !== heading.version) {
            this.showRefreshFailure();
            return;
          }
          if (!this.isEligible(heading)) {
            this.closeSubmission(
              attempt.unconfirmed
                ? 'We could not confirm the write-off. Check Impositions and History & Notes for the outcome.'
                : 'You can no longer write off this account. Return to Impositions to check the latest details.',
            );
            return;
          }
          if (attempt.unconfirmed && tab.version !== attempt.version) {
            this.closeSubmission(
              'We could not confirm the write-off. Check Impositions and History & Notes for the outcome.',
            );
            return;
          }

          if (tab.version !== this.store.base_version()) {
            this.store.setAccountState({ ...this.store.getAccountState(), base_version: tab.version });
            this.store.setHasVersionMismatch(false);
          }

          const currentRows = tab.impositions.filter(
            (row) =>
              rows.some((selected) => selected.imposition_id === row.imposition_id) &&
              getOutstandingImpositionBalance(row) > 0,
          );
          if (currentRows.length !== rows.length) {
            this.closeSubmission(
              'One or more selected impositions can no longer be written off. Go back to update the selection.',
            );
            return;
          }

          this.context.set({ ...this.context(), heading, rows: currentRows, version: tab.version });
          this.phase.set('review');
          this.notice.set(
            attempt.unconfirmed
              ? 'We could not confirm the write-off. Check the latest impositions before trying again.'
              : 'The account has changed. Check the latest balances before trying again.',
          );
        },
        error: () => {
          if (this.isCurrentAccount()) this.showRefreshFailure();
        },
      });
  }

  private showRefreshFailure(): void {
    this.api.clearCache(FINES_ACC_DEFENDANT_ACCOUNT_TABS_CACHE_MAP.impositions);
    this.phase.set('refreshFailed');
    this.notice.set('The latest account details are unavailable. Retry the refresh before trying again.');
  }

  private closeSubmission(message: string): void {
    this.phase.set('blocked');
    this.notice.set(message);
  }

  private isCurrentAccount(): boolean {
    return this.store.account_id() === this.context().accountId;
  }

  private isEligible(heading: IOpalFinesAccountDefendantDetailsHeader): boolean {
    return (
      getWriteOffEntryDecision({
        heading,
        permissionId: FINES_PERMISSIONS['write-off'],
        releaseEnabled:
          (this.global.featureFlags() as Record<string, unknown>)[RELEASE_1C_WRITE_OFF_FEATURE_FLAG] === true,
        businessUnits: this.global.userState()?.business_unit_users,
      }) === 'allowed'
    );
  }

  protected retryCatalogue(): void {
    if (this.catalogueState() === 'ready' || this.catalogueState() === 'empty') return;
    this.catalogueState.set('loading');
    this.catalogue.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (codes) => {
        this.codes.set(codes);
        const hasChoices = codes.some(
          (code) =>
            (code.category === 'ADMIN' || code.category === 'JUDICIAL') &&
            code.write_off_code_id.trim() &&
            code.reason_description?.trim(),
        );
        this.catalogueState.set(hasChoices ? 'ready' : 'empty');
      },
      error: () => this.catalogueState.set('failed'),
    });
  }

  protected submit(formData: TFinesAccWriteOffAmountFormData): void {
    const context = this.context();
    if (this.phase() !== 'ready' || this.catalogueState() !== 'ready' || !this.isCurrentAccount()) return;
    if (!this.isEligible(context.heading)) {
      this.closeSubmission(
        'You can no longer write off this account. Return to Impositions to check the latest details.',
      );
      return;
    }

    const values = mapWriteOffAmountFormData(formData, context);
    if (
      !values ||
      !this.codes().some(
        (code) =>
          code.category === values.category &&
          code.write_off_code_id === values.reasonCode &&
          code.reason_description?.trim(),
      )
    )
      return;

    const payload = this.payloadService.buildWriteOffImpositionsPayload(values);
    this.phase.set('posting');
    this.notice.set('');
    this.api
      .writeOffImpositions(context.accountId, context.version, payload, this.http)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.handleResponse(response, context.version),
        error: (failure: unknown) => this.handleFailure(failure, context.version),
      });
  }

  protected retryRefresh(): void {
    if (this.phase() !== 'refreshFailed' || !this.attempt || !this.isCurrentAccount()) return;
    this.refresh(this.attempt);
  }

  protected confirmLatestBalances(): void {
    if (this.phase() !== 'review' || !this.isCurrentAccount() || !this.isEligible(this.context().heading)) return;
    this.phase.set('ready');
    this.notice.set('');
  }

  protected async cancel(): Promise<void> {
    if (this.phase() === 'posting' || !this.isCurrentAccount()) return;
    if (this.phase() === 'committed') {
      await this.returnAfterCommit();
      return;
    }
    if ((await this.navigateToImpositions()) && this.isCurrentAccount()) this.store.clearWriteOff();
  }

  public ngOnInit(): void {
    this.retryCatalogue();
  }

  public override canDeactivate(): boolean {
    if (this.isWriteOffPending()) return false;
    if (this.phase() === 'committed') return true;
    return super.canDeactivate() === true;
  }

  public isWriteOffPending(): boolean {
    return this.phase() === 'posting';
  }
}
