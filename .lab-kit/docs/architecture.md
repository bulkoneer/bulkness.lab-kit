# Architecture and reuse map

## Repository model

A Lab Kit installation is a separate Git repository and the sole local source of truth for that
laboratory's methodology, project registry, decisions, research and knowledge. Research projects
are independent repositories. A lab can inspect or adopt practices from a project; by default it
does not modify that project. Removing the lab does not affect a connected project.

The public distribution is a clean starting state. It contains no history, tasks, decisions,
experiments, results, policy values or accumulated knowledge from its source laboratory. Every
new laboratory creates its own stable UUID. The UUID is local metadata and is excluded from
candidate knowledge exports unless a person explicitly approves its disclosure.

## Required core

The template supplies repository guidance, Backlog.md and ADR bootstrap, a project registry,
basic research and Session Retro guidance, report and temporary-artifact methods, a repository
structure contract, local policy metadata, a file-based knowledge store, Agentic Bootstrap and
diagnostic instructions.

The knowledge store uses Markdown and YAML metadata under Git. It separates observations, notes,
formalized claims, evidence, imported public knowledge and publication candidates. A note need not
be converted into an atom. Large, sensitive and temporary artifacts stay outside Git by default.
The file store remains authoritative; indexes and retrieval systems are optional derivatives.

Upstream standards are installed as exact package dependencies under `node_modules/` and recorded
in `package-lock.json`. Local policy and local extensions live under `.lab-kit/local/`; candidates
and experimental work live under `.lab-kit/experimental/`. npm updates do not write into either
directory. These names describe storage and workflow; they are not a technical security boundary.

## Reuse and boundaries

| Existing product or tool | Lab Kit use | Boundary |
|---|---|---|
| Bulkness | Installed standards for `AGENTS.md` and skills, discovery, deterministic checks and Session Retro conformance | Lab Kit does not copy its CLI or validators. A public release is required for ordinary standalone installation. |
| Repository Structure Standard and repo-lint | Declared repository layout check | This does not implement Workspace Lint. Missing Bun or repo-lint is reported as blocked, not passed. |
| Backlog.md | Local task and decision source of truth | Each lab starts with an empty board and its own decisions. |
| npm and Git | Exact dependency versions, lockfile, upstream diff, explicit update and rollback | No Lab Kit package manager or automatic synchronization is added. |
| BHS and `bhl` | Reuse only if a public versioned artifact is available and selected by a lab | Their private source trees are not runtime dependencies of Lab Kit. |
| Pi, Basic Memory, MCP, local LLMs, trajectory analysis, subagent managers | Optional integrations | Their absence does not block the core. |

The existing Bulkness Testbed is specific to Bulkness and is not included in the public product.
Lab Kit acceptance uses isolated laboratory copies and local upstreams without exposing source
laboratory instructions or expected results to the tested instance.

## Policies and permissions

The local policy expresses constraints for network access, dependency sources, harnesses and
services, knowledge import/export, project modification, tool installation and publication.
Mandatory organizational rules, where applicable, take priority. Agent instructions and policy files communicate restrictions;
they do not technically enforce them. Strong isolation must come from the organization's actual
execution and access controls.

Project modes `observe`, `adopt`, `dogfood` and `reference` are metadata and instructions, not an
orchestrator. External projects are read-only unless a person explicitly authorizes changes.

Bootstrap and diagnostics distinguish a missing requirement, a non-applicable requirement, an
unverified requirement and a requirement blocked by policy. A policy block is never counted as a
successful check. Reports separate technical operation, conformance to the installed version,
upstream freshness, local deviations and experimental changes.

## Knowledge exchange

Imported public knowledge preserves its source and license, and is not automatically an agent
instruction. Local confirmations, qualifications and refutations are separate records. Export is
an explicit, reviewed operation; only rights-cleared candidates may proceed to an MR or PR. There
is no telemetry, direct exchange of private lab state, automatic publication or central registry.

Knowledge Atom Specification is a separate future direction. Lab Kit defines no canonical atom
schema and does not implement graph storage, RAG, Graph RAG or automated hypothesis generation.
