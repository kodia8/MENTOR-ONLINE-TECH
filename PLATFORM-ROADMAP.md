# MENTOR ONLINE TECH — Platform Roadmap

## Product direction

A multi-tenant platform where customers can create websites and applications, manage projects, request domains, and eventually publish projects through MENTOR-managed hosting. Customers should not need their own GitHub or Render accounts.

## Implemented in the current foundation

- Public marketing homepage and proposed annual plans.
- Supabase email/password registration and sign-in on `/account`.
- Email confirmation redirect back to the account page.
- Public Supabase URL/anon-key configuration endpoint; no service-role key is sent to the browser.
- Customer workspace checks for a Supabase user session before showing its placeholder content.
- Express health and platform-readiness endpoints.

## Still not implemented or production-ready

- SMS second-factor verification and recovery.
- Server-side session validation and authorization for customer APIs.
- Protected admin authentication, roles, mandatory two-step verification and audit events.
- Live customer project data, storage quotas, payments, domains and publishing.
- M-Pesa STK Push, verified callbacks and subscription activation.
- Registrar availability checks and manual admin fulfilment workflow.
- Isolated customer application hosting, publishing, SSL, custom DNS, backups and monitoring.

## Customer account and security requirements

1. Registration currently uses Supabase email/password Auth and saves `full_name` and `phone` as auth metadata. The configured profile trigger should copy these fields to `public.profiles`.
2. Keep Supabase email confirmation enabled and verify the confirmation link flow on the deployed domain.
3. SMS second-factor verification is pending an SMS provider and a fully implemented, tested flow. Do not claim that two-factor authentication is active until email and SMS challenges both work.
4. Future APIs must validate Supabase access tokens server-side and rely on database Row Level Security. Never trust a role, plan, payment state or user ID supplied by the browser.
5. Admin routes require server-side role checks, mandatory two-step verification, audit events and least privilege.
6. Use secure session handling, rate limits, recovery protections, abuse monitoring and HTTPS.
7. Never send `SUPABASE_SERVICE_ROLE_KEY` or any Supabase secret key to the browser.

## Integrations to configure

- Supabase Auth and Postgres for identity and relational data.
- Custom transactional email SMTP for dependable production email delivery.
- SMS provider for Kenyan phone verification and second-factor challenges.
- Safaricom Daraja for STK Push and callback verification.
- Domain registrar or reseller API for accurate availability and cost; manual admin purchase workflow may be used initially.
- Object storage for customer uploads and backups.
- Isolated build and runtime infrastructure for customer applications.

## Plans and resource policy proposal

- Free: KSh 0/year, proposed 1 GB.
- Starter: KSh 2,500/year, proposed 5 GB.
- Business: KSh 4,500/year, proposed 15 GB.
- Pro: KSh 7,500/year, proposed 30 GB.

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

1. Test Supabase email registration, confirmation and sign-in on the live Render domain.
2. Configure reliable transactional email and SMS providers.
3. Implement and test email-plus-SMS verification and account recovery.
4. Implement server-side customer authorization, protected admin roles and audit logging.
5. Integrate M-Pesa test environment and verify callbacks.
6. Implement domain order management and manual registrar fulfilment.
7. Build customer project storage, isolated builds and runtime quotas.
8. Add domain connection, TLS, backups, monitoring and incident response.
9. Test access isolation, rate limits, restore procedures and payment reconciliation before production launch.
