# Goals and Reduction Plans bounded context

This Angular bounded context implements the environmental goals epic of EcoTrack:

- US-21 registers a reduction goal with an indicator, a baseline, a target lower than the baseline and a future target date.
- US-22 lists the goals of the active organization, counts them by status and filters them by status.
- US-23 edits the data of a goal.
- US-24 updates the status of a goal (active, at risk, achieved).
- US-25 deletes a goal after a confirmation.
- US-38 creates reduction plans for a goal, with a description and a responsible person.
- US-39 registers environmental initiatives in a plan and updates their status (planned, in progress, completed).
- US-40 shows the progress of each goal, measured with the latest carbon footprint calculated for the organization, and the completion of each plan.

## Architecture

- `domain`: `ReductionGoal`, `ReductionPlan`, `EnvironmentalInitiative` and `GoalProgress` models, input types and the `GoalsRepository` port.
- `application`: signal-based `GoalsStore` with the feature use cases and the counters by status.
- `infrastructure`: `GoalsBackendRepository`, which consumes the Spring Boot RESTful Web Services, and `acl/GoalsOrganizationContext`, which reads the active organization from Organization Management.
- `presentation`: routed page (`/goals`) and the dialogs of goals, plans, initiatives and delete confirmation.
- `testing`: in-memory implementation of the port, used only by unit tests.

## Integration with Spring Boot

| Use case | Request |
|---|---|
| Goals of the organization (US-22, US-40) | `GET /api/v1/reduction-goals?organizationId=` |
| Register a goal (US-21) | `POST /api/v1/reduction-goals` |
| Edit or delete a goal (US-23, US-25) | `PUT` and `DELETE /api/v1/reduction-goals/{goalId}` |
| Update the status (US-24) | `PATCH /api/v1/reduction-goals/{goalId}/status` |
| Create or delete a plan (US-38) | `POST /api/v1/reduction-goals/{goalId}/plans`, `DELETE .../plans/{planId}` |
| Register, update or delete an initiative (US-39) | `POST .../plans/{planId}/initiatives`, `PATCH .../initiatives/{initiativeId}/status`, `DELETE .../initiatives/{initiativeId}` |

Every operation on the aggregate answers the full goal, so the page always shows the state saved in the backend. The progress is calculated by the backend through the Carbon Footprint Calculation context; when the organization has no calculated footprint yet, the page explains that the progress is not available. The Mock API is not used by this bounded context.

## Rules

- The target value must be lower than the baseline, and the target date must be in the future.
- The progress is 0% at the baseline and 100% when the current emissions reach the target.
- The completion of a plan is the share of its initiatives that are completed.
- Deleting a goal also deletes its plans and initiatives.

## Verification

```bash
npm run build
npm test -- --watch=false
```
