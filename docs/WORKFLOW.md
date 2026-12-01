# Git Workflow

1. Never commit or push directly to `main`.
2. Create a feature or fix branch from `main` (`git checkout -b fix/your-change`).
3. Commit small, focused changes and push your branch (`git push -u github fix/your-change`).
4. Open a pull request targeting `main`.
5. Wait for the `Secret Scan, Dependency Audit & CI` check to pass before merging.
6. Local `.husky/pre-push` blocks pushes to `main`.
7. Only if an emergency override is required, run `ALLOW_MAIN_PUSH=1 git push`.
8. Keep `main` always deployable.
