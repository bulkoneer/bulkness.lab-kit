# Project registry modes

`projects.yaml` is a small human-maintained registry. Modes describe the intended relationship and provide context to the agent; they do not enforce access or trigger orchestration. Use relative paths from the laboratory repository and add a project only when access is authorized.

```yaml
version: 1
projects:
  - id: read-only-sample
    path: ../sample-project
    mode: observe
    purpose: Study existing repository practices without editing it.
  - id: adoption-trial
    path: ../adoption-trial
    mode: adopt
    purpose: Apply approved stable standards after explicit authorization.
    authorization: Local approval record or task reference.
  - id: standards-dogfood
    path: ../standards-dogfood
    mode: dogfood
    purpose: Evaluate an experimental candidate under an agreed trial.
    authorization: Local approval record or task reference.
  - id: repeatable-reference
    path: ../reference-fixture
    mode: reference
    purpose: Reproduce a documented experiment against a stable fixture.
```

`observe` is the appropriate default. Neither `adopt` nor `dogfood` by itself grants write access. `reference` identifies a repeatable reference target; keep its expected observations and test data in the lab's own experiment area. Removing the lab must not remove or damage any registered project.
