# New database status

The owner-confirmed Supabase project has the new Neurovia migration applied, with 19 RLS-protected application tables and a private media bucket. No legacy patient data was imported.

Local authenticated operation still requires a non-empty `DATABASE_URL` saved in `.env.local`. Run `npm run test:db` to verify the connection and policies. Schema creation alone does not verify registration, email recovery, persisted browser workflows, or deployment. See [README.md](README.md) and [verification notes](docs/SUPABASE_NETLIFY_MIGRATION.md#verification).
