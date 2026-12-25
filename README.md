# LocalFixr

A full-stack hyperlocal service marketplace connecting customers with nearby service professionals, from discovery and booking through communication, service tracking, billing and reviews.

**[Live product](http://localfixr.site/)**

## The problem

Finding and coordinating trustworthy local service providers can involve multiple calls, unclear service status and fragmented communication. LocalFixr brings the service journey into a single interface for customers, providers and marketplace administrators.

## Features

| Workflow | Implementation |
| --- | --- |
| Customer | Discover providers, view profiles, request a booking, track progress and leave reviews |
| Service provider | Manage profile and incoming bookings, update job stages, communicate and submit final bills |
| Administrator | Manage users, providers, orders, complaints and reviews |
| Authentication | Email/password authentication and Google sign-in with role-based application routes |
| Location | Browser geolocation, OpenStreetMap geocoding and Leaflet maps |
| Real-time events | Socket.IO messaging, location updates and notifications |
| Billing | Booking bill confirmation and a prototype payment workflow |
| Mobile | Responsive React UI and Capacitor Android configuration |

The repository also contains a photo diagnosis interface. Its current diagnosis logic is simulated; it is not a deployed computer-vision model. Payment verification in this source snapshot should be treated as a prototype, not a confirmed production payment-gateway integration.

## Architecture

```mermaid
flowchart LR
    U["Customer / provider / admin"] --> A["React + Vite frontend"]
    M["Capacitor Android shell"] --> A
    A -->|REST API| E["Express backend"]
    A <-->|Socket.IO events| S["Real-time messaging and tracking"]
    S --> E
    E --> DB[("MongoDB / Mongoose")]
    A --> G["OpenStreetMap / Leaflet"]
    E --> O["Google sign-in verification"]
    E --> N["Notification and verification services"]
```

## Technology stack

- **Frontend:** React 19, Vite, React Router, React Context, Leaflet and Socket.IO client
- **Backend:** Node.js, Express 5, Mongoose, Socket.IO, bcrypt and JWT
- **Integrations:** Google sign-in, OpenStreetMap/Nominatim and configurable messaging and email services
- **Mobile:** Capacitor Android
- **CI:** GitHub Actions frontend build workflow

## Repository structure

```text
src/
  components/       Reusable booking, tracking, billing and chat interfaces
  context/          Authentication, language and theme state
  pages/            Customer, provider, administrator and public routes
  utils/            Location, validation and related utilities
server/
  middleware/       Request authentication
  models/           MongoDB schemas
  routes/           REST endpoints
  services/         Notification and verification integrations
  utils/            Server-side validation
  server.js         Express and Socket.IO entry point
android/            Capacitor Android project
android-app/        Additional Android project files
.github/workflows/  Frontend build workflow
```

## Local development

### Prerequisites

- Node.js 22.12+ (the Vite dependency also supports Node.js 20.19+)
- npm
- A dedicated local or development MongoDB instance
- A Google OAuth client ID if testing Google sign-in

### Installation

From the project root:

```bash
npm ci
npm --prefix server ci
```

For the frontend, create a root `.env` file using development-only values:

```dotenv
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-development-google-client-id
```

For the backend, create `server/.env`:

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/localfixr_dev
JWT_SECRET=replace-with-a-unique-random-secret-at-least-32-characters
GOOGLE_CLIENT_ID=your-development-google-client-id
CLIENT_URL=http://localhost:5173
```

Do not commit environment files or connect the development instance to a production database. Optional notification and verification integrations require their own environment configuration.

To create a development administrator, set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env and run `npm --prefix server run bootstrap-admin`. This is an explicit operation; startup never creates or deletes accounts.

Start the frontend and backend:

```bash
npm run dev:all
```

Open the local URL printed by Vite, usually http://localhost:5173.

Build the frontend:

```bash
npm run build
```

Build and sync web assets to the Capacitor Android project:

```bash
npm run sync:android
```

## Verification checklist

Use a test account and a development database.

- Register or sign in to a customer account and verify the appropriate role view.
- Search for a provider and create a test booking.
- Sign in as a provider and update the booking stage.
- Check the booking views, chat, notifications and location events.
- Try denied location permission and unavailable API conditions.
- Verify that unauthenticated users cannot access protected REST routes.
- Confirm billing and review behavior without sending real payments.

The portfolio snapshot includes Node.js unit tests for booking participant access and coordinate validation. Run them with `npm --prefix server test`. Full database, browser and third-party integration tests remain necessary.

## Project status and limitations

Development snapshot of a team project. This portfolio copy requires explicit JWT and database configuration, removes automatic account seeding and database cleanup, and adds booking participant checks for chat and real-time rooms. These changes need integration testing and independent security review before any production deployment. Use a development database and confirm the intended behavior of payment and verification flows. The photo diagnosis UI and mock payment functionality must not be represented as production AI or payment integrations.

## Team and contributions

[Ayush Rana](https://github.com/ayush872005) and [Aryan Malik](https://github.com/aryy005) built LocalFixr together. Ayush focused primarily on backend development. This repository is a separate project snapshot with updated configuration, access checks and tests. See the [original team repository](https://github.com/aryy005/local-service-app) for the earlier development history.
