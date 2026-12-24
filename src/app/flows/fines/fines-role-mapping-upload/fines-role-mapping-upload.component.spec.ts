import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroupDirective } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesRoleMappingUploadComponent } from './fines-role-mapping-upload.component';

describe('FinesRoleMappingUploadComponent', () => {
  const uploadUrl = '/opal-fines-service/users/role-mapping/upload';
  const validCsv = 'email_address,business_unit_id,role_id\nfixture@example.invalid,1,2';
  let fixture: ComponentFixture<FinesRoleMappingUploadComponent>;
  let host: HTMLElement;
  let http: HttpTestingController;

  function selectFile(content: string, name = 'role-mapping.csv'): void {
    const file = new File([content], name);
    const input = host.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
  }

  function submit(): void {
    host.querySelector<HTMLButtonElement>('.govuk-button-group button[type="submit"]')!.click();
  }

  function expectError(message: string): void {
    fixture.detectChanges();
    expect(host.querySelector('.govuk-error-summary a')?.textContent?.trim()).toBe(message);
    expect(host.querySelector('input[type="file"]')?.getAttribute('aria-invalid')).toBe('true');
    expect(host.textContent).not.toContain('Upload complete');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesRoleMappingUploadComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(FinesRoleMappingUploadComponent);
    host = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('returns to Administration without uploading the selected file when cancelled', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValueOnce(true);
    selectFile(validCsv);

    host.querySelector<HTMLAnchorElement>('opal-lib-govuk-cancel-link a')!.click();

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/', 'fines', 'dashboard', 'administration']);
    http.expectNone({ method: 'POST', url: uploadUrl });
  });

  it('asks for a file when submitted with no selection', () => {
    submit();
    expectError('Select a CSV file');
    http.expectNone(uploadUrl);
  });

  it('rejects a two-file drop without posting either file', () => {
    selectFile(validCsv);
    const files = [new File([validCsv], 'first.csv'), new File([validCsv], 'second.csv')];
    const drop = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', { value: { files } });
    host.querySelector('.moj-multi-file-upload__dropzone')!.dispatchEvent(drop);
    fixture.detectChanges();

    submit();

    expectError('Select a single CSV file');
    http.expectNone({ method: 'POST', url: uploadUrl });
  });

  it('blocks submission when the form contains multiple files without a picker error', () => {
    const form = fixture.debugElement.query(By.directive(FormGroupDirective)).injector.get(FormGroupDirective).form;
    form.setValue({ role_mapping_file: [new File([validCsv], 'first.csv'), new File([validCsv], 'second.csv')] });
    fixture.detectChanges();

    submit();

    expectError('Select a single CSV file');
    http.expectNone({ method: 'POST', url: uploadUrl });
  });

  it.each([
    ['mapping.dat', validCsv, 'The selected file must be a CSV'],
    ['mapping.csv', 'x'.repeat(1024 * 1024 + 1), 'The selected file must be 1 MB or smaller'],
  ])('rejects %s when its extension or size is unsupported (%#)', (name, content, message) => {
    selectFile(content, name);
    submit();
    expectError(message);
    http.expectNone(uploadUrl);
  });

  it.each([
    { description: 'an empty file', content: '' },
    { description: 'unexpected headers', content: '\uFEFFunexpected,headers\r\nrow,1\r\n' },
    { description: 'a delimiter-only row', content: 'email_address,business_unit_id,role_id\n,,' },
  ])('sends $description unchanged and displays the backend validation error', async ({ content }) => {
    selectFile(content);
    submit();

    const request = http.expectOne({ method: 'POST', url: uploadUrl });
    const body: FormData = request.request.body;
    const part = body.get('file');
    expect(part).toBeInstanceOf(File);
    const reader = new FileReader();
    const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(part as File);
    });
    expect(Array.from(new Uint8Array(bytes))).toEqual(Array.from(new TextEncoder().encode(content)));

    request.flush(null, { status: 400, statusText: 'Bad Request' });
    expectError('The role mapping file could not be accepted. Check the contents and try again.');
  });

  it('sends one named UTF-8 CSV part, shows progress and confirms an HTTP 204', async () => {
    selectFile(validCsv);
    expect(host.querySelector('input[type="file"]')?.hasAttribute('multiple')).toBe(false);
    expect(host.textContent).toContain('File added');
    expect(host.querySelector('output[for="role_mapping_file"]')?.textContent?.trim()).toBe('role-mapping.csv');
    expect(host.querySelector('.govuk-button-group button[type="submit"]')?.textContent?.trim()).toBe('Upload file');
    submit();
    submit();
    fixture.detectChanges();
    expect(host.textContent).toContain('Uploading');
    expect(host.querySelector('button[type="submit"]')).toBeNull();

    const request = await vi.waitFor(() => http.expectOne({ method: 'POST', url: uploadUrl }));
    expect(request.request.body).toBeInstanceOf(FormData);
    const body: FormData = request.request.body;
    const part = body.get('file');
    expect(Array.from(body.keys())).toEqual(['file']);
    expect(part).toBeInstanceOf(File);
    expect(part).toMatchObject({ name: 'role-mapping.csv', type: 'text/csv; charset=utf-8', size: validCsv.length });
    expect(request.request.headers.has('Content-Type')).toBe(false);
    request.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();

    expect(host.textContent).toContain('Upload complete');
    expect(host.textContent).toContain('role-mapping.csv');
    expect(host.textContent).toContain('Your role mapping file has been uploaded successfully.');
    expect(host.querySelector('#role-mapping-invalid-emails')).toBeNull();
    http.expectNone(uploadUrl);
  });

  it('confirms a 200 response when the backend stored the file', async () => {
    selectFile(validCsv);
    submit();
    const request = await vi.waitFor(() => http.expectOne(uploadUrl));
    request.flush({
      validUsers: [{ emailAddress: 'valid@example.invalid', roleToBusinessUnits: { R1: ['BU1'] } }],
      invalidEmails: [],
    });
    fixture.detectChanges();
    expect(host.textContent).toContain('Upload complete');
    expect(host.querySelector('#role-mapping-invalid-emails')).toBeNull();
  });

  it.each([
    {
      scenario: 'an unexpected success status',
      status: 201,
      statusText: 'Created',
      body: { validUsers: [{ emailAddress: 'valid@example.invalid' }], invalidEmails: [] },
    },
    { scenario: 'a missing response body', status: 200, statusText: 'OK', body: null },
    {
      scenario: 'an invalid validUsers field',
      status: 200,
      statusText: 'OK',
      body: { validUsers: 'invalid', invalidEmails: [] },
    },
    {
      scenario: 'an invalid invalidEmails field',
      status: 200,
      statusText: 'OK',
      body: { validUsers: [{ emailAddress: 'valid@example.invalid' }], invalidEmails: 'invalid' },
    },
  ])('shows an upload error for $scenario', ({ status, statusText, body }) => {
    selectFile(validCsv);
    submit();
    http.expectOne({ method: 'POST', url: uploadUrl }).flush(body, { status, statusText });

    expectError('The file could not be uploaded. Try again.');
    expect(host.querySelector('#role-mapping-invalid-emails')).toBeNull();
  });

  it('tells the user to group rows for each address reported by the backend', async () => {
    selectFile(validCsv);
    submit();
    const request = await vi.waitFor(() => http.expectOne(uploadUrl));
    request.flush({
      validUsers: [
        { emailAddress: 'valid@example.invalid', roleToBusinessUnits: { R1: ['BU1', 'BU2'], R2: ['BU1'] } },
        { emailAddress: 'second-valid@example.invalid', roleToBusinessUnits: { R2: ['BU1'] } },
      ],
      invalidEmails: ['invalid-one@example.invalid', 'invalid-two@example.invalid'],
    });
    expectError('Group all rows for each listed email address together in the CSV and upload the file again.');
    expect(host.querySelector('#role-mapping-invalid-emails')?.textContent).toBe('Email addresses with rows to group');
    expect(host.querySelector('table')).toBeNull();
    const invalidAddresses = host.querySelectorAll('section[aria-labelledby="role-mapping-invalid-emails"] li');
    expect(Array.from(invalidAddresses, (item) => item.textContent?.trim())).toEqual([
      'invalid-one@example.invalid',
      'invalid-two@example.invalid',
    ]);

    selectFile(validCsv, 'corrected.csv');
    expect(host.querySelector('#role-mapping-invalid-emails')).toBeNull();
    expect(host.querySelector('.govuk-error-summary')).toBeNull();
  });

  it('explains when the response contains no valid mappings', async () => {
    selectFile(validCsv);
    submit();
    const request = await vi.waitFor(() => http.expectOne(uploadUrl));
    request.flush({ validUsers: [], invalidEmails: [] });
    expectError('The role mapping file could not be accepted. Check the contents and try again.');
    expect(host.querySelector('#role-mapping-invalid-emails')).toBeNull();
  });

  it.each([
    {
      status: 401,
      statusText: 'Unauthorized',
      message: 'Your session has expired. Sign in again to upload the file.',
    },
    { status: 403, statusText: 'Forbidden', message: 'You do not have permission to upload the file.' },
    { status: 413, statusText: 'Payload Too Large', message: 'The selected file must be 1 MB or smaller' },
  ])('shows specific guidance for HTTP $status', ({ status, statusText, message }) => {
    selectFile(validCsv);
    submit();
    http.expectOne({ method: 'POST', url: uploadUrl }).flush(null, { status, statusText });

    expectError(message);
  });

  it('shows the generic upload error for a failure without an HTTP response', () => {
    vi.spyOn(TestBed.inject(HttpClient), 'post').mockReturnValueOnce(
      throwError(() => new Error('Upload request failed before a response was received')),
    );
    selectFile(validCsv);
    submit();

    expectError('The file could not be uploaded. Try again.');
    http.expectNone({ method: 'POST', url: uploadUrl });
  });

  it('retains the file for retry if the upload fails', async () => {
    selectFile(validCsv);
    submit();
    const request = await vi.waitFor(() => http.expectOne(uploadUrl));
    request.flush(null, { status: 503, statusText: 'Service Unavailable' });
    expectError('The file could not be uploaded. Try again.');
    expect(host.textContent).toContain('role-mapping.csv');
    submit();
    const retry = await vi.waitFor(() => http.expectOne(uploadUrl));
    retry.flush(null, { status: 204, statusText: 'No Content' });
  });
});
