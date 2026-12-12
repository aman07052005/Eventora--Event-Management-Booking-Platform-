# Eventora deployment guide

Deployment is prepared but intentionally not performed. Create the Atlas and Render resources only from the owner's accounts and keep credentials in their respective secret managers.

## Architecture

One Render Docker web service serves both the compiled React application and `/api/*` from Express. Browser API calls use relative `/api` paths. MongoDB Atlas stores all persistent records. The server is stateless and may restart or sleep without losing event, booking, ticket, wishlist, waitlist, or demo-session data. Render's local filesystem is not used for persistence.

## Local production Docker

Requires Docker Desktop's Linux engine. The helper creates random Mongo root, app, and JWT credentials in ignored `.local/eventora-docker.env` without displaying them. It never overwrites an existing file.

```powershell
npm.cmd run docker:env --prefix server
docker context use desktop-linux
docker compose --project-name eventora-stage4 --env-file .local/eventora-docker.env -f compose.yaml config --quiet
docker compose --project-name eventora-stage4 --env-file .local/eventora-docker.env -f compose.yaml up -d --build
```

The Compose stack binds the frontend/API at `http://localhost:8088`. MongoDB is not publicly bound; the seed runner uses only `127.0.0.1:27019`, with a separate `readWrite` user for `eventora_demo`. This does not connect to the existing localhost:27017 or localhost:27018 databases.

Seed this disposable, isolated container database from the repository root (the command reads credentials from the ignored file and does not print them):

```powershell
Push-Location server
try {
  node -e "require('dotenv').config({path:'../.local/eventora-docker.env'}); process.env.MONGO_URI=process.env.EVENTORA_TEST_MONGO_URI; process.env.DEMO_DATABASE='true'; process.env.DEMO_DATABASE_NAME='eventora_demo'; require('./seed').seedDatabase().catch(()=>{console.error('Isolated Docker demo seed failed safely.');process.exit(1)})"
} finally { Pop-Location }
```

The seed is idempotent. Verify the web and database health with `docker compose ... ps` and `Invoke-RestMethod http://127.0.0.1:8088/api/health`. Screenshots and container test artifacts live under ignored `.local/`.

Stop only this Compose project and preserve its database volume:

```powershell
docker compose --project-name eventora-stage4 --env-file .local/eventora-docker.env -f compose.yaml stop
```

Start it again with `up -d`. A deliberate `docker compose ... down` removes only this project's containers/network and keeps its named volume; never append `-v` unless intentionally discarding this isolated test database.

## Create the Atlas target (owner action)

1. In MongoDB Atlas, create or select a project and create a dedicated cluster for this public fictional demo. Use a separate database named `eventora_demo`; do not reuse or copy the local Stage 3 database.
2. Add a database user with only `readWrite` access to `eventora_demo`. Do not use an Atlas project administrator or cluster-wide root user in Render.
3. Configure Atlas Network Access. Before allowing the Render service to start, open its Render service **Connect → Outbound** panel and add the service's regional outbound CIDR ranges to the Atlas IP access list. Do not use `0.0.0.0/0` as a shortcut. Use a Render dedicated egress IP only if the owner separately chooses that paid option; it is not required by this repository.
4. Copy the Atlas `mongodb+srv://` connection string into `server/.env.cloud-seed` (copy `server/.env.cloud-seed.example`). URL-encode special characters in the database username/password, and retain the `/eventora_demo` path. This real file is ignored by Git and Docker.

