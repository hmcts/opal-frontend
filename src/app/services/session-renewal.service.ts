import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay } from 'rxjs';

type SessionRenewalResponse =
  | { status: 'renewed'; expiry: string; absoluteExpiry?: string | null }
  | { status: 'interaction-required' }
  | { status: 'session-expired' };
const DEFAULT_SILENT_RENEWAL_LEAD_TIME_IN_MILLISECONDS = 5 * 60 * 1000;
const DEFAULT_SILENT_RENEWAL_FALLBACK_LEAD_TIME_IN_MILLISECONDS = 60 * 1000;

export interface SessionRenewalTimingConfiguration {
  silentRenewalLeadTimeInMilliseconds: number;
  silentRenewalFallbackLeadTimeInMilliseconds: number;
}

@Injectable({ providedIn: 'root' })
export class SessionRenewalService {
  private readonly http = inject(HttpClient);
  private inFlightRenewal?: Observable<SessionRenewalResponse>;

  private getValidMilliseconds(value: number, fallback: number): number {
    return Number.isFinite(value) && value >= 0 ? value : fallback;
  }

  public renew(): Observable<SessionRenewalResponse> {
    if (!this.inFlightRenewal) {
      const request = this.http.post<SessionRenewalResponse>('/sso/silent-renew', {}).pipe(
        finalize(() => {
          if (this.inFlightRenewal === request) {
            this.inFlightRenewal = undefined;
          }
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.inFlightRenewal = request;
    }

    return this.inFlightRenewal;
  }

  public getTimingConfiguration(): Observable<SessionRenewalTimingConfiguration> {
    return this.http.get<SessionRenewalTimingConfiguration>('/session-renewal-config').pipe(
      map((configuration) => ({
        silentRenewalLeadTimeInMilliseconds: this.getValidMilliseconds(
          configuration.silentRenewalLeadTimeInMilliseconds,
          DEFAULT_SILENT_RENEWAL_LEAD_TIME_IN_MILLISECONDS,
        ),
        silentRenewalFallbackLeadTimeInMilliseconds: this.getValidMilliseconds(
          configuration.silentRenewalFallbackLeadTimeInMilliseconds,
          DEFAULT_SILENT_RENEWAL_FALLBACK_LEAD_TIME_IN_MILLISECONDS,
        ),
      })),
      catchError(() =>
        of({
          silentRenewalLeadTimeInMilliseconds: DEFAULT_SILENT_RENEWAL_LEAD_TIME_IN_MILLISECONDS,
          silentRenewalFallbackLeadTimeInMilliseconds: DEFAULT_SILENT_RENEWAL_FALLBACK_LEAD_TIME_IN_MILLISECONDS,
        }),
      ),
    );
  }
}
