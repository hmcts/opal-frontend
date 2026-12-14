import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SessionRenewalService } from './session-renewal.service';

describe('SessionRenewalService', () => {
  let service: SessionRenewalService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(SessionRenewalService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('posts to the server-side silent renewal route', () => {
    const response = { status: 'renewed' as const, expiry: '2026-12-07T12:00:00.000Z' };
    let result: unknown;

    service.renew().subscribe((value) => {
      result = value;
    });

    const request = httpTestingController.expectOne('/sso/silent-renew');
    expect(request.request.method).toBe('POST');
    request.flush(response);

    expect(result).toEqual(response);
  });
});
