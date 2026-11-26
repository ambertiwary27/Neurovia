# Security Policy

> **PR / Pre-Public Checklist:** Owner must replace `[SECURITY CONTACT EMAIL]` with a real email before publishing the repo as public.

## Reporting a Vulnerability

If you discover a security vulnerability in Neurovia, please report it responsibly rather than opening a public issue.

- **Security Contact:** `[SECURITY CONTACT EMAIL]`
- Please include steps to reproduce, the affected route or component, and any relevant headers or error codes.
- **Do not include live credentials, API keys, or personal patient data** in vulnerability reports or screenshots.

## Secret Management

- Production secrets (Supabase service keys, database URIs, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `FAST2SMS_API_KEY`, `UPSTASH_REDIS_REST_TOKEN`) are stored exclusively in **Vercel Environment Variables** and never committed to source control.
- Local secrets belong only in untracked `.env.local` files (`.env*` other than `.env.example` are blocked by `.gitignore` and the local pre-commit hook).
- Once an accidentally committed credential has been revoked and rotated at its provider, Git history is intentionally not rewritten so branch integrity and audit trails remain intact.
