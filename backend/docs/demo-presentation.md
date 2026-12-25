# FindIt project demo

## Short presentation (about 4 minutes)

### 1. The problem

People lose items in shared spaces and need a clear way to report them, find matching reports, and verify ownership before an item is returned.

### 2. The solution

FindIt is a REST API for lost and found reports. Users can search listings and submit claims. Item owners review claims, while JWT authentication and role checks protect account and item operations.

### 3. Main features

- User registration and JWT login
- Lost/found item listing with search, filters, sorting, and pagination
- Owner and admin controls for item updates and deletion
- Claims visible to the claimant and item owner
- Claim approval marks the item claimed and declines other pending claims
- One-time first-admin setup using a private environment token

### 4. Technical overview

- NestJS and TypeScript organize the API into auth, users, items, and claims modules
- MongoDB stores users, items, and claims through Mongoose schemas
- `class-validator` validates request bodies and query parameters
- Swagger UI at `/api` documents the endpoints and accepts bearer tokens
- Vitest covers service and controller behavior with mocked database models

### 5. Live walkthrough

1. Open Swagger at `http://localhost:3000/api` and register two normal users.
2. Log in as the first user and create a `FOUND` item. Copy its item ID.
3. Log in as the second user and submit a claim for that item.
4. Try to approve the claim as the second user; the API should return `403`.
5. Log back in as the item owner and approve the claim. Show that the item status becomes `CLAIMED`.
6. Show the owner and claimant can see the claim, while an unrelated user cannot.
7. Show the owner can update/delete the item and an unrelated user cannot.

## Setup before presenting

1. Copy `.env.example` to `.env`, set `MONGODB_URI` and strong random `JWT_SECRET` and `ADMIN_SETUP_TOKEN` values.
2. Run `npm install`, then `npm run start:dev`.
3. Confirm MongoDB is reachable and open `http://localhost:3000/api`.
4. Use disposable test accounts and item data for the walkthrough.

## Closing

FindIt demonstrates the core lost-and-found workflow with searchable listings, ownership-aware claims, and role-based access. The API has unit and e2e checks and can be extended with notifications, picture uploads, and deployment monitoring.
