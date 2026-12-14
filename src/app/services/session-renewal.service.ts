import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

type SessionRenewalResponse = { status: 'renewed'; expiry: string } | { status: 'interaction-required' };

@Injectable({ providedIn: 'root' })
export class SessionRenewalService {
  private readonly http = inject(HttpClient);

  public renew(): Observable<SessionRenewalResponse> {
    return this.http.post<SessionRenewalResponse>('/sso/silent-renew', {});
  }
}
