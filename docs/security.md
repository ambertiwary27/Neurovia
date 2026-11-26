# Neurovia Security Guide

## 1. Local Pre-Commit Secret Guard

Neurovia ships a local pre-commit hook at [`.husky/pre-commit`](../.husky/pre-commit) backed by [`scripts/pre-commit-secrets.mjs`](../scripts/pre-commit-secrets.mjs) and [`scripts/check-secrets.mjs`](../scripts/check-secrets.mjs).

It blocks any commit that stages:
- `.env*` files other than `.env.example`
- Private key headers (`-----BEGIN ... PRIVATE KEY-----`)
- AWS (`AKIA...`), GitHub (`ghp_` / `gho_` / `ghu_` / `ghs_` / `ghr_`), Razorpay (`rzp_live_...` / `rzp_test_...`), Supabase (`sb_secret_...`), OpenAI (`sk-...`), HuggingFace (`hf_...`) keys
- JWT literals (`eyJ...\.eyJ...`)
- Postgres connection URIs with embedded passwords (`SCHEME://USER:PASSWORD@...`)
- Hardcoded secret fallback literals such as `process.env.FAST2SMS_API_KEY || "<literal>"`

### Enable in a Local Clone

```bash
git config core.hooksPath .husky
chmod +x .husky/pre-commit scripts/pre-commit-secrets.mjs scripts/check-secrets.mjs
```

### Run Secret & Env Checks Manually

```bash
node scripts/check-secrets.mjs
node scripts/check-public-env.mjs
gitleaks detect --source . --redact -v
```

> **Note on `npm test` vs `gitleaks`:** `gitleaks detect --source . --redact -v` inspects the full Git history against [`.gitleaks.toml`](../.gitleaks.toml). Run `git fetch --unshallow` first if working in a shallow clone.

## 2. Historical Fast2SMS Key & Git History Policy

An old Fast2SMS key existed in earlier commits (such as commit `e2ae0ac` / `d6843f1` in `app/api/state/route.ts`) before being removed from the active codebase.

Once the owner revokes/regenerates that Fast2SMS API key in the Fast2SMS dashboard (see [docs/security-manual-steps.md](./security-manual-steps.md)), **Git history rewriting (`git filter-repo` / `BFG`) is unnecessary**. Revocation invalidates the old credential immediately without breaking commit hashes, branches, or contributor history.

## 3. Content Security Policy (Nonce-Based)

- Per-request nonces are generated in [`proxy.ts`](../proxy.ts) using [`lib/security/csp.ts`](../lib/security/csp.ts) and forwarded to [`app/layout.tsx`](../app/layout.tsx) via the `x-nonce` request header.
- Inline service worker registration was extracted to static [`public/sw-register.js`](../public/sw-register.js) loaded with the request nonce.
- `script-src` omits `'unsafe-inline'`, `'unsafe-eval'`, and `https://unpkg.com`, and keeps `'wasm-unsafe-eval'` solely for optional on-device Whisper/SLM ONNX WebAssembly workers.
- Server-only `www.fast2sms.com` is excluded from `connect-src`.
