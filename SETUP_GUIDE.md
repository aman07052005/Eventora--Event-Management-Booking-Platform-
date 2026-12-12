# Local Setup Guide

See [README.md](README.md) for the current Node/npm setup, environment variables, local startup commands, and quality checks.

## MongoDB

Use local MongoDB or an Atlas database. When using Atlas, create a dedicated database user with the minimum permissions the application needs, and allow only the network addresses you use. Avoid broad `0.0.0.0/0` access where possible. Keep the connection string in the untracked `server/.env` file.

## Email OTP

Configure `EMAIL_USER` and `EMAIL_PASS` in `server/.env` with credentials for an email account/app password. Email delivery is required to complete account and booking OTP flows. Do not add credentials to Postman exports or commit them.

## Postman

Import `Eventora_Postman_Collection.json` to explore the API. Public registration creates a regular user; it cannot assign an admin role. Create or promote an admin account directly in a controlled development database. Booking approval is a manual organizer action. There is no payment-provider integration, even when an organizer records a booking as `paid`.

For fictional sample data, first run `node server/seed.js --validate`. To write the 100 events, 120 disabled synthetic accounts, and 500 bookings, follow the explicit `eventora_demo` database instructions in [docs/demo-dataset.md](docs/demo-dataset.md). The seeder will not write unless the explicit database flag, database name, and URI all target the dedicated demo database.

See [Stage 2 implementation notes](docs/stage-2-implementation.md), [dashboard API](docs/dashboard-api.md), [analytics definitions](docs/analytics-definitions.md), and [image assets](docs/image-assets.md) for the dashboard and generated data details.

See [local runtime verification](docs/local-runtime-verification.md) for the verified localhost URLs, local-only test-account access, startup/shutdown commands, and the database fallback details for this environment.
