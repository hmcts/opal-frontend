import { IOpalFinesPaths } from '@services/fines/opal-fines-service/interfaces/opal-fines-paths.interface';

const baseUrl = '/opal-fines-service/';
const courtPath = 'courts';
const businessUnit = 'business-units';
const localJusticeArea = 'local-justice-areas';
const offences = 'offences';
const searchOffences = '/search';
const results = 'results';
const majorCreditor = 'major-creditors';
const majorCreditorAccounts = 'major-creditor-accounts';
const draftAccounts = 'draft-accounts';
const prosecutors = 'prosecutors';
const defendantAccounts = 'defendant-accounts';
const defendantAccountParties = 'defendant-account-parties';
const notes = 'notes';
const minorCreditorAccounts = 'minor-creditor-accounts';
const searchAccounts = '/search';
const enforcers = 'enforcers';
const centralFunds = 'central-funds';
const reports = 'reports';
const reportInstances = 'report-instances';
const outstandingAutoPaymentCount = '/outstanding-auto-payment-count';
const interfaceJobsSummary = 'interface-jobs/summary';
const tills = 'tills';
const processInterfaceJobs = 'interface-jobs/process';

export const OPAL_FINES_PATHS: IOpalFinesPaths = {
  suspenseAccounts: `${baseUrl}suspense-accounts`,
  businessUnitRefData: `${baseUrl}${businessUnit}`,
  businessUnitOutstandingAutoPaymentCount: `${baseUrl}${businessUnit}${outstandingAutoPaymentCount}`,
  localJusticeAreaRefData: `${baseUrl}${localJusticeArea}`,
  courtRefData: `${baseUrl}${courtPath}`,
  courtFees: `${baseUrl}court-fees`,
  offencesRefData: `${baseUrl}${offences}`,
  resultsRefData: `${baseUrl}${results}`,
  majorCreditorRefData: `${baseUrl}${majorCreditor}`,
  draftAccounts: `${baseUrl}${draftAccounts}`,
  searchOffences: `${baseUrl}${offences}${searchOffences}`,
  prosecutorRefData: `${baseUrl}${prosecutors}`,
  defendantAccounts: `${baseUrl}${defendantAccounts}`,
  notes: `${baseUrl}${notes}`,
  searchDefendantAccounts: `${baseUrl}${defendantAccounts}${searchAccounts}`,
  searchMinorCreditorAccounts: `${baseUrl}${minorCreditorAccounts}${searchAccounts}`,
  minorCreditorAccounts: `${baseUrl}${minorCreditorAccounts}`,
  majorCreditorAccounts: `${baseUrl}${majorCreditorAccounts}`,
  enforcersRefData: `${baseUrl}${enforcers}`,
  reports: `${baseUrl}${reports}`,
  reportInstances: `${baseUrl}${reportInstances}`,
  interfaceJobsSummary: `${baseUrl}${interfaceJobsSummary}`,
  tills: `${baseUrl}${tills}`,
  allocateTills: `${baseUrl}${tills}/allocate`,
  sourceMappings: `${baseUrl}mappings/source`,
  methodOfPaymentMappings: `${baseUrl}mappings/method-of-payment`,
  processInterfaceJobs: `${baseUrl}${processInterfaceJobs}`,
  enforcementAccountTypes: `${baseUrl}enforcement-accounts-types`,
  defendantAccountParties,
  centralFunds: `${baseUrl}${centralFunds}`,
};
