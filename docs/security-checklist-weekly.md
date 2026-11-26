# Neurovia Weekly Security Checklist (Every Monday)

1. Review open **Dependabot PRs** on GitHub and merge passing patch/minor updates (`npm audit` clean).
2. Run `npm audit --audit-level=high` locally or verify the latest `.github/workflows/security.yml` run passed.
3. Check **Vercel → Logs / Runtime Logs** for unexpected 5xx errors, CSP reports, or rate-limit warnings.
4. Check **Supabase → Reports / Advisors** (Security & Performance Advisors) for new RLS, auth, or index warnings.
5. Check **Razorpay Dashboard → Payments** for unusual failed payment bursts or webhook delivery failures.
6. Check **Fast2SMS** usage history for unexpected SMS sends or low balance alerts.