Atlas enforces TLS for database connections. The server uses a 10-connection maximum pool with no minimum idle pool; MongoDB documents a default pool maximum of 100, so this app deliberately keeps the single small Render instance below that default. Refer to [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/), [Atlas TLS/network security](https://www.mongodb.com/docs/atlas/architecture/current/network-security/), and [Node driver pool settings](https://www.mongodb.com/docs/drivers/node/current/connect/connection-options/connection-pools/).

## One-time cloud demo seed (owner action; not run here)

Run from the repository root in a local terminal after Atlas is configured:

```powershell
npm.cmd run seed:cloud-demo --prefix server
npm.cmd run verify:cloud-demo --prefix server
```

The seed script reads only `server/.env.cloud-seed`, rejects non-Atlas hosts and database names other than `eventora_demo`, opens the remote URI to verify the connected database identity, and prompts for `eventora_demo` plus `SEED EVENTORA DEMO` before writing. It creates indexes and inserts 100 managed fictional events in 20 categories, 120 disabled synthetic `@example.test` users, 500 stable managed bookings, and eligible associated tickets. It is repeatable and does not delete collections, reset the database, import local test accounts, or copy any local user's data. Run this from the owner's machine; Render free services have no shell/one-off job support. Never run it unless the owner has configured Atlas credentials and explicitly wants to seed that target.

`verify:cloud-demo` is read-only. It connects only to the dedicated Atlas SRV URI and requires exactly the managed baseline with no non-demo users/events/bookings. It reports aggregate counts, not account data.

## Deploy through the Render dashboard (owner action)

1. Publish the reviewed branch to the owner's GitHub repository only after the publication checklist in this repository's handoff is complete. No GitHub repository or deployment is configured by these files.
2. In Render, create **New → Web Service**, select the repository and `eventora-enhancement` branch, choose **Docker**, set the root directory to the repository root, and choose the **Free** instance for a portfolio demonstration if its limitations are acceptable.
3. Configure the Dockerfile path as `./Dockerfile` and build context as `.`. Set the health check path to `/api/health`; the Blueprint has these values and disables auto-deploy. The app binds to `0.0.0.0` and uses Render's runtime-provided `PORT`.
4. Set `NODE_ENV=production`, the exact public service origin in `APP_ORIGIN` (for example, the Render HTTPS origin with no route path), the dedicated Atlas URI in `MONGO_URI`, and a strong generated `JWT_SECRET`. Keep `DEMO_DATABASE=false`; do not set a cloud seed gate on the web service. Set `DEMO_ENABLED=true`, `DEMO_SESSION_TTL_MINUTES=90`, `DEMO_SESSION_RATE_LIMIT=8`, `EMAIL_PROVIDER=disabled`, `EMAIL_FROM_VERIFIED=false`, and `OTP_RESEND_COOLDOWN_SECONDS=60` for the first deployment.
5. Confirm Atlas allows the service's outbound IP ranges and that the service region is suitable. Verify `/api/health` and manually inspect demo entry, SPA navigation, local covers, the simulated admin CSV, and fictional demo PDF. Live registration/bookings remain unavailable until a sender is verified.

`render.yaml` describes one `eventora` Docker web service, free plan, `/api/health`, generated JWT secret, and non-secret defaults. `MONGO_URI` and `APP_ORIGIN` are `sync: false`; enter them only in Render's dashboard. Do not paste actual secrets into this file. Render supports `plan: free` for web services, but its docs say free is intended for testing/portfolio use, not production availability: after 15 minutes without inbound traffic it spins down and the next request can take about a minute to wake. Free filesystems are ephemeral, and free services can restart; Eventora stores persistent state in Atlas. Render also blocks outbound SMTP ports 25, 465, and 587, which is why this app uses the HTTPS mail API. See [Render free-service limits](https://render.com/docs/free), [Docker services](https://render.com/docs/docker), [health checks](https://render.com/docs/health-checks), and [outbound IP ranges](https://render.com/docs/outbound-ip-addresses).

## Optional verified email

1. Create/verify a sender identity with Brevo in the owner's account and generate an API key. No paid service or sender was purchased/configured here.
2. In Render's environment dashboard set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY`, `EMAIL_FROM`, `EMAIL_FROM_NAME=Eventora`, and only after sender verification set `EMAIL_FROM_VERIFIED=true`.
3. Redeploy and test with an authorized owner-controlled mailbox. No external email test is sent by this repository or this implementation session.

If these settings are missing, registration and email-OTP booking return a clear `503`; guest browsing and isolated demo sessions continue to work. Development `.eml` capture is only available under `NODE_ENV=development` and cannot be exposed through a route.

## Troubleshooting

- **Health is 503:** verify `MONGO_URI`, Atlas user roles, Atlas IP list, URL-encoded credentials, and the `eventora_demo` database path. The response intentionally does not reveal infrastructure details.
- **Service fails before listen:** check `NODE_ENV`, exact `APP_ORIGIN`, `PORT`, and 32-character minimum `JWT_SECRET` in Render. Logs contain validation category/name and no connection string.
- **Static page works but API is 404:** confirm the request begins `/api/`; unsupported API routes intentionally return JSON 404.
- **Covers missing:** inspect the production image's `/app/client/dist/images/events/`; these are copied from `client/public` during the client build.
- **Sign-up says email unavailable:** expected until a Brevo API key and verified sender are set.
- **Demo state disappeared:** sessions expire server-side after the configured TTL; start a new demo. Shared baseline data remains in Atlas.
- **Free service is slow after idle:** expected cold start; use a paid plan only if the owner needs always-on service.
