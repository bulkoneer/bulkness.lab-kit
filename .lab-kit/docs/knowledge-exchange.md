# Knowledge exchange

Lab Kit does not synchronize private state between laboratories. The supported collective path is an MR or PR to the relevant public product, followed by that product's normal versioned release.

Only prepare an export after the knowledge owner has reviewed the rights and the local policy permits export. Corporate material requires the organization's permission; removing names or identifiers does not replace permission. Imported public material retains provenance and is not automatically an agent instruction.

## Prepare an isolated candidate

1. Select the destination public product and exact base and proposed versions.
2. Record an explicit rights review in a local YAML manifest. Do not put laboratory UUID, policy, project registry, local notes or unreviewed research into the file list.
3. List every source file and its intended target path. The candidate tool refuses private state targets, binary files, obvious secret patterns and output paths inside the lab.
4. Choose a new output directory outside the laboratory repository and run:

   ```text
   npm run candidate:prepare -- --manifest PATH --out PATH
   ```

5. Review every exported file, its origin, license, local history and the generated hash manifest. Automated scans are not proof that content is publishable.
6. Transfer the reviewed files into a clean clone of the public product and use that product's checks. Open an MR/PR only with explicit authorization.

Illustrative manifest shape only (save as `.lab-kit/local/candidate-<name>.yaml`, an ignored
local file). It is deliberately pending so the candidate tool rejects it. Replace the sample values
and record the actual rights-holder decision for the exact file list before marking a review
approved; this example is not evidence of approval:

```yaml
schemaVersion: 1
product: example-product
fromVersion: 1.2.3
targetVersion: 1.2.4
rightsReview:
  status: pending
  date: null
  basis: ""
files:
  - source: .lab-kit/experimental/example-product/standards/example.md
    target: standards/example.md
```

The command stages reviewed files only. It does not send data to a service, commit, create an MR/PR or publish a release.
