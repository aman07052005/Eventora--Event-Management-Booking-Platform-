# Eventora — Event Discovery & Booking

Eventora is a React, Vite, Express, and MongoDB event discovery and booking-request application. Users can explore events, verify account/booking actions with email OTP, and follow booking requests. Organizers manage events and review requests.

**Payments are not integrated.** Organizer `paid` / `not_paid` values are manual bookkeeping labels; Eventora does not process financial transactions.

## Requirements

- Node.js 24 (Node.js 20+ should work with the current toolchain)
- npm 11
- Local MongoDB or a MongoDB Atlas database

## Setup

Install root, server, and client dependencies from PowerShell:

```powershell
npm.cmd install
npm.cmd run install:all
```

For local development, create `server/.env` with a MongoDB URI, a random `JWT_SECRET`, and `PORT=5000`. The development mail spool is local-only; there is no production SMTP configuration. For production, use the separate variables documented in [`server/.env.example`](server/.env.example) and follow the deployment guide:

```env
MONGO_URI=mongodb://localhost:27017/eventora_demo
JWT_SECRET=use-a-long-random-secret-for-local-development
PORT=5000
MAIL_TRANSPORT=file
```

Never commit `.env` or put real credentials in source files. `client/.env` may set `VITE_API_URL` to the API origin (without a trailing slash); in local development leave it blank and Vite proxies `/api` to `http://localhost:5000`.

Start both processes:

```powershell
npm.cmd run dev
```

Or start them separately with `npm.cmd run dev:server` and `npm.cmd run dev:client`. The client opens at `http://localhost:5173`; the API health endpoint is `http://localhost:5000/api/health`.

## Quality checks

```powershell
npm.cmd run lint
npm.cmd run build
node server/seed.js --validate
```

## Fictional demo events

The safe seed manages 100 fictional events, 120 disabled synthetic accounts, and 500 bookings. It never clears collections, overwrites genuine records, or resets existing event and booking dates. Offline validation does not require MongoDB. Database seeding is restricted to a database named `eventora_demo` and requires explicit environment confirmation. Follow [docs/demo-dataset.md](docs/demo-dataset.md).

## Project notes

- [Stage 1 repository audit](docs/stage-1-audit.md)
- [Stage 1 implementation details](docs/stage-1-implementation.md)
- [Demo dataset and seed instructions](docs/demo-dataset.md)
- [Stage 2 implementation notes](docs/stage-2-implementation.md)
- [Dashboard API](docs/dashboard-api.md)
- [Analytics definitions](docs/analytics-definitions.md)
- [Image asset provenance](docs/image-assets.md)
- [Local runtime verification](docs/local-runtime-verification.md)
- [Stage 4 production implementation](docs/stage-4-implementation.md)
- [Deployment guide](docs/deployment-guide.md)
- [Production security review](docs/production-security.md)
- [Demo security boundaries](docs/demo-security.md)
- [Setup guide](SETUP_GUIDE.md)
