# Midnight Verifiable Credentials

Protocol-independent verifiable credential and presentation building blocks for
Midnight.

This repository contains the normative VC/VP core specification, conformance
vectors, generic credential schema and claim metadata, and reusable
Compact primitives. It also contains one bounded Midnight DID binding extension
so consumers do not reproduce canonical method and key mapping. It does not
contain concrete credential schemas, general adapter frameworks, product use
cases, applications, exchange protocols, or deployment environments. Those
belong in independently versioned consumer repositories.

Package version `1.0.0` is stable; the normative VC/VP specification remains
at `0.2-draft` and is a working draft.

## Start here

- [Published documentation](https://midnightntwrk.github.io/midnight-verifiable-credentials/)
- [Package quickstart](https://midnightntwrk.github.io/midnight-verifiable-credentials/guide/quickstart)
- [Core specification](./spec/README.md)
- [Proof semantics](./spec/proof-semantics.md)
- [Glossary](./spec/terminology.md)
- [Conformance](./conformance/README.md)
- [Core-only architecture decision](./docs/decisions/0016-core-only-specification-and-implementation.md)
- [Midnight DID binding decision](./docs/decisions/0017-midnight-did-binding-extension.md)
- [Credential schema model decision](./docs/decisions/0018-credential-schema-model.md)
- [npm publication runbook](./docs/guides/npmjs-publication.md)
- [VC Core 1.0.0 release](https://github.com/midnightntwrk/midnight-verifiable-credentials/releases/tag/v1.0.0)

## Packages

| Need | Package | Does not provide |
| --- | --- | --- |
| Describe and validate a credential schema | `@midnightntwrk/credential-model` | Credentials, proofs, protocols, or deployment |
| Compose schema-neutral VC/VP circuits and encode Compact values | `@midnightntwrk/credential-compact` | Issuer trust, status authority, trusted time, or a wallet flow |
| Map a resolved `did:midnight` Jubjub method into the core types and circuits | `@midnightntwrk/credential-did-midnight` | A DID resolver, current-state proof, or trust policy |

All three packages are in the executable publication allowlist, and their
packed artifacts pass build and clean-consumer checks. They are ESM-only
and follow semantic versioning. The first stable release is
[VC Core 1.0.0](https://github.com/midnightntwrk/midnight-verifiable-credentials/releases/tag/v1.0.0).

Use the smallest package that owns the required boundary. A concrete credential
repository normally depends on both: `credential-model` describes its schema,
while `credential-compact` provides the generic circuit primitives. The
optional `credential-did-midnight` package maps resolved Midnight DID methods
into those primitives. The
executable package catalog in `tooling/scripts/workspace-catalog.mjs` is the
publication allowlist.

Concrete implementations own their schema, policy, schema-specific circuits, proving
artifacts, integration, release train, and deployment. They consume released
packages and must not import this repository's source or generated internals.

## Release channels

The three packages are published at `1.0.0` under `latest` (registry verified
2026-12-03). Pin exact stable versions so a consumer resolves one tested cohort:

```bash
pnpm add -E \
  @midnightntwrk/credential-model@1.0.0 \
  @midnightntwrk/credential-compact@1.0.0
```

Add `@midnightntwrk/credential-did-midnight@1.0.0` only when the schema
implementation or consumer uses Midnight DID methods. The historical RC3
remains under the `rc` tag for explicit evaluation; it has a different DID
dependency graph and must not be mixed with the stable packages.
See the [quickstart](https://midnightntwrk.github.io/midnight-verifiable-credentials/guide/quickstart)
for guarded stable and RC installation.

## Read by task

- Credential authors: start with the
  [quickstart](https://midnightntwrk.github.io/midnight-verifiable-credentials/guide/quickstart)
  and the [model package README](./packages/core/model/README.md).
- Compact contract authors: read the
  [composition guide](https://midnightntwrk.github.io/midnight-verifiable-credentials/guide/composition)
  and the [Compact package README](./packages/core/compact/README.md).
- Security reviewers: read [proof semantics](./spec/proof-semantics.md),
  [security considerations](./spec/security-considerations.md), and the
  [conformance evidence](./conformance/README.md).
- Release operators: use the [npm publication runbook](./docs/guides/npmjs-publication.md).

## Repository layout

```text
spec/                        Normative VC/VP core
conformance/                 Machine-readable vectors and operation mapping
packages/core/               Runtime-neutral packages and Compact primitives
packages/credential-did-midnight/  Optional Midnight DID binding extension
docs/                        Core-only decision and release runbook
```

## Development

Use Node.js 24, pnpm 11.25.0, and the pinned Compact toolchain.

```bash
pnpm install --frozen-lockfile
./run.sh --light
```

Focused targets are `lint`, `typecheck`, `build`, `test`, `conformance`, and
`package`. Build the documentation with `./run.sh docs` or run it locally with
`pnpm run docs:dev`. Run focused targets as `./run.sh <target>`. The default and
`--light` commands run the same authoritative non-Docker release gate.

Read [CONTRIBUTING.md](./CONTRIBUTING.md) and [AGENT.md](./AGENT.md) before
changing public APIs or repository boundaries.
