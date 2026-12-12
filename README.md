<p align="center">
  <img src="client/public/favicon.svg" alt="Eventora ticket mark" width="72" height="72">
</p>

<h1 align="center">Eventora</h1>

<p align="center"><strong>Full-Stack Event Management &amp; Booking Platform</strong></p>
<p align="center">Discover experiences, request seats, and give event organizers a clear approval and attendance workflow.</p>

<p align="center">
  <a href="https://eventora-34cg.onrender.com/"><strong>Open the live application</strong></a>
  &nbsp;|&nbsp;
  <a href="https://eventora-34cg.onrender.com/demo"><strong>Explore the interactive demos</strong></a>
  &nbsp;|&nbsp;
  <a href="https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-/tree/eventora-enhancement">Source on GitHub</a>
</p>

<p align="center">
  <img alt="React 18" src="https://img.shields.io/badge/React-18-149eca?logo=react&amp;logoColor=white">
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-43853d?logo=nodedotjs&amp;logoColor=white">
  <img alt="Express 4" src="https://img.shields.io/badge/Express-4-222222?logo=express&amp;logoColor=white">
  <img alt="MongoDB Atlas" src="https://img.shields.io/badge/MongoDB-Atlas-47a248?logo=mongodb&amp;logoColor=white">
  <img alt="Docker" src="https://img.shields.io/badge/Docker-Multi--stage-2496ed?logo=docker&amp;logoColor=white">
  <img alt="Render" src="https://img.shields.io/badge/Deployed%20on-Render-46e3b7?logo=render&amp;logoColor=111111">
</p>

<p align="center"><strong>Recorded local QA:</strong> 21 backend tests · 72 browser viewport checks · production Docker image</p>

## Live deployment and quick access

Eventora is deployed as a single Docker web service on Render. The live application uses MongoDB Atlas for persistent records and Brevo's HTTPS API for configured transactional email.

