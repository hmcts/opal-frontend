import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { OPAL_FINES_DRAFT_ACCOUNT_STATUSES } from '@services/fines/opal-fines-service/constants/opal-fines-draft-account-statues.constant';
import { FinesFpuPayloadService } from './fines-fpu-payload.service';
import {
  FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
  FINES_FPU_PAYLOAD_USER_STATE_MOCK,
} from './mocks/fines-fpu-payload.mock';

describe('FinesFpuPayloadService', () => {
  let service: FinesFpuPayloadService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(FinesFpuPayloadService);
  });

  it('builds the entitled submitted VPFPO draft account query', () => {
    expect(service.buildDraftAccountParams(FINES_FPU_PAYLOAD_USER_STATE_MOCK)).toEqual({
      source: 'VPFPO',
      businessUnitIds: [78, 12, 90],
      statuses: [OPAL_FINES_DRAFT_ACCOUNT_STATUSES.submitted],
    });
  });

  it('restricts upload errors to business units where the user can publish fixed penalties', () => {
    expect(service.buildUploadErrorParams(FINES_FPU_PAYLOAD_USER_STATE_MOCK)).toEqual({
      source: 'VPFPO',
      businessUnitIds: [78, 12, 90],
      statuses: ['PUBLISHING_FAILED'],
    });
  });

  it('maps the selected draft account and its failure information to an upload error row', () => {
    const summary = {
      ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK,
      draft_account_id: 21,
      account_status: 'Publishing Failed',
      status_message: 'Test failure',
      account_snapshot: {
        ...FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK.account_snapshot,
        defendant_name: 'Example Defendant',
        ticket_number: 'TEST-21',
        issuing_authority: 'Example issuing authority',
      },
    };

    expect(service.mapUploadErrors([summary], [78])).toEqual([
      {
        draftAccountId: 21,
        name: 'Example Defendant',
        error: 'Test failure',
        ticketNumber: 'TEST-21',
        issuingAuthority: 'Example issuing authority',
        businessUnitName: 'Zedford',
      },
    ]);
  });

  it('returns only business unit summary fields for the To publish table', () => {
    const response = { count: 1, summaries: [FINES_FPU_PAYLOAD_DRAFT_ACCOUNT_SUMMARY_MOCK] };

    expect(service.mapDraftAccountsToBusinessUnits(response, FINES_FPU_PAYLOAD_USER_STATE_MOCK)).toEqual([
      { business_unit_id: 78, business_unit_name: 'Zedford', ticket_count: 1 },
    ]);
  });
});
