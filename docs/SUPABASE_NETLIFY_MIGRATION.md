# New Supabase database and Netlify runtime

## Scope and inspection

Inspection found React 19 and Next.js App Router pages (`/`, `/auth`, `/dashboard`) running through Vinext/Vite, a Cloudflare Worker entrypoint, D1 SQL inside three route handlers, R2 media, and hard-coded Supabase browser authentication. The optional Python backend only serves voice functionality. The former README and setup notes described a Sites starter and did not describe this application's actual deployment requirements.

The user confirmed ownership and development intent for project `dbolokuwewndtycrkmkt`. Before applying changes, the connected account listed that project, `public` had no application tables, and Storage had no buckets. The new migration contains no personal seed data. Nothing was fetched from, restored into, reset, or deployed to the old ChatGPT Sites application.

## Changed architecture and files

| Area | Files | Behavior |
| --- | --- | --- |
| Runtime | `package.json`, lockfile, `tsconfig.json`, `netlify.toml` | Standard Next.js build/start; legacy Worker build excluded |
| Auth | `lib/supabase.ts`, `lib/supabase/server.ts`, `proxy.ts`, `app/auth/page.tsx`, callback route, dashboard page | SSR cookie sessions, server verification, persistent browser sessions/refresh, origin-relative PKCE confirmation/recovery |
| Persistence | `lib/server/runtime.ts`, `db/index.ts`, three API routes | Source-owned parameterized SQL, Postgres transactions, UUID identity, RLS, live-session revocation, private Storage |
| Schema | `supabase/migrations/20260912175927_neurovia_new_database.sql` | 19 RLS tables, checked care links, constraints, one-time fields, private bucket |
| Patient approval | `components/care-link-approvals.tsx`, `app/neurovia-app.tsx` | Approve/decline/revoke access; pending requests cannot read patient records |
| Reliability | runtime adapter, UI, CSS, voice worker imports | Transaction-backed idempotency receipts, immediate pending guards, storage cleanup queue, Next-compatible model imports and mobile transforms |
| Checks | `tests/`, `supabase/tests/authorization.sql`, `scripts/check-database.mjs` | Next HTTP tests, ML/voice tests, mobile geometry, four-identity SQL assertions |
| Configuration | `.env.example`, `.gitignore`, `supabase/config.toml` | Explicit public/server variables, no implicit seeds, ignored secrets/artifacts |

The `*_email` compatibility fields retain their names but have Postgres UUID types referencing profiles, whose primary key references `auth.users(id)`. Display names remain user-facing text. Incoming patient IDs or roles are never proof of access. Relationships and immutable onboarding live in database records and triggers. The model's original prediction is persisted, so history need not be recomputed against a later model version.

## Database and API inventory

| Existing feature | New records | API |
| --- | --- | --- |
| Onboarding, language, consent | `profiles` | `/api/state`: GET, `profile` |
| Patient information, profile image | `patient_details` | `patient-details:update`; `/api/media?profile=1` |
| Caregiver relationship | `caregiver_patient_links` | `link`, `care-link:respond`, `care-link:revoke` |
| Professional profile, doctor relationship | `doctor_profiles`, `doctor_patient_links` | `doctor-profile:update`, `doctor:connect` |
| Reminders and completions | `reminders`, `reminder_history` | `reminder:add`, `reminder:toggle` |
| Family and memories/voice/face enrollment | `family_members`, `memory_items`, private Storage | `/api/media`: GET, multipart POST, `family:add`, DELETE; multipart `id` replaces a file |
| Games and cognitive progress | `activity_sessions`, `game_progress`, `ai_decisions` | `session:add`, state GET |
| Doctor appointments | `appointments` | `appointment:add`, `appointment:status` |
| Caregiver/emergency messages | `care_notifications` | `emergency`, state GET |
| Geofence settings and consent | `safety_zones` | `safety-zone:update`, `safety-zone:consent` |
| Latest location and confirmed boundary crossings | `patient_locations`, `safety_alerts` | `location:update`, `safety-alert:ack` |
| Retry safety | `request_receipts` | All state/media mutations require `Idempotency-Key` |
| Media cleanup | `storage_cleanup` | Deletions recorded with metadata changes and retried after requests |
| Personal memory assistant | Reads family, memory metadata, patient details | `/api/assistant` POST; existing RAG/optional model retained |

Every state-changing state/media request requires a 16–100 character alphanumeric/hyphen idempotency key. The UI sends UUIDs. A retry must reuse the same key and same body. Concurrent requests from the same user serialize; successful responses are stored with the body fingerprint. Reusing a key for different data returns 409. Metadata changes and receipts commit together. Errors roll back the transaction. Multipart retries must preserve their serialized body/boundary when reusing a key.

## Authorization

Patients read their own clinical records, maintain permitted information and memories, play games, approve caregivers, and control location consent. Active caregivers can maintain their linked patient's care data, appoint doctors, and configure geofences. Active linked doctors read clinical records and create/update appointment status; they cannot complete patient games or alter patient reminders. Location data is limited to the patient and active caregiver and requires consent.

