# MENTOR ONLINE TECH

A Node.js and Express foundation for the MENTOR ONLINE TECH platform.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and adjust local settings if needed.
4. Run `npm start`.
5. Open `http://localhost:3000`.

## Deploy on Render

Create a **Web Service** connected to this repository.

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Health check path: `/health`

Set environment variables in Render, not in GitHub. Never commit passwords, API keys, payment credentials or private tokens.

## Current implementation status

This repository currently contains a landing page and a basic Express server. It is a foundation, not a complete SaaS hosting platform.

The following are not enabled yet:
- Customer registration, login and secure multi-tenant accounts
- Database and persistent project storage
- M-Pesa STK Push, callback verification and subscription activation
- Registrar availability checks and domain purchasing workflow
- Isolated customer application hosting, publishing, SSL and custom DNS
- Production admin dashboard and audit logging

The API intentionally returns a clear unavailable response for payment, domain ordering and publishing until their secure integrations are implemented. The displayed plan prices and features are proposals and must not be treated as active paid services.

## Domain pricing proposal

Customer price = registrar cost + KSh 200 + 5% of registrar cost.

This is a proposed gross margin calculation. Payment charges, taxes and operating costs are not included.

## Security before launch

Use a managed database, secure authentication, server-side authorization, verified payment callbacks, encrypted secrets, backups, monitoring, abuse controls and isolated per-customer runtimes. Never execute untrusted customer code directly inside the main web server process.


## Customer and administrator previews

- Customer account page: `/account`
- Customer workspace preview: `/dashboard`
- Separate admin control-centre preview: `/mentor-control`

These are interface previews only. They are not protected account areas until authentication, database policies and server-side authorization are configured.

## Full implementation plan

See [PLATFORM-ROADMAP.md](./PLATFORM-ROADMAP.md) for the account security requirements, email/SMS two-step verification design, M-Pesa, domains, hosting architecture, admin modules and launch sequence.
