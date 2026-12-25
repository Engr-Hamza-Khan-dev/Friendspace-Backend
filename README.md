# FriendSpace — Backend

A modular monolithic **GraphQL** backend for the FriendSpace messaging and AI group summarization platform, built with **Node.js**, **Express**, **GraphQL Yoga**, **MongoDB**, **Clerk**, **Ably**, **xAI Grok**, and **Brevo SMTP**.

---

## Tech Stack

- **Runtime & Server**: Node.js (>= 20), Express 4
- **API Layer**: GraphQL (`graphql`, `graphql-yoga` at `/graphql`)
- **Database**: MongoDB Atlas with Mongoose 8
- **Authentication & Webhooks**: Clerk (`@clerk/express`, `svix` for webhook signature verification)
- **Real-Time Messaging**: Ably (`@ably/pubsub-server`)
- **AI Summarization**: xAI Grok API (`grok-3-mini`)
- **Transactional Email**: Brevo SMTP via `nodemailer`
- **Media Storage**: Cloudinary (signed upload endpoint)
- **Security & Observability**: Helmet, CORS, `express-rate-limit`, Zod, Pino (`pino`, `pino-http`)
- **Testing**: Vitest, Supertest
- **CI/CD**: GitHub Actions (`.github/workflows/ci-cd.yml`) + Vercel

---

## Project Structure

```text
src/
├── config/               # Environment validation (Zod), MongoDB, Clerk, Ably, Grok configs
├── graphql/              # GraphQL schema (SDL), resolvers, and Clerk auth context
├── middleware/           # Rate limiter, request logger, error handler, not-found handler
├── models/               # Mongoose schemas (User, Conversation, Message, Group, GroupMember, Friendship, FriendRequest, AISummary, Notification)
├── modules/              # Modular domain services & repositories (users, friends, conversations, messages, groups, ai-summary, notifications, realtime)
├── services/             # Shared services (ably.service.js, email.service.js, grok.service.js, user-sync.service.js)
├── utils/                # AppError, API response helpers, constants, pagination
├── app.js                # Express app + GraphQL Yoga + Clerk webhook + health check
└── server.js             # HTTP server entrypoint
```

---

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   PORT=5000
   NODE_ENV=development
   CLIENT_URL=http://localhost:3000

   MONGODB_URI=mongodb+srv://...
   CLERK_SECRET_KEY=sk_test_...
   CLERK_PUBLISHABLE_KEY=pk_test_...
   CLERK_WEBHOOK_SECRET=whsec_...
   ABLY_API_KEY=...
   XAI_API_KEY=xai-...
   XAI_MODEL=grok-3-mini

   SMTP_HOST=smtp-relay.brevo.com
   SMTP_PORT=587
   SMTP_USER=...
   SMTP_PASS=...
   SMTP_FROM=FriendSpace <noreply@friendspace.app>
   ```

3. **Run the server**:
   ```bash
   npm run dev
   ```

---

## Scripts

- `npm run dev` — Start development server with `nodemon`
- `npm start` — Start production server
- `npm test` — Run Vitest unit & integration tests
- `npm run test:watch` — Run Vitest in watch mode