Care requests resolve a random 128-bit patient code in a checked private function and start pending. Only the target patient can approve. Caregivers cannot insert/update relationship rows directly. Revocation also deactivates doctor links delegated by that caregiver, disables that caregiver's zone, and removes the latest location. One active patient per caregiver matches the existing UI.

All 19 exposed tables have RLS. Private helper functions use fixed empty search paths, explicit caller checks, and no anonymous execution. Profile identity and patient codes cannot be reassigned. After onboarding, roles/consent cannot be reset to escalate privileges. Date of birth, gender, initial height, and blood group cannot be overwritten once set. Doctor verification cannot be self-assigned.

The server uses the verified Auth UUID and checks that the JWT session remains in `auth.sessions`. It then sets the transaction-local `authenticated` role and claims; it never runs application record queries as a service role. The database URL is privileged bootstrap access and must remain server-only. No generic SQL execution endpoint exists.

## Storage and operational limits

`patient-media` is private. Its RLS follows UUID path ownership and active care relationships. Browser-supplied SVG, HTML, unsupported types, empty files, and incorrect signatures are rejected by the API. Uploads through the application are capped at 4 MB. Both profile and memory media can be replaced and deleted. The old file is queued only after new metadata is saved. Failed new uploads are compensated when a transaction fails; failed deletes remain queued for retry on the user's next request.

Postgres and Storage do not share a distributed transaction. The app commits an upload cleanup reservation before sending bytes and removes it in the metadata transaction. A process crash therefore leaves durable work. Reservations older than one hour are retried on subsequent requests by their owner, after checking that no memory/profile references the file. Direct SDK uploads outside the app can still leave unreferenced objects, and cleanup needs operator intervention if the user loses access before it finishes. Before production, schedule operator reconciliation of Storage against `memory_items.object_key` and `patient_details.profile_photo_key`; never delete referenced objects. No privileged scheduled cleanup service or service-role secret is configured.

Emergency notifications remain **in-app records**, not SMS, calls, or guaranteed push delivery. Safety tracking requires the patient device/browser, active permission and consent; it is not continuous background location tracking. Appointment rooms preserve the existing meeting provider. Doctor verification still requires operator review. Large local speech models require downloads and compatible browser/device resources. These are existing product limits, not verified emergency/clinical services.

## Setup and deployment

See the README for exact install, migration, redirect, start, test, and Netlify commands. The initial migration has already been applied to the confirmed empty project and the local filename matches the remote version. Do not reapply it manually or reset migration history.

`supabase/config.toml` is for local CLI configuration; it does not automatically change the hosted project's Auth settings. Configure hosted email confirmation, localhost/deployment callback allowlists, Site URL and SMTP in the dashboard. Do not broadly push local configuration into an existing hosted project. A desktop Supabase stack also needs Docker, which was not available during this work.

Netlify uses its automatic Next.js adapter and Node runtime. Build with `npm run build`, publish `.next`, set the environment variables in Netlify, and add the deployment callback origins in Supabase. No static export, Cloudflare bindings, or catch-all SPA rewrite is used. Keep preview deployments on a development database. Production URLs and access are still needed to perform a real deployment test.

## Verification

- Applied and inspected the new migration; 19 exposed tables, all 19 with RLS.
- Ran `supabase/tests/authorization.sql` through the connected project. Four synthetic Auth identities were created inside a transaction and rolled back. Assertions passed for unrelated read/write denial, pending-link isolation, patient approval, linked caregiver/doctor access, doctor write restrictions, immutable profile fields/roles, self-verification denial, reminder history, consent, private-storage row access, and revocation. These are database identity tests, not four real browser sign-ins.
- Supabase security advisor found no schema issue and reported leaked-password protection disabled in hosted Auth. Enable it if available for the project.
- Next.js production build and TypeScript checks run locally. Exact final automated suite results are recorded in `docs/VERIFICATION_RESULTS.md`.

Blocked/unverified until local credentials, email or deployment access are supplied:

| Check | Remaining requirement |
| --- | --- |
| Local authenticated persistence end to end | Saved non-empty `DATABASE_URL`; current local file has public settings only |
| Registration and verification email | Hosted redirects/email confirmation configured; a test mailbox and real user flow |
| Password recovery/reset, refresh and logout | Same browser confirmation/recovery link, real session, live local database connection |
| Records across refresh/logout/server restart | Authenticated browser workflow and local DB connection |
| Real uploads/downloads/replacements/recordings | Authenticated browser session, file inputs/microphone; SQL tests cover Storage RLS metadata only |
| Appointments/emergency/geofence full UI flows | Linked test accounts and browser/device permissions |
| Production runtime packaging and deployment | Netlify site/access, deployment origin and environment secrets |

No claim of production readiness should be made until these checks pass. The old Sites deployment was not changed.

## References

- [Supabase SSR clients and verified identity](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase password authentication](https://supabase.com/docs/guides/auth/passwords)
- [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)
- [Next.js on Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)