- **Live application:** [eventora-34cg.onrender.com](https://eventora-34cg.onrender.com/)
- **Interactive demo selection:** [User and administrator demos](https://eventora-34cg.onrender.com/demo)
- **Health endpoint:** [`/api/health`](https://eventora-34cg.onrender.com/api/health)
- **Source repository:** [aman07052005/Eventora--Event-Management-Booking-Platform-](https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-)

Guest browsing and the isolated user and administrator demos are available without creating an account. Real registration and booking email verification depend on the production sender configuration.

## Project overview

Eventora is a MERN event platform built around a complete booking-request lifecycle. Visitors discover events; signed-in users submit quantity-aware requests; an administrator approves or rejects requests; approval issues digital seat tickets that can be presented as QR codes or downloaded as PDFs.

This project demonstrates full-stack product work across responsive React interfaces, REST APIs, MongoDB data modeling, OTP verification, access control, concurrent inventory updates, ticket issuance, demo isolation, Docker packaging, and production deployment. Event listings and the managed baseline dataset are fictional. Eventora does not process payments.

## Platform at a glance

| Area | Verified implementation |
| --- | --- |
| Catalog | 100 fictional events across 20 categories, with 100 local event photographs and six city photographs |
| Demo baseline | 120 synthetic users and 500 fictional bookings; seeded accounts are not real attendees and cannot sign in |
| Tickets | 478 eligible seat tickets in the verified demonstration baseline; one ticket is issued for each reserved seat on an approved booking |
| Appearance | Classic Light, Midnight Dark, and Lavender Mist themes |
| Booking | Email OTP verification, seat quantity from 1 to 10, pending administrator review, and guarded inventory transitions |
| Organizer tools | Event and booking management, attendance check-in, ticket verification, CSV export, and analytics |
| Deployment | Node.js/Express serves the compiled React app and API from one Render Docker web service; MongoDB Atlas stores persistent data |

Seeded data is clearly fictional. Demo activity is not a real attendee booking, payment, or ticket check-in.

## Table of contents

- [Live deployment and quick access](#live-deployment-and-quick-access)
- [Project overview](#project-overview)
- [Platform at a glance](#platform-at-a-glance)
- [Application showcase](#application-showcase)
- [Three premium appearance themes](#three-premium-appearance-themes)
- [Core platform features](#core-platform-features)
- [User experience and workflows](#user-experience-and-workflows)
- [Administrator command center](#administrator-command-center)
- [Interactive demo environments](#interactive-demo-environments)
- [Technology stack](#technology-stack)
- [System architecture](#system-architecture)
- [Database design](#database-design)
- [Authentication and authorization](#authentication-and-authorization)
- [Booking and ticket lifecycle](#booking-and-ticket-lifecycle)
- [Security engineering](#security-engineering)
- [API reference](#api-reference)
- [Project directory structure](#project-directory-structure)
- [Local installation and setup](#local-installation-and-setup)
- [Environment configuration](#environment-configuration)
- [Docker deployment](#docker-deployment)
- [Testing and quality assurance](#testing-and-quality-assurance)
- [Engineering decisions and trade-offs](#engineering-decisions-and-trade-offs)
- [Known limitations](#known-limitations)
- [Photography credits](#photography-credits)
- [Author and repository information](#author-and-repository-information)

## Application showcase

The following figures use isolated demonstration content. Dashboard images have demo account identity details removed. The contact sheets compare all three themes; public-page sheets also show 390 px mobile layouts.

<table>
  <tr><td align="center"><strong>Homepage and responsive layout</strong></td><td align="center"><strong>Event discovery</strong></td></tr>
  <tr>
    <td><a href="docs/screenshots/homepage-themes.png"><img src="docs/screenshots/homepage-themes.png" alt="Homepage in Classic Light, Midnight Dark, and Lavender Mist, with desktop and 390 pixel mobile views." width="100%"></a></td>
    <td><a href="docs/screenshots/event-discovery-themes.png"><img src="docs/screenshots/event-discovery-themes.png" alt="Event discovery filters and event cards in all three themes, shown on desktop and mobile." width="100%"></a></td>
  </tr>
  <tr><td align="center"><strong>Event details</strong></td><td align="center"><strong>Login</strong></td></tr>
  <tr>
    <td><a href="docs/screenshots/event-details-themes.png"><img src="docs/screenshots/event-details-themes.png" alt="Event detail page with local photography and booking information in all three themes on desktop and mobile." width="100%"></a></td>
    <td><a href="docs/screenshots/login-themes.png"><img src="docs/screenshots/login-themes.png" alt="Empty login form and demo entry points in all three themes on desktop and mobile." width="100%"></a></td>
  </tr>
  <tr><td align="center"><strong>Registration</strong></td><td align="center"><strong>User dashboard</strong></td></tr>
  <tr>
    <td><a href="docs/screenshots/registration-themes.png"><img src="docs/screenshots/registration-themes.png" alt="Blank registration form in all three themes, shown on desktop and mobile." width="100%"></a></td>
    <td><a href="docs/screenshots/user-dashboard-themes.png"><img src="docs/screenshots/user-dashboard-themes.png" alt="Isolated user demo dashboard in all three themes. Demo identity is replaced with a generic label." width="100%"></a></td>
  </tr>
  <tr><td colspan="2" align="center"><strong>Administrator command center</strong></td></tr>
  <tr><td colspan="2"><a href="docs/screenshots/admin-command-center-themes.png"><img src="docs/screenshots/admin-command-center-themes.png" alt="Isolated fictional administrator dashboard with event metrics and analytics in all three themes. Demo identity details are removed." width="100%"></a></td></tr>
</table>

## Three premium appearance themes

Theme state is managed by a React `ThemeProvider` and `useTheme` hook. Semantic CSS custom properties provide shared page, surface, text, border, accent, chart, and status colors. Tailwind palette utilities resolve through those tokens so existing components follow the selected theme.

| Theme | Page | Surface | Main text | Accent |
| --- | --- | --- | --- | --- |
| Classic Light | `#F8FAFC` | `#FFFFFF` | `#0F172A` | `#6D28D9` |
| Midnight Dark | `#090E1A` | `#161E30` | `#F8FAFC` | `#A78BFA` |
| Lavender Mist | `#F1EBFF` | `#FCFAFF` | `#30204E` | `#6D28D9` |

The design starts from Eventora's requested palettes and adjusts individual foreground and button colors to preserve readable contrast. `theme-init.js` applies a stored choice or system light/dark preference before the React app paints. A first visit uses the system preference; invalid or unavailable local storage falls back safely to Classic Light. The selector updates instantly, persists in `localStorage`, and is available in the public navigation and shared dashboard header. Reduced-motion preferences are respected.

## Core platform features

- Browse, search, filter, and paginate fictional events by category, city, date, price, and availability.
- Explore category and city pages using locally packaged artwork and photographs.
- Register with email OTP verification when a verified sender is configured.
- Submit a booking request for one to ten seats after booking OTP verification.
- Review pending, confirmed, rejected, and cancelled bookings; authorized administrators can approve or reject requests.
- Issue a distinct QR pass and PDF ticket for each reserved seat after approval.
- Manage a personal event passport, wishlist, and waitlist.
- Verify ticket references or QR tokens and record attendance. Manual reference entry is supported; camera scanning is not implemented.
- Review database-backed organizer analytics and export authorized attendee lists as CSV.
- Use guest browsing and separate user and administrator demo workspaces.

## User experience and workflows

Visitors can browse public event listings without an account. A registered user verifies an email address, signs in, selects an event and quantity, and confirms the booking request with a one-time code. Requests remain pending until an administrator decision. The user's dashboard shows booking status and, after approval, the corresponding digital tickets.

Users can save events, join an eligible sold-out event's waitlist, view their calendar and recommendations, open a QR pass, download a PDF, and cancel eligible bookings. A cancellation revokes issued tickets and returns reserved inventory when applicable.

The application does not collect payments. An administrator's `paid` or `not_paid` booking value is a manual record only; it is not a payment transaction or revenue receipt.

## Administrator command center

The protected organizer workspace provides event management, booking and attendee review, pending request decisions, inventory and occupancy metrics, analytics, event-scoped CSV exports, waitlist demand, activity history, ticket verification, and duplicate-safe check-in. Only an authenticated database user with the administrator role can use real administrator routes. Public administrator registration is not available.

## Interactive demo environments

Use [Explore the interactive demos](https://eventora-34cg.onrender.com/demo) and choose the user or administrator experience. No shared demo password or real administrator account is needed. Guest browsing remains read-only.

Each demo start creates an expiring, role-scoped session. User demo bookings, tickets, wishlist entries, and waitlist entries are stored inside that visitor's session. The administrator demo reads the fictional baseline and has one sample check-in that changes only its own session. Demo actions do not reserve shared seats, create real bookings, send email, or process money. Demo tickets, exports, and check-ins are labeled fictional and cannot pass the real ticket workflow. The default session lifetime is 90 minutes; a TTL index removes expired sessions.

## Technology stack

| Layer | Technologies | Use |
| --- | --- | --- |
| Frontend | React 18, React Router 7, Vite 6, Axios | Client-side routes, responsive pages, and same-origin API calls |
| Backend | Node.js 24, Express 4 | REST endpoints, static production frontend, and lifecycle rules |
| Database | MongoDB Atlas, Mongoose 9 | Events, users, bookings, tickets, OTPs, lists, and expiring demo sessions |
| Authentication | `jsonwebtoken`, `bcryptjs` | Bearer JWTs, password hashing, and role checks |
| Email | Brevo HTTPS API; Nodemailer stream transport in explicit development mode | Transactional OTP/notification delivery and local email capture |
| Styling | Tailwind CSS 3, CSS custom properties, React context | Responsive utility classes and semantic theme tokens |
| Charts | React components with SVG | Dashboard trend and category visualizations |
| QR and PDFs | `qrcode`, PDFKit | Rotating QR presentation and downloadable A5 ticket PDFs |
| Testing | Node.js built-in test runner, frontend validation scripts, ESLint, Vite build | API lifecycle, configuration, data, theme, image, and build checks |
| Containerization | Multi-stage Dockerfile, Docker Compose | Production image and isolated local production-style stack |
| Hosting | Render Docker web service | Express serves the React build and `/api`; Atlas persists records |

## System architecture

The client and API share an origin in production. Express serves the Vite build and mounts API routes before the React Router fallback. The Dockerfile compiles the client in a build stage, installs backend production dependencies separately, and runs the server as the unprivileged `node` user.

```mermaid
flowchart LR
    Visitor["Visitor or signed-in user"] --> Browser["Browser: React SPA"]
    Browser -->|"same-origin pages and /api requests"| Render["Render: single Docker web service"]
    Source["Repository and lockfiles"] --> Docker["Multi-stage Docker build"]
    Docker --> Render
    Render --> Express["Express API and static-file server"]
    Express --> Static["Compiled Vite frontend"]
    Express -->|"Mongoose over TLS"| Atlas[("MongoDB Atlas")]
    Express -->|"HTTPS transactional email API"| Brevo["Brevo"]
```

### Authentication workflow

```mermaid
sequenceDiagram
    actor Visitor
    participant SPA as React application
    participant API as Express API
    participant Mail as Brevo email API
    participant DB as MongoDB
    Visitor->>SPA: Submit registration details
    SPA->>API: POST /api/auth/register
    API->>DB: Create unverified role=user record with bcrypt hash
    API->>Mail: Send five-minute account OTP
    Mail-->>Visitor: Verification email
    Visitor->>SPA: Enter OTP
    SPA->>API: POST /api/auth/verify-otp
    API->>DB: Consume OTP once and mark user verified
    API-->>SPA: Signed bearer JWT
    SPA->>API: Protected request with Authorization: Bearer token
    API->>DB: Resolve user, then apply user/admin role guard
```

If production email is not ready, registration and email-OTP booking are unavailable with a clear API response. Guest and isolated demos remain usable. Production administrator creation is a separate local owner-run command; it verifies the target Atlas database, sends an owner OTP, and requires explicit confirmation before creating a new admin account.

### Booking lifecycle

```mermaid
flowchart LR
    Discover["Discover event"] --> RequestCode["Request booking OTP"]
    RequestCode --> Submit["Submit event, quantity, and OTP"]
    Submit --> Reserve["Atomically reserve available seats"]
    Reserve --> Pending["Create pending booking"]
    Pending --> Decision{"Administrator decision"}
    Decision -->|"Reject"| Rejected["Reject and restore reserved seats"]
    Decision -->|"Approve"| Confirmed["Confirm booking"]
    Confirmed --> Tickets["Issue one unique ticket per seat"]
    Tickets --> Present["QR pass or downloadable PDF"]
    Confirmed --> Cancel["Eligible later cancellation"]
    Cancel --> Revoke["Revoke tickets and restore inventory"]
```

### Demo isolation

```mermaid
flowchart LR
    Visitor["Public visitor"] --> Start["POST /api/demo/session: choose user or admin"]
    Start --> Session["Create expiring DemoSession and signed demo JWT"]
    Session --> DemoAPI["Role-checked /api/demo/* middleware"]
    DemoAPI --> Workspace["Mutate only this session's demo workspace"]
    DemoAPI --> Baseline["Read fictional demo baseline"]
    Workspace -.->|"never writes"| RealData["Real user, booking, ticket, and inventory records"]
    Visitor --> RealAPI["Regular authenticated API"]
    RealAPI --> Protect["Bearer JWT resolves a real User record"]
    Protect --> Reject["Demo JWT is not a real user token"]
```

## Database design

| Model | Role and relationships |
| --- | --- |
| `User` | Account identity, bcrypt password hash, verification state, and `user`/`admin` role. Synthetic seed users are marked demo and cannot use normal login. |
| `Event` | Event content, category, city, date, capacity, available seats, local image path, and optional creator reference. |
| `Booking` | User/event references, requested quantity, lifecycle state, amount label, and timestamps. |
| `Ticket` | Seat-level ticket with unique reference, booking/event/user references, status, and hashed verification token. A unique booking/seat index prevents duplicate issuance. |
| `OTP` | Email, action, short-lived code, failed-attempt count, one-time consumption timestamp, and a five-minute TTL. |
| `Wishlist` / `Waitlist` | User/event records with unique constraints preventing duplicate active entries. |
| `DemoSession` | Expiring role-scoped demo state. Simulated bookings, tickets, lists, and sample check-in stay inside the visitor's session document. |

Production startup does not seed or reset collections; cloud seeding is a separate owner-operated procedure in [`docs/deployment-guide.md`](docs/deployment-guide.md).

```mermaid
erDiagram
    USER ||--o{ BOOKING : requests
    EVENT ||--o{ BOOKING : receives
    USER ||--o{ EVENT : organizes
    BOOKING ||--o{ TICKET : issues
    USER ||--o{ TICKET : owns
    EVENT ||--o{ TICKET : validates_at
    USER ||--o{ WISHLIST : saves
    EVENT ||--o{ WISHLIST : appears_in
    USER ||--o{ WAITLIST : joins
    EVENT ||--o{ WAITLIST : receives
    DEMOSESSION {
        string role
        datetime expiresAt
        array bookings
        array wishlist
        array waitlist
        boolean sampleCheckedIn
    }
```

## Authentication and authorization

- Passwords use bcryptjs at cost 12. Public registration always assigns `role=user`; there is no public administrator registration path.
- Email verification uses a cryptographically generated six-digit OTP. Codes expire after five minutes, allow at most five failed attempts, are consumed once, and use a configurable resend cooldown (60 seconds by default).
- Login returns a signed bearer JWT (12-hour default lifetime). `protect` validates the token and reloads the database user; administrator middleware checks the current database role.
- User dashboard queries are scoped to the authenticated user. Owner/admin checks guard booking cancellation and private ticket downloads.
- The one-time production administrator script is local-only and absent from the public API. It targets an explicitly confirmed Atlas `eventora_demo` database, uses the normal bcrypt and OTP mechanisms, refuses synthetic/demo accounts and existing owner admins, and requires final explicit confirmation.

See [`docs/production-security.md`](docs/production-security.md) and [`docs/demo-security.md`](docs/demo-security.md) for implementation and operational details.

## Booking and ticket lifecycle

1. The user requests a booking email OTP and submits it with an event ID and quantity.
2. The server consumes the code once and validates the event, dates, quantity, and eligibility.
3. A conditional MongoDB update decrements capacity only when enough seats remain; the request is created as `pending`. If booking creation fails, the reservation is returned.
4. An administrator conditionally confirms or rejects a pending request. Rejection releases inventory; approval creates one ticket per seat.
5. Ticket issuance is idempotent and protected by a unique booking/seat index. Opening or downloading a pass rotates a 256-bit random QR token; only its SHA-256 hash is stored for verification.
6. Authorized check-in uses a conditional `issued` to `checked_in` transition. Cancellation revokes tickets and restores seats when applicable.

The A5 PDF is generated with PDFKit and includes a QR code, event and seat details, and a fictional/demo notice where appropriate. QR codes contain opaque verification tokens, not passwords or database credentials. Manual ticket-reference entry remains supported; camera-based scanning is not implemented. See [`docs/ticket-system.md`](docs/ticket-system.md).

## Security engineering

- **Startup validation:** Production requires a MongoDB URI, a JWT secret of at least 32 characters, and one exact HTTPS application origin. Invalid configuration exits before the server listens. Values are not printed.
- **HTTP protections:** Helmet headers and same-origin CSP, disabled `X-Powered-By`, JSON request-size limit, origin allowlist, general and sensitive-route rate limits, safe errors, and API routing before the SPA fallback.
- **Data access:** Bearer authentication, database-backed role checks, owner-scoped records and ticket downloads, bounded pagination, input validation, and atomic capacity/status updates.
- **Email safety:** Brevo uses an HTTPS API and environment-held credentials. Diagnostics keep a status, safe provider code, and sanitized message; credentials, OTP values, and authorization headers are not logged. Local file capture is development-only.
- **Administrator provisioning:** A local owner-run script performs a read-only Brevo authentication preflight with the captured key used for mail, then verifies owner email by OTP and requires explicit final confirmation. It is not an HTTP endpoint and does not promote existing accounts.
- **Demo boundaries:** Demo JWTs carry a distinct claim and are validated only by demo middleware. Session role and expiry are reloaded on each request; demo mutations stay within the visitor's TTL-indexed session.
- **Operational endpoints:** `GET /api/health` reports readiness based on MongoDB connectivity. Logs avoid connection strings, credentials, request bodies, and stack traces.

Rate limiters are process-local for the current single-service design; a multi-instance deployment would need a shared store. This project has not had a third-party penetration test and does not claim security certification.

## API reference

All routes are mounted under `/api`. Protected real-account routes use `Authorization: Bearer <token>`. Demo routes require a separate demo session token and enforce the session role. Dashboard response details are in [`docs/dashboard-api.md`](docs/dashboard-api.md).

### Health and authentication

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Readiness status | Public |
| `POST` | `/api/auth/register` | Create a regular unverified account and send verification OTP | Public; email provider required |
| `POST` | `/api/auth/verify-otp` | Verify the account and return a bearer token | Public; OTP required |
| `POST` | `/api/auth/login` | Authenticate a verified non-demo user | Public |

### Events

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `GET` | `/api/events` | List and filter events | Public |
| `GET` | `/api/events/:id` | Read event details | Public |
| `POST` | `/api/events` | Create an event | Administrator |
| `PUT` | `/api/events/:id` | Update an event | Administrator |
| `DELETE` | `/api/events/:id` | Delete an eligible event | Administrator |

### Bookings

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `POST` | `/api/bookings/send-otp` | Send booking verification code | Authenticated account |
| `POST` | `/api/bookings` | Submit request with quantity and OTP | Authenticated account |
| `GET` | `/api/bookings/my` | Read caller's bookings; admins can view all | Authenticated account |
| `PUT` | `/api/bookings/:id/confirm` | Approve a pending request and issue tickets | Administrator |
| `PUT` | `/api/bookings/:id/reject` | Reject a pending request and release seats | Administrator |
| `DELETE` | `/api/bookings/:id` | Cancel an eligible booking | Owner or administrator |

### User dashboard and tickets

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/user/overview` | User summary and recent activity | User |
| `GET` | `/api/dashboard/user/bookings` | Searchable, paginated booking list | User |
| `GET` | `/api/dashboard/user/recommendations` | Personalized event suggestions | User |
| `GET` | `/api/dashboard/user/calendar` | Monthly calendar (`month=YYYY-MM`) | User |
| `GET` | `/api/dashboard/user/tickets` | Tickets for owned confirmed bookings | User |
| `POST` | `/api/dashboard/user/tickets/:id/present` | Rotate and return private QR pass | Ticket owner |
| `GET` | `/api/dashboard/user/tickets/:id.pdf` | Download owned ticket PDF | Ticket owner |
| `GET` | `/api/dashboard/user/wishlist` | List saved events | User |
| `POST` | `/api/dashboard/user/wishlist/:eventId` | Save an event | User |
| `DELETE` | `/api/dashboard/user/wishlist/:eventId` | Remove a saved event | User |
| `GET` | `/api/dashboard/user/waitlist` | List joined waitlists | User |
| `POST` | `/api/dashboard/user/waitlist/:eventId` | Join an eligible waitlist | User |
| `DELETE` | `/api/dashboard/user/waitlist/:eventId` | Leave a waitlist | User |

### Administrator dashboard and attendance

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/admin/overview` | Organizer metrics | Administrator |
| `GET` | `/api/dashboard/admin/analytics` | Booking and registration analytics | Administrator |
| `GET` | `/api/dashboard/admin/events` | Paginated event management | Administrator |
| `GET` | `/api/dashboard/admin/bookings` | Paginated booking review | Administrator |
| `GET` | `/api/dashboard/admin/attendees` | Confirmed attendee list | Administrator |
| `GET` | `/api/dashboard/admin/activity` | Recent lifecycle activity | Administrator |
| `GET` | `/api/dashboard/admin/waitlists` | Active waitlist demand | Administrator |
| `GET` | `/api/dashboard/admin/tickets/stats` | Ticket counts by status | Administrator |
| `POST` | `/api/dashboard/admin/tickets/verify` | Verify a ticket reference or QR token | Administrator |
| `POST` | `/api/dashboard/admin/tickets/check-in` | Record an eligible check-in | Administrator |
| `GET` | `/api/dashboard/admin/attendees/export` | Download event-scoped CSV (`eventId`) | Administrator |

### Interactive demo API

| Method | Endpoint | Purpose | Access |
| --- | --- | --- | --- |
| `POST` | `/api/demo/session` | Start an isolated `user` or `admin` demo | Public; rate-limited |
| `GET` | `/api/demo/workspace` | Read baseline and caller's workspace | Demo session |
| `POST`, `DELETE` | `/api/demo/bookings/:eventId` or `/api/demo/bookings/:bookingRef` | Create or remove simulated booking | User demo |
| `POST`, `DELETE` | `/api/demo/wishlist/:eventId` | Add or remove session wishlist item | User demo |
| `POST`, `DELETE` | `/api/demo/waitlist/:eventId` | Join or leave simulated waitlist | User demo |
| `POST` | `/api/demo/tickets/:ticketRef/present` | Prepare simulated QR pass | User demo |
| `GET` | `/api/demo/tickets/:ticketRef.pdf` | Download labeled fictional pass | User demo |
| `POST` | `/api/demo/admin/tickets/verify` | Verify labeled sample ticket | Admin demo |
| `POST` | `/api/demo/admin/tickets/check-in` | Simulate session-only check-in | Admin demo |
| `GET` | `/api/demo/admin/attendees/export` | Download fictional sample CSV | Admin demo |

## Project directory structure

```text
.
├── client/
│   ├── public/
│   │   ├── images/events/       # Local event photos and SVG fallback covers
│   │   └── images/cities/       # Local city photos
│   ├── scripts/                 # Theme, image, and filter checks
│   └── src/
│       ├── components/          # Shared UI, dashboards, and theme selector
│       ├── context/             # Authentication and appearance providers
│       ├── pages/               # Public, auth, user, and admin routes
│       └── index.css            # Semantic appearance tokens and shared styles
├── server/
│   ├── controllers/             # Auth, events, bookings, demos, dashboards
│   ├── middleware/              # Auth, roles, and rate limits
│   ├── models/                  # MongoDB/Mongoose schemas and indexes
│   ├── routes/                  # Express route declarations
│   ├── scripts/                 # Explicit local, cloud, and owner operations
│   ├── test/                    # Backend regression tests
│   └── utils/                   # OTP, Brevo, ticket, and safety helpers
├── docs/                        # Security, deployment, data, API, screenshots
├── Dockerfile                   # Multi-stage production image
├── compose.yaml                 # Isolated local production-style stack
├── render.yaml                  # Render service blueprint
└── README.md
```

## Local installation and setup

### Prerequisites

- Node.js 24 and its bundled npm.
- MongoDB for **local development only**, or the isolated Docker Compose stack below.
- Git. Docker Desktop is needed only for Docker-based local verification.

### Windows PowerShell

```powershell
git clone --branch eventora-enhancement https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-.git
Set-Location .\Eventora--Event-Management-Booking-Platform-
npm.cmd install
npm.cmd run install:all

# Create the ignored server/.env from the documented field names, then edit it
# for a local non-production database and a local-only random JWT secret.
Copy-Item .\server\.env.example .\server\.env

# Starts Express and Vite together; Ctrl+C stops both processes.
npm.cmd run dev
```

Vite is normally at `http://localhost:5173` and proxies `/api` to Express at `http://localhost:5000`. Check the backend using `Invoke-RestMethod http://localhost:5000/api/health`. Leave `VITE_API_URL` empty when using the Vite proxy.

The copied example contains placeholders and production-oriented values. Before starting locally, set `NODE_ENV=development`, point `MONGO_URI` only at a local or dedicated non-production database, and replace the JWT placeholder with a random local secret. Do not copy Render or production credentials into the file. In development, `MAIL_TRANSPORT=file` writes OTP messages under ignored `server/.local-mail/`; it does not send email.

### Linux and macOS

```sh
git clone --branch eventora-enhancement https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-.git
cd Eventora--Event-Management-Booking-Platform-
npm install
npm run install:all
cp server/.env.example server/.env
# Edit server/.env for development mode, a non-production MONGO_URI,
# and a random local JWT_SECRET before starting the application.
npm run dev
```

### Safe demonstration data

Validate the dataset without making a database connection:

```powershell
npm.cmd run test:dataset --prefix server
```

Writing fictional data is an explicit operation, not part of application startup. For a local disposable `eventora_demo` database, follow the target checks and seed steps in [`docs/demo-dataset.md`](docs/demo-dataset.md) or the isolated Docker instructions below. Never point a seed command at the live Atlas deployment.

## Environment configuration

The examples below are placeholders; no credentials belong in Git. Production secrets belong in Render environment settings. Local `.env` files are ignored.

| Variable | Required when | Example or default | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | Each environment | `development` / `production` | Production enables strict origin/secret validation and production mail behavior. |
| `PORT` | Runtime | `5000` locally; Render supplies its port | Integer from 1 to 65535. |
| `MONGO_URI` | Server startup | `<dedicated non-production MongoDB URI>` | Required; use a separate `eventora_demo` database and URL-encode URI credentials. |
| `JWT_SECRET` | Server startup | `<random local secret>` | Required; at least 32 characters in production. Never commit the value. |
| `APP_ORIGIN` | Production | `https://<render-host>.onrender.com` | Exact HTTPS origin; HTTP is allowed for loopback development/testing only. |
| `JWT_EXPIRES_IN` | Optional | `12h` | Accepted lifetime is 15 minutes to 7 days. |
| `DEMO_ENABLED` | Optional | `true` | Set to `false` to disable interactive demos. |
| `DEMO_SESSION_TTL_MINUTES` | Optional | `90` | Bounds: 5 to 1,440 minutes. |
| `DEMO_SESSION_RATE_LIMIT` | Optional | `8` | Demo starts per IP per minute; bounds: 1 to 60. |
| `EMAIL_PROVIDER` | Real email | `disabled` or `brevo` | Brevo and a verified sender are required for real email. |
| `BREVO_API_KEY` | When provider is `brevo` | `<Brevo API key>` | Secret; runtime environment only. |
| `EMAIL_FROM` | When using Brevo | `<verified sender address>` | Must be verified by the email provider. |
| `EMAIL_FROM_NAME` | Optional with Brevo | `Eventora` | Transactional email display name. |
| `EMAIL_FROM_VERIFIED` | When using Brevo | `true` after sender verification | Explicit configuration gate. |
| `OTP_RESEND_COOLDOWN_SECONDS` | Optional | `60` | Bounds: 30 to 600 seconds; OTPs last five minutes. |
| `MAIL_TRANSPORT` | Local development only | `file` | Local `.eml` capture is disabled in production. |
| `LOCAL_TEST_EMAIL_FROM` | Local file capture | `Eventora Local <eventora@localhost>` | Local-only display sender. |
| `VITE_API_URL` | Optional frontend development | Empty | Leave blank for Vite proxy. Never put server secrets in Vite variables. |
| `DEMO_DATABASE`, `DEMO_DATABASE_NAME` | Explicit seed commands only | `true`, `eventora_demo` | Never enable these on the Render application service. |

See [`server/.env.example`](server/.env.example), [`client/.env.example`](client/.env.example), and [`docs/deployment-guide.md`](docs/deployment-guide.md). Do not publish real `.env` or cloud-seed files.

## Docker deployment

The root Dockerfile has separate client-build, server-production-dependencies, and runtime stages. It uses committed lockfiles, packages local event and city photographs and PDF dependencies, excludes database files and local secrets, and runs `node server/server.js` as the unprivileged `node` user. Express serves the compiled frontend and API on one port. Render's dynamic `PORT` is supported; the container health check calls `/api/health`.

For an isolated local production-style stack on Docker Desktop:

```powershell
# Run once only when .local/eventora-docker.env does not exist.
npm.cmd run docker:env --prefix server
docker context use desktop-linux
docker compose --project-name eventora-stage4 --env-file .local/eventora-docker.env -f compose.yaml up -d --build
Invoke-RestMethod http://127.0.0.1:8088/api/health
```

Open `http://127.0.0.1:8088/`. Compose binds its web and disposable MongoDB test ports to loopback and stores the database in a named volume; it does not use host MongoDB ports 27017 or 27018. Follow [`docs/deployment-guide.md`](docs/deployment-guide.md) to seed only this disposable local database. Application startup never seeds data.

Stop the stack while preserving its named volume:

```powershell
docker compose --project-name eventora-stage4 --env-file .local/eventora-docker.env -f compose.yaml stop
```

`render.yaml` is a starting blueprint; `MONGO_URI`, `APP_ORIGIN`, Brevo credentials, and verified sender configuration are supplied through the Render dashboard, not YAML. Atlas stores durable records across service restarts. Render sleeps and cold starts depend on the selected hosting tier. See [`docs/deployment-guide.md`](docs/deployment-guide.md).

## Testing and quality assurance

These are the recorded Phase 5 verification results for release commit [`536db4a`](https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-/commit/536db4a):

- **Backend:** all 21 regression tests passed.
- **Frontend:** ESLint, Vite production build, theme preference and contrast, event filter, and image checks passed.
- **Theme/browser review:** 72 route/theme/viewport checks at 390, 768, 1440, and 1920 px; 36 screenshots; no horizontal overflow, browser exceptions, or broken images in the recorded review.
- **Images:** 109 URL cases checked, including event/city photography and local SVG fallback covers.
- **Dependency audit:** client and server production dependency audits reported zero vulnerabilities at audit time. The full frontend development dependency tree reported five moderate findings in its ESLint toolchain; no forced breaking upgrade was applied.
- **Docker:** production image built at approximately 308 MiB, ran as non-root, and the local production-style web and database containers reported healthy.
- **Rate limit observation:** intensive local browsing reached the existing per-IP HTTP request limit and returned HTTP 429. The limit was not weakened or bypassed.

These results describe the tested build and environment. They do not establish production scalability, full WCAG certification, or guaranteed future dependency security.

```powershell
npm.cmd test --prefix server
npm.cmd run lint --prefix client
npm.cmd run test:themes --prefix client
npm.cmd run test:theme-contrast --prefix client
npm.cmd run test:filters --prefix client
npm.cmd run test:images --prefix client
npm.cmd run build --prefix client
npm.cmd run test:dataset --prefix server
npm.cmd audit --omit=dev --prefix client
npm.cmd audit --omit=dev --prefix server
```

For production and Docker verification commands, see [`docs/local-runtime-verification.md`](docs/local-runtime-verification.md) and [`docs/deployment-guide.md`](docs/deployment-guide.md).

## Engineering decisions and trade-offs

- **Single Render service:** Express serves static React files and `/api` from the same origin, reducing deployment pieces and keeping production API calls relative. Vite's proxy remains for development.
- **Atomic inventory update:** A conditional single-document MongoDB update reserves seats only when enough capacity remains. A failed booking insert compensates the reservation, avoiding a multi-document transaction requirement.
- **Approval before tickets:** Requests begin pending. Admin transitions are conditional; tickets are issued only after approval. Manual payment status is bookkeeping only.
- **Session-scoped demos:** Per-visitor expiring documents separate simulated workspace changes from shared baseline and real records. The demo-start limiter is process-local for this single-service design.
- **Bearer-token authentication:** Middleware reloads the real user and role for protected routes; demos use a separate claim and route family. The browser stores bearer tokens in local storage rather than cookies.
- **Owner-run provisioning:** Production admin creation is a guarded local operation with database identity checks, email OTP, password hashing, and explicit confirmation instead of a public bootstrap endpoint.
- **Local assets:** Event imagery and fallback art are packaged with the application, avoiding runtime reliance on third-party image hosts. Credits are preserved separately.

## Known limitations

- Listings and seeded users/bookings are fictional. Synthetic accounts cannot log in.
- There is no payment processor. A booking waits for administrator review; a manual `paid` label is not proof of a transaction.
- User/admin demo bookings, tickets, check-ins, and exports are simulations, not valid real records.
- Camera-based QR scanning is not implemented. Organizers can verify a token or enter a ticket reference manually.
- Real registration and booking OTP require an owner-configured Brevo API key and verified sender. Guest browsing and demos do not require email.
- Demo and general request rate limits are process-local. Multi-instance deployment needs shared rate-limit storage.
- Render availability, cold starts, and restart behavior depend on the selected service plan; persistent records live in Atlas, not the container filesystem.
- Automated contrast checks cover defined tokens and common UI combinations; no independent full accessibility audit has been performed.

## Photography credits

Event photographs are locally stored contextual covers; the original photographers retain their rights. Eventora does not claim ownership. Photographer links, source pages, and license information are maintained in [`docs/photo-attributions.md`](docs/photo-attributions.md). Local SVG fallback artwork is documented in [`docs/image-assets.md`](docs/image-assets.md).

## Author and repository information

- **Author:** [Aman Yadav](https://github.com/aman07052005)
- **Repository:** [github.com/aman07052005/Eventora--Event-Management-Booking-Platform-](https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-)
- **Development branch:** `eventora-enhancement`
- **Documented application release:** [`536db4a`](https://github.com/aman07052005/Eventora--Event-Management-Booking-Platform-/commit/536db4a)
- **Deployment:** Render web service, MongoDB Atlas, Brevo transactional email API

The documentation does not claim a license; consult the repository owner before reuse.
