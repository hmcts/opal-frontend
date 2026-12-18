import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { config } from './app.config.server';

describe('server config', () => {
  it('exposes only public errors and the shell on the server', () => {
    TestBed.configureTestingModule({ providers: config.providers });
    const router = TestBed.inject(Router);

    expect(router.config.map((route) => route.path)).toEqual([
      'error/concurrency-failure',
      'error/permission-denied',
      'error/internal-server',
      '**',
    ]);
    expect(router.config.at(-1)?.children).toEqual([]);
  });
});
