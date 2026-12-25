# FindIt

FindIt is a lost and found platform. People report items they lost or found, search the listings and claim what belongs to them. The person who posted an item reviews its claims; approving one shares the contact e-mail so the item can be returned.

| Folder | Content |
| --- | --- |
| [`backend/`](backend/README.md) | REST API: routes, permissions, tests |
| `frontend/` | Web application that uses the API |

## Technologies

- **Backend:** NestJS 12, TypeScript, MongoDB with Mongoose, Passport JWT, bcrypt, class-validator, Swagger, Vitest
- **Frontend:** React 19, TypeScript, React Router, Tailwind CSS 4, Vite

## Main features

- Registration and login with JWT; `USER` and `ADMIN` roles
- Lost and found items: create, edit, delete, search, filter by type, category, location and status, sort, paginate
- Claims: submit, withdraw, approve, reject. Approving one marks the item as claimed and rejects the others
- Item status: `OPEN` → `CLAIMED` → `RESOLVED`; a claimed item can be reopened if the return falls through
- Dashboard with profile, own items and own claims
- Administration of users, items and claims
- Responsive pages for mobile, tablet and desktop

## Requirements

- Node.js 24, or 22.22 and later
- MongoDB 7 or later, local or hosted

## Installation

### 1. MongoDB

Use a local installation, a hosted database such as MongoDB Atlas, or Docker:

```bash
docker run -d --name findit-mongo -p 127.0.0.1:27017:27017 -v findit-mongo-data:/data/db mongo:7
```

After a restart of the computer: `docker start findit-mongo`.

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and replace `JWT_SECRET` and `ADMIN_SETUP_TOKEN` with two different random values. This command prints one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Start the API:

```bash
npm run start:dev
```

It listens on http://localhost:3000. The API documentation (Swagger) is at **http://localhost:3000/api**.

### 3. Frontend

In a second terminal:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

### 4. First administrator

New accounts always have the `USER` role. Create the only administrator once, from Swagger: open `POST /auth/admin/setup`, and send a name, an e-mail, a password and the `ADMIN_SETUP_TOKEN` from `backend/.env` as `setupToken`. Then log in on the website with that account.

## Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `backend/.env` | `PORT` | API port, 3000 by default |
| | `MONGODB_URI` | MongoDB address and database name (required) |
| | `JWT_SECRET` | Signs the login tokens (required, keep it secret) |
| | `ADMIN_SETUP_TOKEN` | Allows creating the first administrator (32 characters or more, keep it secret) |
| | `CORS_ORIGIN` | Website addresses allowed to call the API, separated by commas |
| | `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET` | Optional NestJS Observe monitoring |
| `frontend/.env` | `VITE_API_URL` | Address of the API. It is public: never put a secret in this file |

The `.env` files are ignored by Git. Only the `.env.example` files are shared.

## Checks

```bash
cd backend
npm test            # unit tests, no database needed
npm run test:e2e    # whole API on MongoDB, in a separate "findit_e2e" database
npm run lint
npm run build

cd ../frontend
npm run lint
npm run build       # includes the type check
```

`npm run preview` in `frontend/` serves the built website on http://localhost:5173.

## Known limits

- Pictures are links to images already online; there is no file upload.
- There is no password reset or password change.
- Claims are listed without pagination.
- The login token stays in the browser tab (`sessionStorage`) for at most one day. Closing the tab logs the user out.
