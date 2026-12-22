import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesRoleMappingUploadComponent } from './fines-role-mapping-upload.component';

describe('FinesRoleMappingUploadComponent', () => {
  const uploadUrl = '/opal-fines-service/users/role-mapping/upload';
  const validCsv = 'email_address,business_unit_id,role_id\nfixture@example.invalid,1,2';
  let fixture: ComponentFixture<FinesRoleMappingUploadComponent>;
  let host: HTMLElement;
  let http: HttpTestingController;

  function selectFile(content: string, name = 'role-mapping.csv'): void {
    const bytes = new TextEncoder().encode(content);
    const file = new File([bytes], name);
    // The DOM test environment does not expose Blob.arrayBuffer on File.
    Object.defineProperty(file, 'arrayBuffer', { value: () => Promise.resolve(bytes.buffer) });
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

  it('asks for a file when submitted with no selection', () => {
    submit();
    expectError('Select a CSV file');
    http.expectNone(uploadUrl);
  });

  it.each([
    ['mapping.dat', validCsv, 'The selected file must be a CSV'],
    ['mapping.csv', 'x'.repeat(1024 * 1024 + 1), 'The selected file must be 1 MB or smaller'],
    ['mapping.csv', '', 'The selected file is empty'],
    [
      'mapping.csv',
      'email_address,business_unit_id,role_id',
      'The selected file must contain at least one role mapping',
    ],
    [
      'mapping.csv',
      'email_address,business_unit_id\nfixture@example.invalid,1',
      'The CSV must have these column headers in this order: email_address, business_unit_id, role_id',
    ],
    [
      'mapping.csv',
      'role_id,business_unit_id,email_address\n2,1,fixture@example.invalid',
      'The CSV must have these column headers in this order: email_address, business_unit_id, role_id',
    ],
  ])('rejects %s with invalid contents or file type (%#)', async (name, content, message) => {
    selectFile(content, name);
    submit();
    await vi.waitFor(() => expectError(message));
    http.expectNone(uploadUrl);
  });

  it('sends one named UTF-8 CSV part, shows progress and confirms an HTTP 204', async () => {
    selectFile(validCsv);
    expect(host.querySelector('input[type="file"]')?.hasAttribute('multiple')).toBe(false);
    expect(host.textContent).toContain('File added');
    expect(host.textContent).toContain('role-mapping.csv');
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

  it('shows an error and lists the invalid addresses when the backend rejects the file', async () => {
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
    expectError('Correct the invalid email addresses in the CSV and upload the file again.');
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
