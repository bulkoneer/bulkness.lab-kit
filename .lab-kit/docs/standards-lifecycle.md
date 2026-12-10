# Standards lifecycle

Lab Kit uses npm's existing dependency and lockfile behavior. There is no separate package
manager. Exact direct dependency versions are declared in `package.json`; the included
`package-lock.json` records the resolved versions and integrity data. On a fresh install, `npm ci`
consumes that lockfile and does not regenerate it. Commit both files when you intentionally apply
an approved dependency update. The pinned Bulkness package must exist in the approved registry. If
installation reports the package or version missing, stop and report a dependency blocker; do not
substitute a private checkout or an unreviewed source.

## See installed and available versions

Use the installed command without `npx`, so npm does not try to fetch a missing package:

```text
./node_modules/.bin/bulkness --version
./node_modules/.bin/bulkness standards list
npm outdated
```

On Windows, run `bulkness --version` from an npm script or use
`node_modules/.bin/bulkness.cmd`. If the upstream is unavailable, the installed copy remains
usable and the freshness check is unverified.

## Review a diff before applying

Replace `CURRENT_VERSION` and `PROPOSED_VERSION` with the exact installed and candidate versions
before running the comparison:

```text
npm diff --diff=bulkness@CURRENT_VERSION --diff=bulkness@PROPOSED_VERSION
```

Read release notes and inspect the project-facing files in the package. Decide whether local
policy or experiments need adjustment before applying the version.

## Apply explicitly and verify

Replace `PROPOSED_VERSION` with the reviewed release before running the update:

```text
npm install --save-dev --save-exact bulkness@PROPOSED_VERSION
npm run standards:check
npm run structure
git diff -- package.json package-lock.json
```

The commands do not update `.lab-kit/local/` or `.lab-kit/experimental/`. Review and commit the
dependency files separately from local policy changes. Do not accept a policy-blocked or
unverified requirement as a pass.

## Use installed standards offline

Once installed, Bulkness reads the local package. These operations need no upstream connection:

```text
./node_modules/.bin/bulkness standards list
./node_modules/.bin/bulkness standards check --target . --format json
```

Do not run `npx` for an offline check: it may try to fetch a missing executable. If the local
binary is absent, report the dependency as missing.

## Roll back

Replace `PREVIOUS_VERSION` with the known-good version. Before an update, preserve the current
`package.json` and `package-lock.json` in Git and ensure the previous package artifact is available.
For a published version, fetch it into npm's cache while the approved registry is reachable:

```text
npm cache add bulkness@PREVIOUS_VERSION
```

If the update has been committed, revert that update commit. If it is uncommitted, restore the
previous `package.json` and `package-lock.json` from the last known working revision. Then
reinstall from the local cache and re-run checks:

```text
git restore --source=<known-good-revision> -- package.json package-lock.json
npm ci --offline
npm run standards:check
```

For an unpublished release candidate, keep the exact reviewed tarball in approved local artifact
storage and test it only in a disposable copy. Record its version and SHA-512. Do not rewrite the
public template lock to a local path or describe that run as a public installation.

`npm ci` replaces `node_modules`; a failed install or a failing post-update check can leave that
directory incomplete. It does not roll back transactionally. Restore only the dependency files
from the known-good Git revision, then reinstall the cached or preserved prior artifact and rerun
checks. npm does not modify `.lab-kit/local/`, `knowledge/` or `.lab-kit/experimental/` during this
recovery. If the prior package artifact is neither cached nor preserved, rollback is `BLOCKED`;
do not report the previous version as restored. Preserve each laboratory's prior lockfile in Git
so labs can remain on different versions and continue independently.
