# Repository structure

`repo-lint.config.yaml` defines this repository's declared layout. The `structure` command uses
the pinned repo-lint package and a local Bun runtime. If either is missing or blocked by policy,
report the check as blocked and state why; do not treat it as a pass.
