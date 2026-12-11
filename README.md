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

## Supabase account connection

The customer account page now uses Supabase Auth in the browser:
- `SUPABASE_URL` — Supabase project URL.
- `SUPABASE_ANON_KEY` — public anon/publishable key. It is returned by `/api/config` for the browser client.
- `SUPABASE_SERVICE_ROLE_KEY` — kept server-side only; this current account flow does not use it.

The account page supports email/password registration and sign-in. With **Confirm email** enabled in Supabase, new customers receive an email confirmation link before they can sign in. The profile trigger should copy `full_name` and `phone` from the user's auth metadata into `public.profiles`.

The customer dashboard checks for a valid Supabase user session before showing its current placeholder workspace. This is only a sign-in gate for a page that contains no private customer data yet. Any future customer data API must verify the user's access token on the server and enforce Row Level Security (RLS) in Supabase.

SMS second-factor verification is **not active**. It requires a configured SMS provider and a tested verification flow. Do not describe the current setup as two-factor authentication until both channels have been implemented and tested.

## Current implementation status

Implemented:
- Public marketing homepage and proposed annual plans.
- Supabase email/password registration and sign-in UI.
- Email confirmation redirect configured through the account page.
- Supabase public client configuration endpoint.
- Customer workspace session check (workspace content remains a placeholder).
- Express health endpoint and platform readiness endpoint.

Not implemented or production-ready:
- SMS second-factor verification and account recovery hardening.
- Server-side protected customer APIs and admin authentication/authorization.
- M-Pesa STK Push, verified callbacks and subscription activation.
- Registrar availability checks and domain purchasing workflow.
- Isolated customer application hosting, publishing, SSL, custom DNS and resource quotas.
- Production backups, monitoring, abuse controls and security review.

The displayed plan prices and features are proposals and must not be treated as active paid services.

## Domain pricing proposal

Customer price = registrar cost + KSh 200 + 5% of registrar cost.

This is a proposed gross margin calculation. Payment charges, taxes and operating costs are not included.

## Security before launch

Use managed authentication, server-side authorization, database Row Level Security, verified payment callbacks, encrypted secrets, backups, monitoring, abuse controls and isolated per-customer runtimes. Never execute untrusted customer code directly inside the main web server process.

## Customer and administrator pages

- Customer account page: `/account`
- Customer workspace: `/dashboard` (placeholder; session check only)
- Separate admin control-centre preview: `/mentor-control` (not protected or production-ready)

See [PLATFORM-ROADMAP.md](./PLATFORM-ROADMAP.md) for the remaining implementation plan.
