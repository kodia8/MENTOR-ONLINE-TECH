# MENTOR ONLINE TECH — Platform Roadmap

## Product direction

A multi-tenant platform where customers can create websites and applications, manage projects, request domains, and eventually publish projects through MENTOR-managed hosting. Customers should not need their own GitHub or Render accounts.

## Current repository status

Implemented as a frontend/server foundation:
- Public marketing homepage and proposed annual plans.
- Customer account screen preview with email and SMS code entry.
- Customer workspace preview.
- Separate administrator control-centre preview.
- Express health endpoint and platform information endpoint.
- Explicit unavailable responses for services that are not integrated.

Not implemented or production-ready:
- Customer authentication or database persistence.
- Delivery of email/SMS one-time codes.
- Secure admin authentication and permissions.
- M-Pesa payments, verified callbacks, subscription updates.
- Registrar domain availability, purchasing, DNS automation.
- Project file storage, build workers, sandboxed application hosting.
- Customer publishing, custom domains, SSL, backups and monitoring.

## Customer account and security requirements

1. Register with name, email, phone and password.
2. Verify email and phone ownership before activating the account.
3. Hash passwords with a modern password hashing algorithm; never store plaintext passwords.
4. Login checks password, then requires separate email and SMS one-time codes.
5. Codes must be generated server-side, stored as hashes, expire quickly, be single-use, and have resend and attempt limits.
6. Protect login, registration, resend and verification routes with rate limits and abuse monitoring.
7. Use secure, HttpOnly, SameSite cookies, HTTPS, CSRF protections where applicable, session expiry and logout.
8. Admin routes require server-side role checks, mandatory two-step verification, audit events and least privilege.
9. Never trust a role, plan, payment state or user ID supplied by the browser.

## Suggested integrations to configure after Supabase

- Supabase Auth and Postgres for identity and relational data.
- Email provider (for example Resend or another transactional email provider) for verification messages.
- SMS provider (for example Africa's Talking or another approved provider) for Kenyan SMS delivery.
- Safaricom Daraja for STK Push and callback verification.
- Domain registrar or reseller API for accurate availability and cost; manual admin purchase workflow may be used initially.
- Object storage for customer uploads and backups.
- Isolated build and runtime infrastructure for customer applications.

Do not put provider secrets in GitHub or browser code. Add them only as protected Render environment variables.

## Plans and resource policy proposal

- Free: KSh 0/year, proposed 1 GB storage allowance.
- Starter: KSh 2,500/year.
- Business: KSh 4,500/year.
- Pro: KSh 7,500/year.

Storage is not unlimited bandwidth, CPU, RAM, database capacity or build minutes. Define and enforce separate quotas before launch. Paid features are proposals until implemented.

## Domain pricing proposal

Customer price = verified registrar cost + KSh 200 + 5% of registrar cost.

Gross margin estimate = customer price - registrar cost. It excludes payment fees, taxes, refunds, support and operating costs. Do not confirm availability or registration until the registrar confirms it.

## Domain order states

PENDING PAYMENT → PAID → AWAITING PURCHASE → REGISTERED → CONNECTED.

Only verified payment callbacks may mark an order paid. An administrator records registrar confirmation and DNS/SSL progress.

## Admin modules

- Customer accounts and verification status.
- Domain orders, registrar cost, selling price and gross margin.
- Payment ledger and subscription management.
- Plan catalogue and resource quotas.
- Announcements and support requests.
- Audit log, account status and admin permissions.
- Hosting operations, deployments, resource use, backups and abuse controls.

## Safe deployment sequence

1. Configure Supabase project, database schema, Auth and row-level security.
2. Configure transactional email and SMS providers.
3. Implement and test two-channel verification and recovery.
4. Implement protected admin roles and audit logging.
5. Integrate M-Pesa test environment and verify callbacks.
6. Implement domain order management and manual registrar fulfilment.
7. Build customer project storage, isolated builds and runtime quotas.
8. Add domain connection, TLS, backups, monitoring and incident response.
9. Test access isolation, rate limits, restore procedures and payment reconciliation before production launch.
