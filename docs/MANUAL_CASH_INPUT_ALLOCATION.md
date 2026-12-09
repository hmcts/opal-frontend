# Manual Cash Input allocation

The **Allocate** action on `/fines/manual-cash-input/create-allocate` submits the selected till IDs and their business unit IDs to `POST /opal-fines-service/tills/allocate`. The request body is `{ "tills": [{ "till_id": 123, "business_unit_id": 65 }] }`. The backend accepts allocation asynchronously and returns HTTP 200; the frontend then reloads created and failed manual tills. A failed request leaves the selection in place for retry.

The success banner links to `/fines/reports/cash_list/summary-list`. Cash List and Cash Till report instances use the `cash_list` and `cash_till` report IDs. Their summary list uses `GET /opal-fines-service/report-instances`, the overview uses `GET /opal-fines-service/report-instances/{id}`, and a ready report's amount comes from `GET /opal-fines-service/report-instances/{id}/content` with `Accept: application/json`. CSV downloads request the same content endpoint with `Accept: application/csv`. PDF is displayed without a download action while the print solution is pending.

The frontend does not create report instances. Report creation is the responsibility of the asynchronous allocation process. The Cash Till source criterion requires till type and source metadata from the backend report instance or content response; the current backend contract does not guarantee till type in either response.

The fines service currently guards till allocation with `RELEASE_1C_PAYMENT` and report-instance endpoints with `RELEASE_1C_ENFORCEMENT_OPERATIONAL_REPORTING`. Both backend capabilities must be enabled for the complete journey.
