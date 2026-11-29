# Data Integration bounded context

This Angular bounded context brings activity data from outside EcoTrack:

- US-41 imports activity data from a CSV file. The file is first validated in the backend and the page shows a review with the valid rows and the rows with errors and their reasons. Only the valid rows are imported; a file without the required structure is not imported at all. Every import is kept in the history.
- API keys let an external business system (ERP, BI tool) send or consult the activity data of the organization. A new key is shown only once, and a key can be revoked at any time.

## Architecture

- `domain`: import, preview, API key and emission source models, the CSV template and file rules (`csv-template.ts`), the translation of the rejection reasons (`row-issue-messages.ts`) and the `DataIntegrationRepository` port.
- `application`: signal-based `DataIntegrationStore` with the feature use cases.
- `infrastructure`: `DataIntegrationBackendRepository`, which consumes the Spring Boot RESTful Web Services; `acl/DataIntegrationOrganizationContext`, which reads the active organization from Organization Management; and `acl/EmissionSourcesCatalog`, which reads the emission sources published by Emissions Management to build the CSV template.
- `presentation`: routed page (`/data-integration`) with two tabs: CSV import (upload, review, result and history) and API keys (create, list, revoke).
- `testing`: in-memory implementation of the port, used only by unit tests.

## Integration with Spring Boot

| Use case | Request |
|---|---|
| Review a file (US-41) | `POST /api/v1/activity-imports/preview` (multipart: `organizationId`, `file`) |
| Import the valid rows (US-41) | `POST /api/v1/activity-imports` (multipart) |
| Import history | `GET /api/v1/activity-imports?organizationId=` |
| CSV template | `GET /api/v1/emission-sources?organizationId=` (Emissions Management), one row per source |
| API keys | `GET /api/v1/api-keys?organizationId=`, `POST /api/v1/api-keys`, `DELETE /api/v1/api-keys/{apiKeyId}` |

External systems call `POST` and `GET /api/v1/external/activity-data` directly, with the `X-API-Key` header; the web application only manages their keys. The Mock API is not used by this bounded context.

## Rules

- The file must be a non-empty `.csv` of at most 1 MB, with the header `emissionSourceId,period,quantity,unit`. Comma or semicolon are accepted; with semicolon the quantity may use a decimal comma.
- A row is rejected when its period is not `YYYY-MM`, its quantity is not positive, a column is missing, its source does not belong to the organization, or it repeats the source and period of a previous row.
- Only the SHA-256 hash of an API key is stored in the backend, so the key cannot be shown again after it is created.

## Verification

```bash
npm run build
npm test -- --watch=false
```
