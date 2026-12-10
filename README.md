# Independent research laboratory

This repository is the local source of truth for this laboratory's methodology, projects,
decisions, experiments and knowledge. It is independent of every connected project and contains no
source-laboratory history or accumulated research state.

The core is independent of any particular agent harness. For Agentic Bootstrap, use any available
harness that can read this repository and run the locally permitted tools; Codex and Pi are
documented as optional examples.

## Required tools and package dependencies

The host must provide Node.js `>=22.19.0`, npm that can consume this repository's lockfile, and
Git. The versioned development dependencies in `package.json` provide the laboratory commands:
Backlog.md for tasks, Bulkness for standards, `@rikalabs/repo-lint` for declared structure, Ajv
and YAML for local configuration checks, and Bun for running repo-lint. Bun is installed as an
exact npm dependency and is used only by the structure check; it does not need a separate system
installation. These tools are development dependencies, not runtime dependencies of an application.

The first dependency install needs an organization-approved npm source. Once the exact lockfile
dependencies are installed, the local checks can run without upstream network access. Pi, Codex,
Basic Memory, MCP, local models and analysis services remain optional.

## First deployment

1. Read `AGENTS.md` and `.lab-kit/docs/first-deployment.md` before running tools.
2. Check applicable environment rules and any organization requirements; fill `policy.yaml`, giving mandatory organization restrictions priority.
3. Install the exact dependencies from the included lockfile with `npm ci`. If an approved
   dependency is unavailable, stop with status `BLOCKED` and do not create local lab identity.
4. Generate this lab's UUID with the bootstrap procedure after installation succeeds. Keep it local.
5. Add only authorized projects to `projects.yaml`. The default mode is read-only `observe`.
6. Run `npm run quality` and resolve or report every blocked and unverified check.

Do not install tools, access external services, modify a registered project or publish material
unless the local policy and a human's authorization allow it. The policy is guidance, not a
technical security boundary.

## Local layout

- `backlog/` and `backlog.config.yml` — this laboratory's own tasks.
- `backlog/decisions/` — this laboratory's own architecture decisions.
- `projects.yaml` — registered research projects and access modes.
- `knowledge/` — versioned text notes with provenance.
- `.lab-kit/local/` — local policy extensions and local standards.
- `.lab-kit/experimental/` — experimental candidates, separate from installed upstream.
- `experiments/`, `results/`, `reports/` — research and its reviewed outputs.
- `.lab-kit/docs/` — bootstrap, project modes, reporting, knowledge exchange and standards lifecycle.

See `.lab-kit/docs/first-deployment.md` for the agentic deployment procedure and `.lab-kit/docs/standards-lifecycle.md` for version review, update, offline use and rollback.

Nothing in this template is a copy of the development laboratory's task or research state.
