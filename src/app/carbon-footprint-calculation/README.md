# Carbon Footprint Calculation bounded context

This Angular bounded context implements EP-04 for EcoTrack:

- US-34 calculates the carbon footprint of a reporting period and shows the result in kgCO₂e. When information is missing, the calculation is not completed and the pending items are listed.
- US-35 shows the results of a period split by Scope 1, Scope 2 and Scope 3.
- US-36 shows the results of the selected reporting period.
- US-37 lists the periods that were calculated before.
- US-46 selects the emission factor of each activity data record, offering only compatible factors.

## Architecture

- `domain`: activity data, emission factor and calculation models, the readiness rule of each record (`assessActivity`), the summary rules and the `FootprintRepository` port.
- `application`: signal-based `FootprintStore` with the feature use cases.
- `infrastructure`: `FootprintBackendRepository`, which consumes the Spring Boot RESTful Web Services, and `acl/FootprintOrganizationContext`, which reads the active organization from Organization Management.
- `presentation`: routed page and its components (activity data and factors, results by scope, history).
- `testing`: in-memory implementation of the port and a test double of the backend calculation, used only by unit tests.

## Integration with Spring Boot

| Use case | Request |
|---|---|
| Activity data of the organization (from Emissions Management) | `GET /api/v1/activity-data?organizationId=` |
| Emission factors | `GET /api/v1/emission-factors` |
| Factor selected for each record (US-46) | `GET /api/v1/factor-assignments?organizationId=`, `PUT` and `DELETE /api/v1/factor-assignments/{activityDataId}` |
| Official calculation (US-34) | `POST /api/v1/footprint-calculations` with `organizationId` and `period` |
| Results and history (US-35 to US-37) | `GET /api/v1/footprint-calculations/latest?organizationId=` |

The calculation runs in the backend. When the period cannot be calculated, the backend answers 422 with every pending record, and the page lists them. Every calculation is kept in the backend history; the page shows the latest calculation of each period. The Mock API is no longer used by this bounded context.

## Rules

- A factor is compatible with an activity data record when both have the same scope and unit.
- The calculation is all-or-nothing: if any record is pending, nothing is calculated and every pending item is reported.
- The result unit is kgCO₂e.

## Verification

```bash
npm run build
npm test -- --watch=false
```
