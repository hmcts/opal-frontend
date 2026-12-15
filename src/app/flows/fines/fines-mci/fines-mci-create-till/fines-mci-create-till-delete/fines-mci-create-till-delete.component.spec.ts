import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { canDeactivateGuard } from '@hmcts/opal-frontend-common/guards/can-deactivate';
import { OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK } from '@services/fines/opal-fines-service/mocks/opal-fines-business-unit-ref-data.mock';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FinesMciStore } from '../../stores/fines-mci.store';
import { FinesMciCreateTillDeleteComponent } from './fines-mci-create-till-delete.component';

@Component({ template: '' })
class ExitPageComponent {}

describe('FinesMciCreateTillDeleteComponent', () => {
  afterEach(() => vi.restoreAllMocks());
  const seedTillWithPayment = (store: InstanceType<typeof FinesMciStore>): string => {
    store.setBusinessUnit(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    return store.addPayment(store.ensureTill(), 'suspense');
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FinesMciCreateTillDeleteComponent],
      providers: [provideRouter([]), FinesMciStore],
    }).compileComponents();
  });

  it('deletes the browser draft after returning to Manual cash input', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/fines/manual-cash-input/create-allocate');
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toBe('Are you sure you want to delete this till?');
    expect(page.textContent).toContain('You will lose any payments you have added and will need to start again.');
    expect(page.querySelector('button')?.textContent?.trim()).toBe('Yes – delete till');
    expect(page.querySelector('a')?.textContent?.trim()).toBe('No – go back');
    page.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(store.businessUnit()).toBeNull();
    expect(store.tills()).toEqual([]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create-allocate']);
  });

  it('ignores a second confirmation while navigation is pending', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    const router = TestBed.inject(Router);
    let completeNavigation!: (result: boolean) => void;
    const navigation = new Promise<boolean>((resolve) => {
      completeNavigation = resolve;
    });
    const navigate = vi.spyOn(router, 'navigate').mockReturnValue(navigation);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/fines/manual-cash-input/create-allocate');
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();
    const confirm = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!;

    confirm.click();
    confirm.click();
    fixture.detectChanges();

    expect(navigate).toHaveBeenCalledTimes(1);
    expect(confirm.disabled).toBe(true);
    expect(fixture.componentInstance.canDeactivate()).toBe(true);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);

    completeNavigation(true);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.businessUnit()).toBeNull();
    expect(store.tills()).toEqual([]);
    expect(confirm.disabled).toBe(false);
  });

  it('returns to Till details without deleting the draft when the user goes back', () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a')!.click();

    expect(store.businessUnit()).toEqual(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create', 'till', 'details']);
  });

  it('keeps the draft when returning to Till details fails', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockRejectedValue(new Error('Route failed to load'));
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a')!.click();
    await fixture.whenStable();

    expect(store.businessUnit()).toEqual(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect(fixture.componentInstance.canDeactivate()).toBe(false);
  });

  it('keeps the draft if navigation away from the confirmation page fails', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(false);
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(store.businessUnit()).toEqual(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain(
      'The till could not be deleted. Try again.',
    );
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')?.disabled).toBe(false);
  });

  it('keeps the draft and reports an error when navigation rejects', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockRejectedValue(new Error('Route failed to load'));
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain(
      'The till could not be deleted. Try again.',
    );
    expect(store.businessUnit()).toEqual(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')?.disabled).toBe(false);
  });

  it('keeps the draft when authentication redirects away from Manual cash input', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'url', 'get').mockReturnValue('/error');
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();

    expect(router.navigate).toHaveBeenCalledWith(['/', 'fines', 'manual-cash-input', 'create-allocate']);
    expect(store.businessUnit()).toEqual(OPAL_FINES_BUSINESS_UNIT_REF_DATA_MOCK.refData[0]);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
  });

  it('warns before browser refresh or tab close while the draft is on the confirmation page', () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    const fixture = TestBed.createComponent(FinesMciCreateTillDeleteComponent);
    fixture.detectChanges();
    const beforeUnloadEvent = new Event('beforeunload', { cancelable: true });

    expect(window.dispatchEvent(beforeUnloadEvent)).toBe(false);
    expect(beforeUnloadEvent.defaultPrevented).toBe(true);
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);
  });

  it('keeps the draft after cancelling an in-app leave warning and clears it after accepting', async () => {
    const store = TestBed.inject(FinesMciStore);
    const paymentId = seedTillWithPayment(store);
    const router = TestBed.inject(Router);
    router.resetConfig([
      {
        path: 'fines/manual-cash-input/create/till/cancel',
        component: FinesMciCreateTillDeleteComponent,
        canDeactivate: [canDeactivateGuard],
      },
      { path: 'fines/manual-cash-input/create/till/details', component: ExitPageComponent },
      { path: 'outside', component: ExitPageComponent },
    ]);
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/fines/manual-cash-input/create/till/cancel');
    const confirmLeave = vi.spyOn(window, 'confirm').mockReturnValue(false);

    harness.routeNativeElement?.querySelector<HTMLAnchorElement>('#fines-mci-keep-till')?.click();
    await harness.fixture.whenStable();
    expect(router.url).toBe('/fines/manual-cash-input/create/till/details');
    expect(confirmLeave).not.toHaveBeenCalled();
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);

    await router.navigateByUrl('/fines/manual-cash-input/create/till/cancel');

    expect(await router.navigateByUrl('/outside')).toBe(false);
    expect(confirmLeave).toHaveBeenCalledWith(
      'WARNING: Are you sure you want to leave this page? Any information you entered will be lost.',
    );
    expect(router.url).toBe('/fines/manual-cash-input/create/till/cancel');
    expect(store.tills()[0].payments.map((payment) => payment.paymentId)).toEqual([paymentId]);

    confirmLeave.mockReturnValue(true);
    expect(await router.navigateByUrl('/outside')).toBe(true);
    expect(router.url).toBe('/outside');
    expect(store.businessUnit()).toBeNull();
    expect(store.tills()).toEqual([]);
  });
});
