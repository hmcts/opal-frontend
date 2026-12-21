import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UtilsService } from '@hmcts/opal-frontend-common/services/utils-service';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesFpuResolution } from '../../types/fines-fpu-resolution.type';
import { FinesFpuResolutionFormComponent } from './fines-fpu-resolution-form.component';

describe('FinesFpuResolutionFormComponent', () => {
  let fixture: ComponentFixture<FinesFpuResolutionFormComponent>;
  let page: HTMLElement;
  const submitResolution = vi.fn();

  const select = (outcome: FinesFpuResolution) => {
    page.querySelector<HTMLInputElement>(`input[value="${outcome}"]`)!.click();
    fixture.detectChanges();
  };

  const enterDetails = (value: string) => {
    const input = page.querySelector('textarea')!;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  };

  const submit = () => {
    page.querySelector('form')!.dispatchEvent(new SubmitEvent('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    submitResolution.mockClear();
    TestBed.configureTestingModule({
      imports: [FinesFpuResolutionFormComponent],
      providers: [provideRouter([]), { provide: UtilsService, useValue: { scrollToTop: vi.fn() } }],
    });
    fixture = TestBed.createComponent(FinesFpuResolutionFormComponent);
    fixture.componentRef.setInput('draftAccountId', 21);
    fixture.componentRef.setInput('referencesReady', true);
    fixture.componentInstance.resolutionSubmit.subscribe(submitResolution);
    page = fixture.nativeElement;
    fixture.detectChanges();
  });

  it('shows an inline and summary error, focuses the summary, and links back to the first radio', () => {
    expect(page.querySelector('textarea')).toBeNull();
    submit();
    const summary = page.querySelector('.govuk-error-summary');
    const errorLink = summary?.querySelector('a');
    const fieldset = page.querySelector('fieldset')!;
    expect(document.activeElement).toBe(summary);
    expect(errorLink?.textContent).toBe('Select a status');
    expect(fieldset.getAttribute('aria-describedby')).toContain('fpu_resolution_status-error-message');
    expect(fieldset.textContent).toContain('Select a status');
    fieldset.querySelector('legend')!.scrollIntoView = vi.fn();
    errorLink?.click();
    expect(document.activeElement).toBe(page.querySelector('input[type="radio"]'));
    expect(submitResolution).not.toHaveBeenCalled();
  });

  it.each(['', '  \n  '])('requires meaningful details for further action', (invalidDetails) => {
    select('furtherAction');
    enterDetails(invalidDetails);
    submit();
    expect(page.querySelector('.govuk-error-summary a')?.textContent).toBe(
      'Enter details of the further action required',
    );
    expect(page.querySelector('#fpu_resolution_details-error-message')?.textContent).toContain(
      'Enter details of the further action required',
    );
    const label = page.querySelector<HTMLLabelElement>('label[for="fpu_resolution_details"]')!;
    label.scrollIntoView = vi.fn();
    page.querySelector<HTMLAnchorElement>('.govuk-error-summary a')!.click();
    expect(document.activeElement).toBe(page.querySelector('textarea'));
    expect(submitResolution).not.toHaveBeenCalled();
  });

  it('counts characters on edits and accepts exactly 250 characters', () => {
    select('furtherAction');
    const count = () => page.querySelector('.govuk-character-count__status')?.textContent;
    expect(count()).toContain('250 characters remaining');
    enterDetails('x'.repeat(249));
    expect(count()).toContain('1 character remaining');
    enterDetails('x'.repeat(248));
    expect(count()).toContain('2 characters remaining');
    enterDetails('x'.repeat(250));
    submit();
    expect(count()).toContain('0 characters remaining');
    expect(submitResolution).toHaveBeenCalledExactlyOnceWith({ outcome: 'furtherAction', details: 'x'.repeat(250) });
  });

  it.each(['furtherAction', 'resolved'] as const)('rejects overlong details for %s', (outcome) => {
    select(outcome);
    enterDetails('x'.repeat(251));
    submit();
    expect(page.querySelector('.govuk-error-summary a')?.textContent).toBe('Details must be 250 characters or fewer');
    expect(page.querySelector('#fpu_resolution_details-error-message')?.textContent).toContain(
      'Details must be 250 characters or fewer',
    );
    expect(submitResolution).not.toHaveBeenCalled();
  });

  it('submits resolved without copying a note from the other outcome, and includes an optional resolution note', () => {
    select('furtherAction');
    enterDetails('Previous action');
    select('resolved');
    expect(page.querySelector('textarea')?.value).toBe('');
    expect(page.querySelector('label[for="fpu_resolution_details"]')?.textContent).toContain('Details (optional)');
    submit();
    expect(submitResolution).toHaveBeenLastCalledWith({ outcome: 'resolved', details: '' });
    enterDetails('  Already recorded  ');
    submit();
    expect(submitResolution).toHaveBeenLastCalledWith({ outcome: 'resolved', details: 'Already recorded' });
  });

  it('blocks editing and repeat submission while saving, keeping the note available for retry', () => {
    select('furtherAction');
    enterDetails('Follow up');
    fixture.componentRef.setInput('submitting', true);
    fixture.detectChanges();
    expect(page.querySelector('textarea')?.disabled).toBe(true);
    expect(page.querySelector('button')?.disabled).toBe(true);
    submit();
    expect(submitResolution).not.toHaveBeenCalled();
    fixture.componentRef.setInput('submitting', false);
    fixture.detectChanges();
    expect(page.querySelector('textarea')?.disabled).toBe(false);
    expect(page.querySelector('textarea')?.value).toBe('Follow up');
    submit();
    expect(submitResolution).toHaveBeenCalledExactlyOnceWith({ outcome: 'furtherAction', details: 'Follow up' });
    expect(fixture.componentInstance.form.dirty).toBe(true);
  });

  it('clears the status, details, validation and dirty flag when the selected draft changes', () => {
    select('furtherAction');
    enterDetails('x'.repeat(251));
    submit();
    expect(page.querySelector('.govuk-error-summary')).not.toBeNull();
    expect(fixture.componentInstance.form.dirty).toBe(true);
    fixture.componentRef.setInput('draftAccountId', 22);
    fixture.detectChanges();
    expect(page.querySelector('.govuk-error-summary')).toBeNull();
    expect(page.querySelector('input:checked')).toBeNull();
    expect(page.querySelector('textarea')).toBeNull();
    expect(fixture.componentInstance.form.pristine).toBe(true);
  });
});
