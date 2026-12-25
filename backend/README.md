# FindIt API

FindIt is a NestJS REST API for reporting lost and found items, searching item listings, and managing claims. MongoDB stores users, items, and claims. Authentication uses JWT bearer tokens. See the [main README](../README.md) to run it with the website.

## Requirements

- Node.js 24, or 22.12 and later
- npm
- MongoDB (local or hosted)

## Installation

```bash
npm install
Copy-Item .env.example .env
```

Set the values in `.env` before starting the API. `MONGODB_URI` and `JWT_SECRET` are required. Use a long, random JWT secret and a separate long, random admin setup token.

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/findit
JWT_SECRET=replace-with-a-long-random-secret
ADMIN_SETUP_TOKEN=replace-with-another-random-secret-at-least-32-characters
# Browser origins allowed to call the API, separated by commas
CORS_ORIGIN=http://localhost:5173
# Optional NestJS Observe credentials:
OBSERVE_APP_KEY=
OBSERVE_APP_SECRET=
```

Keep `.env` private; it is ignored by Git. Do not commit real credentials.

## Run the API

```bash
npm run start:dev
```

The API listens on `http://localhost:3000` by default. Interactive Swagger documentation is at `http://localhost:3000/api`.

## Features

- User registration, login, and JWT authentication
- First-admin setup protected by `ADMIN_SETUP_TOKEN`
- Lost/found item creation, filtering, text search, sorting, and pagination
- Item changes restricted to the owner or an admin
- Claims visible to the claimant, item owner, or admin
- Claim approval and rejection; approving one claim marks its item claimed and rejects other pending claims
- User profile access restricted to the user or an admin
- Item status transitions: `OPEN` → `RESOLVED`, `CLAIMED` → `RESOLVED` or `OPEN`; only an approved claim sets `CLAIMED`
- Deleting an item deletes its claims; deleting a user deletes their items and claims
- Tokens of deleted users are refused, and roles are read from the database on each request
- Owner e-mails are hidden in listings and shared with a claimant only once their claim is approved
- Input validation and password hashing
- 20 requests per minute and per IP address on each `/auth` route

## API usage

### Register a user

```http
POST /auth/register
Content-Type: application/json

{"fullName":"Amina Ben Salah","email":"amina@example.com","password":"a-long-password"}
```

New registrations always receive the `USER` role.

### Set up the first admin

Configure `ADMIN_SETUP_TOKEN`, then call this endpoint once. The endpoint refuses setup if an admin already exists.

```http
POST /auth/admin/setup
Content-Type: application/json

{"fullName":"FindIt Admin","email":"admin@example.com","password":"another-long-password","setupToken":"your-configured-32-character-or-longer-token"}
```

### Log in

```http
POST /auth/login
Content-Type: application/json

{"email":"amina@example.com","password":"a-long-password"}
```

Use the returned `access_token` as `Authorization: Bearer <token>` for protected routes. Swagger's **Authorize** button accepts the token.

### Items

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/items` | Authenticated; creates item for current user |
| `GET` | `/items` | Authenticated; supports `search`, `category`, `location`, `userId`, `type`, `status`, `sort`, `page`, `limit` |
| `GET` | `/items/:id` | Authenticated |
| `PATCH` | `/items/:id` | Item owner or admin; also changes `status` |
| `DELETE` | `/items/:id` | Item owner or admin |

Create item example:

```json
{
  "title": "Blue backpack",
  "description": "Blue backpack with a small notebook inside",
  "category": "Bags",
  "type": "LOST",
  "location": "Main library"
}
```

Query example: `GET /items?search=backpack&type=LOST&sort=newest&page=1&limit=10`.

### Claims

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/claims` | Authenticated; claim another user's open item |
| `GET` | `/claims` | Claimant or item owner's claims; admin sees all |
| `GET` | `/claims/:id` | Claimant, item owner, or admin |
| `PATCH` | `/claims/:id` | Item owner or admin; set `APPROVED` or `REJECTED` |
| `DELETE` | `/claims/:id` | Claimant or item owner while the claim is pending; admin at any time |

Claim example:

```json
{"itemId":"507f1f77bcf86cd799439011","description":"I can identify the notebook inside the bag."}
```

Process a claim with `{"status":"APPROVED"}` or `{"status":"REJECTED"}`.

### Users

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/users` | Admin |
| `GET` | `/users` | Admin; supports `page`, `limit` |
| `GET` | `/users/:id` | Own profile or admin |
| `PATCH` | `/users/:id` | Own profile or admin |
| `DELETE` | `/users/:id` | Admin, except their own account |

Swagger documents request bodies, query parameters, responses, and common errors for the API routes.

## Tests and quality checks

```bash
npm test
npm run test:e2e
npm run build
npm run lint
```

The unit tests use mocked database models and do not require MongoDB. The e2e suite runs the whole API on a real MongoDB: authentication, permissions, items, claims, CORS and rate limiting. It erases and uses the `findit_e2e` database on `127.0.0.1:27017`; set `E2E_MONGODB_URI` to use another server (the database name must end with `_e2e`).

## Databases created before December 2026

Earlier versions stored `items.userId` and `claims.itemId` as text instead of ObjectIds, so owners could not see claims on their items and duplicate claims were accepted. For a test database, dropping it is enough. To keep the data, run this once in `mongosh`, on the FindIt database:

```js
db.items.updateMany({ userId: { $type: "string" } }, [{ $set: { userId: { $toObjectId: "$userId" } } }]);
db.claims.updateMany({ itemId: { $type: "string" } }, [{ $set: { itemId: { $toObjectId: "$itemId" } } }]);
// Lists duplicate claims: delete all but one of each, then restart the API to create the unique index
db.claims.aggregate([{ $group: { _id: { itemId: "$itemId", userId: "$userId" }, ids: { $push: "$_id" }, n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }]);
```

## Scripts

- `npm run start:dev` — start with file watching
- `npm run build` — compile the application
- `npm test` — run unit tests
- `npm run test:e2e` — run end-to-end tests
- `npm run lint` — lint source and tests

## Observability

NestJS Observe is integrated. Run `npx @nestjs/observe link` and approve the browser prompt to populate the Observe credentials in `.env`. The API also works without Observe linked.
