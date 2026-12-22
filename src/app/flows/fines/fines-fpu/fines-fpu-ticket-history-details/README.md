# Fixed Penalty upload error summary

Selecting a name on Upload errors opens `ticket-history-details?draftAccountId=<id>` under the Fixed Penalty uploads route. The draft ID identifies the selected record even when its ticket number is missing or shared by another upload. The page inherits the Banking Interfaces release flag and Publish Fixed Penalty permission checks.

The ticket details route uses the same `PRIMARY_NAV_HIDDEN_ROUTE_DATA` flag as the manual account creation review summary. Primary navigation stays visible on the uploads tabs.

Upload errors and Ticket history details display `account_snapshot.ticket_number` as supplied. Both show the standard missing-value dash when the ticket number is absent or blank.

The resolver reads `GET /draft-accounts/{id}` and retains its ETag. It checks that the draft is a failed fixed penalty in a permitted business unit. When the detail response omits the source, the resolver checks the VPFPO-filtered Upload errors list. Opening a record from that list reuses the cached response.

History lists recorded events newest first and skips null entries and missing notes. When the timeline starts with a caseworker's further-action note, the processing error appears separately. The note keeps its recorded date and author. The separate error shows the draft's status date only when that date predates the first note or there are no notes.

| Outcome | PATCH `account_status` | Supporting details |
| --- | --- | --- |
| Further action required | `Publishing Failed` | Required, up to 250 characters |
| Resolved – no further action required | `Publishing Failure Resolved` | Optional, up to 250 characters |

Users can select an outcome and enter details while the business unit, court and offence labels load. Continue becomes available once all reference requests for the selected ticket have finished, including any failed lookups.

Continue sends one `PATCH /draft-accounts/{id}` with the ETag in `If-Match` and the note in `reason_text`. The service owns the history. After a successful update the journey reloads Upload errors. Reopening a ticket reads its latest history and version.

The resolution form renders the Details field immediately after the selected radio. Angular controls the reveal so keyboard users can tab directly into the field and the radio retains its native checked state.

The shared Opal HTTP error interceptor handles failed saves. A retriable failure moves keyboard focus to the shared error banner and preserves the status and note for retry. When the service marks a failure as non-retriable, the interceptor opens the standard error page for that response.
