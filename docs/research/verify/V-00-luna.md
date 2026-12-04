# V-00 smoke test — GPT-6 Luna

**Date read:** 2026-12-04 UTC

## Question

Can the Luna worker checkout read the `ops` instructions and run the required tools?

## Answer

Partially. `git show origin/ops:AGENTS.md` works, and the worker branch was created. Git is 2.43.0 and Python is 3.12.3. Node is 18.19.1, which does not meet the required Node 24.x. `pnpm -v` failed with a WSL socket error. `git fetch origin ops` failed because `.git/FETCH_HEAD` was read-only, so the `origin/ops` ref could not be refreshed during this smoke test.

## Exact outputs

- Model: GPT-6 Luna (Codex CLI session model).
- `rtk git --version` — exit 0: `git version 2.43.0`
- `rtk node -v` — exit 0: `v18.19.1`
- `rtk pnpm -v` — exit 1: `<3>WSL (3 - ) ERROR: UtilBindVsockAnyPort:317: socket failed 1`
- `rtk python3 --version` — exit 0: `Python 3.12.3`
- `rtk git show origin/ops:AGENTS.md` — exit 0; printed the AGENTS.md contents.
- `rtk git fetch origin ops` — failed: `error: cannot open '.git/FETCH_HEAD': Read-only file system`
- `rtk codex --version` — exit 0: `codex-cli 0.174.0` (also warned it could not create PATH aliases because the file system was read-only).

The available `origin/ops` ref was `6040a776692c31befe7da89c959f870db835af26` when checked. The worker branch `w/luna/V-00` was created from the available `origin/main` ref.

## Sources

- Repository `origin/ops:AGENTS.md` and `origin/ops:docs/PLAN.md`, read 2026-12-04 UTC. `git show origin/ops:AGENTS.md` was successful; the fetch failed, so freshness against the remote is unverified.

## Failures / unverified

- Node 24.x is unavailable in this environment.
- `pnpm` could not run because of the WSL socket error.
- Latest remote `ops` state is **UNVERIFIED** because fetch could not update the ref.
