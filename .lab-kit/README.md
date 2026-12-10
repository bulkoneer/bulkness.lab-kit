# Local Lab Kit state

The installed upstream standards live in the exact npm dependencies under `node_modules/` and
their version lock is `package-lock.json`. Do not copy upstream packages into this directory.

- `local/` — local rules and extensions; preserved across upstream updates.
- `experimental/` — candidates under evaluation; never overwritten by upstream updates.
- `docs/` — first deployment, reporting and optional harness-specific instructions.
- `scripts/` — deterministic config and repository-structure checks.

Run `npm run candidate:prepare -- --manifest PATH --out PATH` only after a rights-holder review; the output must be outside this repository.

These are workflow boundaries, not technical access controls.
