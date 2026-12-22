import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { GovukCancelLinkComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-cancel-link';
import { GovukErrorSummaryComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-error-summary';
import { GovukPanelComponent } from '@hmcts/opal-frontend-common/components/govuk/govuk-panel';
import { HodLoadingSpinnerComponent } from '@hmcts/opal-frontend-common/components/hod/hod-loading-spinner';
import { MojMultiFileUploadComponent } from '@hmcts/opal-frontend-common/components/moj/moj-multi-file-upload';
import { MojMultiFileUploadInputComponent } from '@hmcts/opal-frontend-common/components/moj/moj-multi-file-upload/moj-multi-file-upload-input';
import { FileService } from '@hmcts/opal-frontend-common/services/file-service';
import { finalize, from, Observable, of, switchMap } from 'rxjs';
import { FINES_DASHBOARD_ROUTING_PATHS } from '../constants/fines-dashboard-routing-paths.constant';
import { FINES_ROUTING_PATHS } from '../routing/constants/fines-routing-paths.constant';

const MAX_FILE_SIZE = 1024 * 1024;
const FILE_TOO_LARGE = 'The selected file must be 1 MB or smaller';
const SELECT_ONE_FILE = 'Select a single CSV file';
const UPLOAD_FAILED = 'The file could not be uploaded. Try again.';
const FILE_REJECTED = 'The role mapping file could not be accepted. Check the contents and try again.';
const INVALID_EMAILS = 'Correct the invalid email addresses in the CSV and upload the file again.';
const CSV_HEADERS = ['email_address', 'business_unit_id', 'role_id'];

interface RoleMappingUploadResult {
  validUsers: unknown[];
  invalidEmails: string[];
}

@Component({
  selector: 'app-fines-role-mapping-upload',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    GovukCancelLinkComponent,
    GovukErrorSummaryComponent,
    GovukPanelComponent,
    HodLoadingSpinnerComponent,
    MojMultiFileUploadComponent,
    MojMultiFileUploadInputComponent,
  ],
  templateUrl: './fines-role-mapping-upload.component.html',
  styles: [
    '.role-mapping-invalid-emails { overflow-wrap: anywhere; }',
    '#role-mapping-invalid-emails { color: var(--govuk-error-colour, #ca3535); }',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FinesRoleMappingUploadComponent {
  private readonly http = inject(HttpClient);
  private readonly fileService = inject(FileService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly errorSummary = viewChild<unknown, ElementRef<HTMLElement>>('errorSummary', { read: ElementRef });
  private readonly uploadHeading = viewChild<ElementRef<HTMLElement>>('uploadHeading');
  private readonly confirmation = viewChild<unknown, ElementRef<HTMLElement>>('confirmation', { read: ElementRef });
  protected readonly fileInput = viewChild(MojMultiFileUploadInputComponent);

  protected readonly acceptedTypes = ['.csv'];
  protected readonly maxFilesError = SELECT_ONE_FILE;
  protected readonly fileInputId = 'role_mapping_file';
  protected readonly form = new FormGroup({
    role_mapping_file: new FormControl<readonly File[]>([], { nonNullable: true }),
  });
  protected readonly fileControl = this.form.controls.role_mapping_file;
  protected readonly uploading = signal(false);
  protected readonly uploadedFileName = signal<string | null>(null);
  protected readonly invalidEmails = signal<string[]>([]);
  protected readonly errors = signal<string[]>([]);
  protected readonly summaryErrors = computed(() =>
    this.errors().map((message) => ({ fieldId: this.fileInputId, message })),
  );
  protected readonly administrationPath = [
    '/',
    FINES_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.root,
    FINES_DASHBOARD_ROUTING_PATHS.children.administration,
  ];

  /** Checks the CSV before submission and encodes it as the UTF-8 file part expected by fines-service. */
  private async prepareFile(file: File): Promise<Blob | string> {
    if (!this.fileService.hasFileExtension(file.name, 'csv')) {
      return 'The selected file must be a CSV';
    }
    if (!this.fileService.isFileWithinSizeLimit(file, MAX_FILE_SIZE)) {
      return FILE_TOO_LARGE;
    }

    let text: string;
    try {
      // Decoding also removes a UTF-8 BOM that would otherwise become part of the first column name.
      text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      return 'The selected file could not be read as UTF-8 CSV';
    }
    if (!text.trim()) {
      return 'The selected file is empty';
    }

    const [header, ...rows] = text.split(/\r\n|\n|\r/);
    const columns = header.split(',');
    if (
      columns.length !== CSV_HEADERS.length ||
      !CSV_HEADERS.every((name, index) => columns[index] === name || columns[index] === `"${name}"`)
    ) {
      return `The CSV must have these column headers in this order: ${CSV_HEADERS.join(', ')}`;
    }
    if (!rows.some((row) => row.trim())) {
      return 'The selected file must contain at least one role mapping';
    }

    return this.fileService.createBlob(text, 'text/csv; charset=utf-8');
  }

  private sendFile(file: Blob, fileName: string): Observable<HttpResponse<RoleMappingUploadResult>> {
    const body = new FormData();
    body.append('file', file, fileName);
    return this.http.post<RoleMappingUploadResult>('/opal-fines-service/users/role-mapping/upload', body, {
      observe: 'response',
    });
  }

  private handleUploadResponse({ status, body }: HttpResponse<RoleMappingUploadResult>, fileName: string): void {
    if (status !== 204) {
      if (status !== 200 || !Array.isArray(body?.validUsers) || !Array.isArray(body.invalidEmails)) {
        this.showError(UPLOAD_FAILED);
        return;
      }

      if (body.invalidEmails.length) {
        this.invalidEmails.set(body.invalidEmails);
        this.showError(INVALID_EMAILS);
        return;
      }

      if (!body.validUsers.length) {
        this.showError(FILE_REJECTED);
        return;
      }
    }

    this.uploadedFileName.set(fileName);
    afterNextRender(() => this.confirmation()?.nativeElement.focus(), { injector: this.injector });
  }

  private getUploadError(error: unknown): string {
    switch (error instanceof HttpErrorResponse ? error.status : 0) {
      case 400:
      case 415:
      case 422:
        return FILE_REJECTED;
      case 401:
        return 'Your session has expired. Sign in again to upload the file.';
      case 403:
        return 'You do not have permission to upload the file.';
      case 413:
        return FILE_TOO_LARGE;
      default:
        return UPLOAD_FAILED;
    }
  }

  private showError(message: string): void {
    this.errors.set([message]);
    afterNextRender(
      () => this.errorSummary()?.nativeElement.querySelector<HTMLElement>('.govuk-error-summary')?.focus(),
      { injector: this.injector },
    );
  }

  protected cancel(): void {
    void this.router.navigate(this.administrationPath);
  }

  protected clearUploadFeedback(): void {
    this.errors.set([]);
    this.invalidEmails.set([]);
  }

  protected upload(): void {
    if (this.uploading() || this.uploadedFileName()) {
      return;
    }

    const [file] = this.fileControl.value;
    if (this.fileControl.hasError('maxFiles') || this.fileControl.value.length > 1) {
      this.showError(SELECT_ONE_FILE);
      return;
    }
    if (!file) {
      this.showError('Select a CSV file');
      return;
    }

    this.clearUploadFeedback();
    this.uploading.set(true);
    afterNextRender(() => this.uploadHeading()?.nativeElement.focus(), { injector: this.injector });

    from(this.prepareFile(file))
      .pipe(
        switchMap((result) => (typeof result === 'string' ? of(result) : this.sendFile(result, file.name))),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.uploading.set(false)),
      )
      .subscribe({
        next: (result) => {
          if (typeof result === 'string') {
            this.showError(result);
          } else {
            this.handleUploadResponse(result, file.name);
          }
        },
        error: (error: unknown) => this.showError(this.getUploadError(error)),
      });
  }
}
