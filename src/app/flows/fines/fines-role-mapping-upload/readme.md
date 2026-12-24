# Upload role mapping file

The Administration dashboard link and `/fines/upload-role-mapping-file` route require `release-1a-1-3`, `is-legacy-mode`, and the `ROLE_MAPPING` permission (ID 35) in Opal User State. The Administration tab uses the `release-1c-administration` flag.

Select one UTF-8 `.csv` file up to 1 MiB, in line with the fines-service multipart default. The browser checks the extension and size and sends the original bytes as the multipart `file` part with `text/csv; charset=utf-8` via the existing `/opal-fines-service` session proxy. Fines-service validates the CSV and the frontend displays any rejection in the error summary.

The fines-service controller requires `release-1a-1-3` and legacy mode. The screen confirms a 204 response or a 200 response whose results include at least one valid mapping and no invalid email addresses. The confirmation records receipt of the file. Tactical User Management processes the file separately.

When fines-service reports email addresses whose rows are split across the CSV, the screen lists those addresses below the form. Group all rows for each listed address together, then upload the corrected CSV.
