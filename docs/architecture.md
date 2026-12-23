# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: React 19 components use React Router and the shared `/api` JSON client, with Bootstrap styling and loading, empty, success, and error states.
- Logic tier decision: Express routes stay under `/api`, delegate validation and aggregation to typed services, and translate domain failures into deliberate 4xx responses.
- Data tier decision: Mongoose schemas enforce required identities and relationships; stable fixture keys and upserts preserve unrelated records and make seeding repeatable.
- Activity tracking approach: Validate ObjectIds and existing user/team references, compute positive points from minutes, and record the current time.
- Team management approach: Require a name and mascot, default members to an empty array, and expose submitted team and member data.
- Leaderboard approach: Aggregate activity points by team, sort totals descending, and assign 1-based ranks.
- Workout suggestions approach: Resolve the user by email, derive focus from fitness goal or recent activity, and return a matching workout with an explanatory reason.

## Test plan

| Command | Result | What a failure indicates |
| --- | --- | --- |
| `npm run test:data --prefix octofit-tracker/backend` | Passed (5 tests) | Model validation, relationships, or idempotent seed behavior is broken. |
| `npm run test:api --prefix octofit-tracker/backend` | Passed (4 tests) | An API response, input validation rule, ranking, or workout recommendation violates its contract. |
| `npm test --prefix octofit-tracker/frontend` | Passed (15 tests) | A capability view is missing API data, accessible loading/error feedback, or a meaningful empty state. |
| `npm run build --prefix octofit-tracker/backend` | Passed | Backend TypeScript has a type or compilation error. |
| `npm run build --prefix octofit-tracker/frontend` | Passed | Frontend TypeScript or Vite production bundling has an error. |
