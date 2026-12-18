import { OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK } from 'cypress/component/CommonIntercepts/referenceData/results/NextPermittedEnforcementActionsIntercept.mocks';
import { INACTIVE_ENFORCEMENT_ACTIONS_MOCK } from './inactive_enforcement_actions.mock';

const eligibleFlags = { enforcement: true, manualEnforcement: true, generatesHearing: false, override: false };
const baseResult = OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK.refData[0];

export const ENFORCEMENT_RESULTS_FILTERING_MOCK = [
  ...OPAL_FINES_NEXT_PERMITTED_ENFORCEMENT_ACTIONS_MOCK.refData.map((result) => ({ result, ...eligibleFlags })),
  ...INACTIVE_ENFORCEMENT_ACTIONS_MOCK.map((result) => ({ result, ...eligibleFlags })),
  {
    result: { ...baseResult, result_id: 'CLAMPO', result_title: 'Clamping Order' },
    ...eligibleFlags,
    override: true,
  },
  {
    result: { ...baseResult, result_id: 'REW', result_title: 'Returned Executed Warrant' },
    ...eligibleFlags,
    generatesHearing: true,
  },
  {
    result: { ...baseResult, result_id: 'TEST-AUTO', result_title: 'Automatic-only test result' },
    ...eligibleFlags,
    manualEnforcement: false,
  },
  {
    result: { ...baseResult, result_id: 'TEST-NON-ENF', result_title: 'Non-enforcement test result' },
    ...eligibleFlags,
    enforcement: false,
  },
];
