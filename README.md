# 🌐 Nexora — AI-Powered People Discovery Platform (v2)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://nexora-delta-ochre.vercel.app/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-GeoJSON-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Real--Time-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![Gemini AI](https://img.shields.io/badge/Google_Gemini-AI_&_Moderation-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white)](https://ai.google.dev/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

**A full-stack, AI-powered social discovery platform built with React, Node.js, Express.js, MongoDB (GeoJSON), Socket.IO, Gemini API, and Docker Compose.**

Nexora helps users discover nearby people through geographical proximity, embedding-based semantic matching, and natural-language search. Engineered across **30+ versioned REST APIs** using an **MVC + Service Layer** architecture, v2 pairs geospatial indexing and real-time Socket.IO messaging (with online presence and read receipts) with the **Orbit AI Concierge**, **Gemini multimodal screenshot moderation**, and a zero-friction **1-Click Demo Sandbox**.

> 🚀 **Try It Live (No Signup Required):** Launch [nexora-delta-ochre.vercel.app](https://nexora-delta-ochre.vercel.app/) and use the **1-Click Demo Sandbox** to explore discovery, messaging, and AI features immediately. *(Note: The Render backend may take ~30 seconds to wake up on the first request after inactivity.)*

---

## 📋 Table of Contents

- [Overview](#-overview)
- [What's New in v2](#-whats-new-in-v2)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Architecture Diagram](#-architecture-diagram)
- [Database EER Diagram](#-database-eer-diagram)
- [API Request Flow](#-api-request-flow)
- [Connection and Messaging Sequence](#-connection-and-messaging-sequence)
- [Project Structure](#-project-structure)
- [Dockerization](#-dockerization)
- [Deployment](#-deployment)
- [Installation](#-installation)
- [API Documentation](#-api-documentation)
- [Real-Time Messaging](#-real-time-messaging)
- [Security and Privacy](#-security-and-privacy)
- [API Testing](#-api-testing)
- [Screenshots](#-screenshots)
- [Development Progress](#-development-progress)
- [Author](#-author)

---

## 🌟 Overview

Discovering nearby people with aligned interests, learning objectives, or professional goals is difficult with rigid keyword filters alone. Nexora brings local geospatial discovery, AI-assisted semantic matching, purposeful connection workflows, and real-time messaging into one cohesive platform.

Users can explore nearby profiles by distance and intent, query for people in natural language via **Orbit AI Concierge**, manage connection requests, and chat in real time with live presence and read receipts. Administrators have a dedicated control plane with user management, application settings, and **Gemini-powered multimodal screenshot moderation** for reviewing reported evidence.

### Engineering Objectives

- **Hybrid geospatial + semantic discovery:** Combine MongoDB `2dsphere` spatial indexing (`$nearSphere`) with vector embeddings and natural-language search.
- **Applied AI in real workflows:** Integrate the Google Gemini API for conversational discovery (Orbit AI Concierge) and multimodal image moderation for admins.
- **Location privacy:** Separate discovery-location handling from sensitive user coordinates and restrict public response fields explicitly.
- **Production-grade auth & security:** Enforce short-lived JWT access tokens, refresh-token rotation in HTTP-only `SameSite=Strict` cookies, strict CORS, RBAC, and bcrypt password hashing.
- **Strict boundary validation:** Validate client payloads with Zod before requests reach controllers or services.
- **Layered, reproducible engineering:** Isolate routes, middleware, controllers, services, and models, backed by Docker Compose and Nginx for local-to-cloud parity.

---

## ⚡ What's New in v2

- **Embedding-Based Semantic Matching:** Ranks and surfaces compatible profiles by semantic similarity across bios, skills, interests, and goals—going beyond exact tag matches.
- **Natural-Language People Search & Orbit AI Concierge:** Allows users to describe who they want to meet in plain English and get context-aware recommendations.
- **Gemini Multimodal Screenshot Moderation:** Assists admins in evaluating uploaded report evidence screenshots for policy violations directly inside the moderation workflow.
- **Real-Time Presence & Read Receipts:** Upgraded Socket.IO messaging with live online/offline presence indicators and message read receipts.
- **1-Click Demo Sandbox:** Enables recruiters and first-time visitors to test the full platform instantly without creating an account from scratch.

---

## ✨ Key Features

### 🤖 AI & Semantic Discovery

- Embedding-based semantic profile matching across user interests, goals, and bios.
- Natural-language people search powered by the **Gemini API**.
- **Orbit AI Concierge** for guided, intent-driven discovery.
- Hybrid ranking combining proximity eligibility with semantic relevance.

### 📍 Geospatial Discovery

- Discover eligible users based on geographical proximity.
- GeoJSON `Point` coordinates using longitude-first ordering (`[longitude, latitude]`).
- MongoDB `2dsphere` spatial indexes with `$nearSphere` spherical distance queries.
- Configurable discovery radius from **2 km to 1000 km** with predefined presets.
- Explicit field projection to keep sensitive location metadata out of public responses.

### 💬 Real-Time Messaging & Presence

- Bidirectional real-time messaging via **Socket.IO**.
- Live **online presence** indicators and **read receipts**.
- Message history with cursor-based pagination and conversation latest-message tracking.
- Chat media attachments handled via Multer and Cloudinary.
- Strict server-side participant and connection authorization on both REST and Socket events.

### 🤝 Connection Management

- Send, accept, reject, cancel, and remove connection requests.
- Dedicated views for pending received requests, sent requests, and accepted connections.
- Server-enforced connection eligibility before opening conversations or messaging.
- Reverse connection request handling according to domain rules.

### 🛡️ Administrative Dashboard & AI Moderation

- **Gemini multimodal screenshot moderation** to analyze uploaded report evidence for admins.
- Admin dashboard with platform statistics and activity overview.
- User management, moderation notices with user acknowledgement, and report triage.
- Application-wide settings including registration availability and maintenance-mode controls.

### 🔐 Authentication, Security & Demo Sandbox

- User registration, login, refresh-token rotation, and logout workflows.
- **1-Click Demo Sandbox** for instant, frictionless exploration.
- JWT access tokens (15-minute lifetime) + rotating refresh tokens (7-day lifetime) stored in HTTP-only `SameSite=Strict` cookies.
- Role-Based Access Control (RBAC) separating User and Admin routes, strict CORS policy, bcrypt hashing, Zod runtime validation, and centralized error handling.

---

## 🛠 Tech Stack

| Category | Technologies | Responsibility |
| --- | --- | --- |
| **Frontend** | React, Tailwind CSS, JavaScript, Vite | Responsive UI, discovery feeds, chat, and admin console |
| **Backend** | Node.js, Express.js | 30+ versioned REST APIs and MVC + Service Layer logic |
| **AI & Moderation** | Google Gemini API, Embeddings | Semantic matching, natural-language search, Orbit AI Concierge, multimodal screenshot moderation |
| **Database** | MongoDB, Mongoose | Document persistence, indexing, and data modelling |
| **Geospatial** | GeoJSON, `2dsphere`, `$nearSphere` | Indexed proximity discovery (2 km – 1000 km) |
| **Real-Time** | Socket.IO | Bidirectional chat, online presence, and read receipts |
| **Auth & Security** | JWT, HTTP-only Cookies, RBAC, bcrypt, Strict CORS | Rotating session lifecycle, password hashing, and access control |
| **Validation & Logging** | Zod, Winston | Boundary payload validation and structured diagnostics |
| **Media Storage** | Multer, Cloudinary | Profile image, chat attachment, and report evidence uploads |
| **Containerization & Cloud** | Docker, Docker Compose, Nginx, Vercel, Render | Multi-container local stack and cloud deployment |

---

## 🏗 Architecture Diagram

Nexora follows an **MVC + Service Layer** architecture alongside real-time Socket.IO and Gemini AI services. Separating HTTP transport, domain rules, AI orchestration, and persistence keeps every module testable and maintainable.

<p align="center">
  <img
    src="docs/images/nexora-architecture.png"
    alt="Nexora system architecture diagram"
    width="100%"
  />
</p>

### Layer Responsibilities

| Layer | Responsibility |
| --- | --- |
| **Routes** | Define versioned `/api/v1` HTTP endpoints and middleware chains |
| **Middleware** | Authenticate JWT/Admin sessions, enforce RBAC & maintenance mode, validate Zod schemas, and handle uploads |
| **Controllers** | Parse validated requests, invoke services, and format standardized API responses |
| **Services** | Implement auth, geospatial + semantic discovery, connections, messaging, notifications, and admin workflows |
| **AI Services** | Generate embeddings, process natural-language search / Orbit AI Concierge queries, and run Gemini screenshot moderation |
| **Models** | Define Mongoose schemas, indexes (`2dsphere`), and database persistence |
| **Socket.IO** | Authenticate socket handshakes and deliver real-time messages, online presence, and read receipts |
| **MongoDB** | Persist users, embeddings/profiles, connections, conversations, messages, reports, and settings |

**Architectural principle:** Controllers coordinate requests; services enforce business rules; models handle persistence. Socket events enforce the same participant and access-control guarantees as REST endpoints.

---

## 📊 Database EER Diagram

The following diagram illustrates the logical relationships between Nexora's core application entities in MongoDB.

<p align="center">
  <img
    src="docs/images/nexora-database-eer.png"
    alt="Nexora database entity relationship diagram"
    width="100%"
  />
</p>

### Data Model Responsibilities

- **Users:** Identity, profile attributes, interests/goals, account state, embedding/discovery metadata, and GeoJSON coordinates.
- **Connections:** Requester, recipient, connection pair, and relationship status.
- **Conversations:** Conversation identity, participants, and latest-message metadata.
- **Messages:** Sender, conversation association, text/attachments, and read-receipt state.
- **Reports & Moderation Notices:** User-submitted reports, evidence references, AI moderation output, and admin notices.
- **Admin Settings:** Platform-wide configuration such as registration and maintenance toggles.

### Geospatial Indexing & Location Privacy

Discovery coordinates are stored as GeoJSON `Point` objects with **longitude first**:

```json
{
  "type": "Point",
  "coordinates": [77.5946, 12.9716]
}
```

Nexora separates public discovery location fields from sensitive user location metadata and uses explicit field selection so private coordinates, password hashes, and refresh tokens are never leaked in discovery responses.

---

## 🔄 API Request Flow

This diagram illustrates how requests flow through Nexora's React frontend, Express middleware, controllers, service layer, and MongoDB—including authentication, Zod validation, and centralized error handling.

<p align="center">
  <img
    src="docs/images/nexora-api-request-flow.png"
    alt="Nexora API request flow diagram"
    width="100%"
  />
</p>

### Why This Design?

- Authentication, RBAC, and Zod validation execute before any domain logic runs.
- Controllers stay thin and focused on HTTP translation.
- Services encapsulate reusable business rules and AI integrations.
- All unhandled exceptions route cleanly through a centralized error handler.

---

## 📈 Connection and Messaging Sequence

This sequence illustrates Nexora's connection-request lifecycle, acceptance, conversation creation, and message exchange across REST and real-time Socket.IO delivery.

<p align="center">
  <img
    src="docs/images/nexora-connection-messaging.png"
    alt="Nexora connection and messaging sequence diagram"
    width="100%"
  />
</p>

---

## 📁 Project Structure

```text
nexora/
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── docs/                         # Module-level architecture & API specs
│   │   ├── admin-management/
│   │   ├── authentication/
│   │   ├── connection-management/
│   │   ├── database/
│   │   ├── message-management/
│   │   ├── notification-management/
│   │   ├── settings-management/
│   │   └── user-management/
│   ├── logs/                         # Winston application logs
│   ├── scripts/
│   │   └── createAdmin.js            # Admin bootstrap script
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js           # MongoDB connection setup
│   │   ├── controllers/              # User, auth, messaging, AI & admin controllers
│   │   ├── middleware/               # Auth, Admin RBAC, Zod validation, uploads & maintenance
│   │   ├── models/                   # Mongoose schemas & geospatial indexes
│   │   ├── routes/                   # Versioned /api/v1 user & admin route modules
│   │   ├── services/                 # Domain services, Gemini AI, embeddings & Cloudinary
│   │   ├── socket/
│   │   │   ├── presence.js           # Real-time online presence tracking
│   │   │   ├── socket.js             # Socket.IO server & event handlers
│   │   │   └── socket.middleware.js  # Socket authentication guard
│   │   ├── utils/                    # ApiError, ApiResponse, asyncHandler, logger, cookies
│   │   ├── validations/              # Zod request validation schemas
│   │   ├── app.js                    # Express app, strict CORS & route mounting
│   │   └── server.js                 # HTTP + Socket.IO server entry point
│   ├── .env.example
│   ├── package.json
│   └── README.md
│
├── docs/
│   └── images/
│       ├── nexora-api-request-flow.png
│       ├── nexora-architecture.png
│       ├── nexora-connection-messaging.png
│       └── nexora-database-eer.png
│
├── frontend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf                    # Production SPA routing config
│   ├── public/
│   ├── src/
│   │   ├── components/               # Admin, Auth, Landing (Hero3D), Layout & AI UI
│   │   ├── context/                  # AuthContext & AdminAuthContext
│   │   ├── pages/                    # Public, Auth, User & Admin pages
│   │   ├── services/                 # Frontend API clients
│   │   ├── socket/
│   │   │   └── socket.js             # Frontend Socket.IO client
│   │   ├── utils/                    # Location & profile completion helpers
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── screenshots/                      # Application UI screenshots
├── docker-compose.yml                # Multi-container orchestration
└── README.md
```

---

## 🐳 Dockerization

Nexora is fully containerized with separate Dockerfiles for the frontend and backend, orchestrated via **Docker Compose** for consistent local execution.

| Service | Technology | Container Port | Host Port |
| --- | --- | ---: | ---: |
| **Frontend** | React (Multi-stage build) + Nginx | 80 | 8080 |
| **Backend** | Node.js + Express.js + Socket.IO | 5000 | 5000 |

MongoDB Atlas, Cloudinary, and the Gemini API connect as external services via environment configuration.

### Run Nexora with Docker Compose

```bash
# 1. Clone the repository
git clone [https://github.com/Komala-L/nexora.git](https://github.com/Komala-L/nexora.git)
cd nexora

# 2. Configure backend/.env (see Installation section below)

# 3. Build and start containers
docker compose up -d --build

# 4. Verify running services
docker compose ps
```

- **Frontend:** `http://localhost:8080`
- **Backend:** `http://localhost:5000`

### Useful Docker Commands

```bash
docker compose logs -f backend      # Stream backend logs
docker compose logs -f frontend     # Stream Nginx frontend logs
docker compose up -d --build        # Rebuild after code changes
docker compose down                 # Stop and remove containers
```

---

## 🚀 Deployment

| Component | Platform |
| --- | --- |
| **Frontend** | Vercel |
| **Backend & Socket.IO** | Render |
| **Database** | MongoDB Atlas |
| **AI & Moderation** | Google Gemini API |
| **Media Storage** | Cloudinary |

- **Live Application:** [https://nexora-delta-ochre.vercel.app/](https://nexora-delta-ochre.vercel.app/)
- **Backend Service:** [https://nexora-backend-iboh.onrender.com](https://nexora-backend-iboh.onrender.com)

All production secrets are managed through Vercel and Render environment dashboards; no credentials are committed to source control.

---

## ⚙️ Installation

### Prerequisites

- Node.js `v18+` and npm
- MongoDB (local instance or MongoDB Atlas)
- Google Gemini API key (for AI search, semantic matching, and multimodal moderation)
- Cloudinary account (for profile images, chat attachments, and report evidence)

### 1. Clone the Repository

```bash
git clone [https://github.com/Komala-L/nexora.git](https://github.com/Komala-L/nexora.git)
cd nexora
```

### 2. Setup & Run Backend

```bash
cd backend
npm install
```

Create `backend/.env` based on `backend/.env.example`:

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173

MONGODB_URI=mongodb://localhost:27017/nexora

JWT_SECRET=your_32_char_access_secret_change_me
JWT_REFRESH_SECRET=your_32_char_refresh_secret_change_me
JWT_ACCESS_TOKEN_EXPIRY=15m
JWT_REFRESH_TOKEN_EXPIRY=7d

GEMINI_API_KEY=your_google_gemini_api_key

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

Start the backend server:

```bash
npm run dev
```

### 3. Setup & Run Frontend

Open a second terminal at the repository root:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend development server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

### Environment Variable Reference

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime environment (`development` / `production`) |
| `PORT` | Backend HTTP & Socket.IO listening port |
| `CLIENT_URL` | Allowed frontend origin for strict CORS |
| `MONGODB_URI` | MongoDB / MongoDB Atlas connection string |
| `JWT_SECRET` | Access-token signing secret |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret |
| `JWT_ACCESS_TOKEN_EXPIRY` | Short-lived access-token lifetime (default `15m`) |
| `JWT_REFRESH_TOKEN_EXPIRY` | Rotating refresh-token lifetime (default `7d`) |
| `GEMINI_API_KEY` | Google Gemini API key for embeddings, Orbit AI Concierge & screenshot moderation |
| `CLOUDINARY_*` | Media upload credentials for images, attachments & evidence |
| `VITE_API_BASE_URL` | Backend base URL used by the React frontend |

---

## 📡 API Documentation

Nexora exposes **30+ versioned REST endpoints** under `/api/v1`. Protected routes require valid JWT authentication, and admin routes enforce Admin RBAC middleware.

### Authentication — `/api/v1/auth`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Public (subject to settings) | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user & issue HTTP-only JWT cookies |
| `POST` | `/api/v1/auth/refresh-token` | Refresh cookie | Rotate refresh token & issue new access token |
| `POST` | `/api/v1/auth/logout` | Authenticated | Invalidate session & clear auth cookies |

### Users, Discovery & AI Search — `/api/v1/users`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/users/me` | Authenticated | Retrieve current authenticated user |
| `PATCH` | `/api/v1/users/profile` | Authenticated | Update user profile & refresh matching data |
| `PATCH` | `/api/v1/users/profile/image` | Authenticated | Upload profile image via Multer + Cloudinary |
| `DELETE` | `/api/v1/users/profile/image` | Authenticated | Remove current profile image |
| `PATCH` | `/api/v1/users/location` | Authenticated | Update user GeoJSON discovery location |
| `GET` | `/api/v1/users/nearby` | Authenticated | `$nearSphere` geospatial proximity discovery |
| `GET` | `/api/v1/users/discover` | Authenticated | Hybrid spatial + semantic profile discovery |
| `GET` | `/api/v1/users/search` | Authenticated | Keyword & natural-language people search |
| `GET` | `/api/v1/users/:userId/presence` | Authenticated | Retrieve a user's live online presence |
| `GET` | `/api/v1/users/:userId` | Authenticated | Retrieve a public user profile |
| `POST` | `/api/v1/users/:userId/report` | Authenticated | Submit user report with up to 3 evidence screenshots |
| `GET` | `/api/v1/users/moderation-notices` | Authenticated | Retrieve moderation notices for current user |
| `PATCH` | `/api/v1/users/moderation-notices/:noticeId/acknowledge` | Authenticated | Acknowledge a moderation notice |

> 💡 *v2 AI modules (Orbit AI Concierge, semantic embeddings, and 1-Click Demo Sandbox) integrate directly alongside these discovery and authentication flows. Refer to `backend/docs/` for module-level request/response contracts.*

### Connections — `/api/v1/connections`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/connections/requests/:userId` | Authenticated | Send a connection request |
| `PATCH` | `/api/v1/connections/requests/:connectionId/accept` | Authenticated | Accept a pending connection request |
| `PATCH` | `/api/v1/connections/requests/:connectionId/reject` | Authenticated | Reject a pending connection request |
| `DELETE` | `/api/v1/connections/requests/:connectionId` | Authenticated | Cancel an outgoing pending request |
| `GET` | `/api/v1/connections` | Authenticated | List accepted connections |
| `GET` | `/api/v1/connections/requests/received` | Authenticated | List received pending requests |
| `GET` | `/api/v1/connections/requests/sent` | Authenticated | List sent pending requests |
| `GET` | `/api/v1/connections/requests/received/count` | Authenticated | Get pending received-request count |
| `DELETE` | `/api/v1/connections/:connectionId` | Authenticated | Remove an accepted connection |

### Conversations & Messages — `/api/v1/conversations` & `/api/v1/messages`

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/v1/conversations/:userId` | Authenticated | Start or fetch conversation with an accepted connection |
| `GET` | `/api/v1/conversations` | Authenticated | List user's conversations |
| `GET` | `/api/v1/conversations/:conversationId` | Authenticated | Retrieve conversation metadata |
| `POST` | `/api/v1/messages/attachments` | Authenticated | Upload chat attachment to Cloudinary |
| `POST` | `/api/v1/messages/:conversationId` | Authenticated | Send & persist a message |
| `GET` | `/api/v1/messages/:conversationId` | Authenticated | Retrieve cursor-paginated message history |

### Notifications, Settings & Security

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/v1/notifications` | Authenticated | List notifications |
| `GET` | `/api/v1/notifications/unread-count` | Authenticated | Retrieve unread notification count |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Mark all notifications as read |
| `PATCH` | `/api/v1/notifications/:notificationId/read` | Authenticated | Mark a single notification as read |
| `GET` | `/api/v1/settings` | Authenticated | Retrieve user preferences |
| `PATCH` | `/api/v1/settings` | Authenticated | Update user preferences |
| `DELETE` | `/api/v1/settings/account` | Authenticated | Delete user account |
| `PATCH` | `/api/v1/security/password` | Authenticated | Change account password |

### Administration (RBAC Protected) — `/api/v1/admin/*`

| Area | Endpoints |
| --- | --- |
| **Admin Auth** | `POST /admin/auth/login`, `POST /admin/auth/refresh-token`, `POST /admin/auth/logout`, `GET /admin/auth/me` |
| **Admin Users & Analytics** | `GET /admin/users`, `GET /admin/users/stats`, `GET /admin/users/activity`, `GET /admin/users/:userId` |
| **Admin Reports & Gemini Moderation** | `GET /admin/reports`, `PATCH /admin/reports/:reportId`, `GET /admin/reports/:reportId/evidence/:evidenceIndex` |
| **Admin Settings** | `GET /admin/settings`, `PATCH /admin/settings` |

### Common HTTP Status Codes

| Status | Meaning |
| --- | --- |
| `400 Bad Request` | Zod validation failure or malformed payload |
| `401 Unauthorized` | Missing, expired, or invalid authentication token |
| `403 Forbidden` | Insufficient role permissions or non-participant access |
| `404 Not Found` | Requested entity does not exist |
| `429 Too Many Requests` | Rate limit exceeded |
| `500 Internal Server Error` | Unexpected server error |

---

## 💬 Real-Time Messaging

Nexora's Socket.IO layer delivers low-latency communication with strict access guarantees:

- Authenticated socket handshakes via `socket.middleware.js`.
- Live **online/offline presence** tracking across active user sessions (`presence.js`).
- Real-time **read receipts** synchronized with persisted message state (`messageReceipt.service.js`).
- Server-side verification of accepted connections and conversation membership before broadcasting events.
- Durable MongoDB persistence paired with cursor-based pagination for fast history loading.

---

## 🛡️ Security and Privacy

| Concern | Control |
| --- | --- |
| **Password storage** | bcrypt password hashing |
| **Session authentication** | 15-min JWT access tokens + 7-day rotating refresh tokens |
| **Token protection** | HTTP-only cookies with `SameSite=Strict` |
| **Cross-origin policy** | Strict CORS restricted to trusted `CLIENT_URL` origins |
| **Input validation** | Zod runtime schema validation at request boundaries |
| **Access control** | User vs. Admin RBAC middleware + conversation participant checks |
| **Location privacy** | Isolated discovery location field & explicit response projections |
| **Trust & Safety** | User reporting with evidence uploads + Gemini multimodal screenshot moderation |

---

## 📮 API Testing

Postman collections verify end-to-end API behavior across five test suites:

- **Authentication & Demo Sandbox:** Registration, login, refresh-token rotation, logout, restricted accounts, and 1-Click Demo session handling.
- **Spatial & AI Discovery:** Radius boundary checks (`2 km – 1000 km`), `$nearSphere` accuracy, semantic/natural-language search, and sensitive-field redaction. - **Connections & Real-Time Chat:** Request lifecycle, participant-only access enforcement, cursor pagination, presence, and read receipts. - **Admin & AI Moderation:** Registration toggles, maintenance mode, evidence retrieval, and Gemini screenshot moderation responses.  ---  ## 📸 Screenshots  ### Authentication  \vert{} Login \vert{} Registration \vert{} \vert{} --- \vert{} --- \vert{} \vert{} ![Nexora Login](screenshots/login.png) \vert{} ![Nexora Registration](screenshots/register.png) \vert{}  ### Core Application  **Home Dashboard**  ![Nexora Home Dashboard](screenshots/home.png)  **Profile and Interests**  ![Nexora Profile](screenshots/profile.png)  **Connections**  ![Nexora Connections](screenshots/connections.png)  **Messaging**  ![Nexora Messaging](screenshots/messages.png)  ### Administration  **Admin Dashboard**  ![Nexora Admin Dashboard](screenshots/admin-dashboard.png)  **User Management**  ![Nexora Admin User Management](screenshots/admin-users.png)  **Reports and Settings**  \vert{} Reports \vert{} Settings \vert{} \vert{} --- \vert{} --- \vert{} \vert{} ![Nexora Admin Reports](screenshots/admin-reports.png) \vert{} ![Nexora Admin Settings](screenshots/admin-settings.png) \vert{}  ---  ## 🧪 Development Progress  - ✅ Full-stack React + Tailwind CSS frontend and Node.js + Express backend (30+ REST APIs) - ✅ JWT access/refresh-token rotation in HTTP-only `SameSite=Strict` cookies & strict CORS - ✅ Zod runtime payload validation & centralized error handling - ✅ MongoDB `2dsphere` GeoJSON geospatial discovery (`$nearSphere`)
- ✅ Embedding-based semantic profile matching
- ✅ Natural-language people search & **Orbit AI Concierge** (Gemini API)
- ✅ Real-time Socket.IO messaging with **online presence**, **read receipts**, and cursor pagination
- ✅ Admin dashboard with **Gemini multimodal screenshot moderation**
- ✅ **1-Click Demo Sandbox** for instant recruiter/visitor exploration
- ✅ Dockerized multi-container setup (React/Nginx + Express) via Docker Compose
- ✅ Cloud deployment on Vercel (Frontend), Render (Backend), MongoDB Atlas, and Cloudinary

---

## 👩‍💻 Author

**Komala L.** — Full Stack & Agentic AI Engineer · Bengaluru, India

- **Portfolio:** [komala-l-portfolio.vercel.app](https://komala-l-portfolio.vercel.app/)
- **GitHub:** [github.com/Komala-L](https://github.com/Komala-L)
- **LinkedIn:** [linkedin.com/in/komala-l-dev](https://www.linkedin.com/in/komala-l-dev/)
- **Project:** [github.com/Komala-L/nexora](https://github.com/Komala-L/nexora)

---

## 📜 License

Copyright © 2026 Komala L. All rights reserved.