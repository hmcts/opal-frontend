# Upload role mapping file

The Administration dashboard link and `/fines/upload-role-mapping-file` route require the `release-1a-1-3` frontend flag and the `ROLE_MAPPING` permission (ID 35) in Opal User State. The Administration tab uses the `release-1c-administration` flag.

Select one UTF-8 `.csv` file up to 1 MiB, in line with the fines-service multipart default. The first row must contain `email_address,business_unit_id,role_id` in that order, followed by at least one data row. The browser posts it as the multipart `file` part with `text/csv; charset=utf-8` via the existing `/opal-fines-service` session proxy.

The fines-service controller requires `release-1a-1-3` and legacy mode. The screen confirms a 204 response or a 200 response whose results include at least one valid mapping and no invalid email addresses. The confirmation records receipt of the file. Tactical User Management processes the file separately.

When fines-service returns invalid email addresses, the screen shows an error and lists the addresses below the upload form. The user can correct the CSV and upload it again.
