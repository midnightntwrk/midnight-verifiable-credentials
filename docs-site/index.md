# Midnight Verifiable Credentials

Protocol-independent verifiable credential and presentation building blocks for
Midnight.

This site documents the normative core specification, conformance evidence, and
the reusable packages published by this repository. Concrete credential
implementations, protocols, wallets, applications, and deployment environments
belong in independently versioned consumer repositories.

## Start Here

- [Read the core specification](/spec/)
- [Install and compose the packages](/guide/quickstart)
- [See capabilities and a complete developer journey](/guide/build-with-vc-core)
- [Inspect conformance evidence](/conformance/)
- [Understand the core-only boundary](/architecture/core-only)

## Published Packages

| Package                                   | Responsibility                                               |
| ----------------------------------------- | ------------------------------------------------------------ |
| `@midnightntwrk/credential-model`        | Credential schema and claim metadata with validation         |
| `@midnightntwrk/credential-compact`      | Schema-neutral Compact VC/VP structures and proof primitives |
| `@midnightntwrk/credential-did-midnight` | Optional Midnight DID-to-core binding and Compact extension  |

The packages are intentionally small, composable building blocks. None defines
an issuance or presentation protocol.

The new npm scope has `1.0.0-rc3` under the `rc` tag; `latest` remains
`1.0.0-rc2` (registry verified 2026-12-01). The
[quickstart](/guide/quickstart) explains pinned prerelease installation.

## Trust Boundary

A valid core proof establishes control of a supplied Jubjub key over an exact,
domain-separated body. It does not independently establish issuer trust, DID
authorization, current credential status, trusted time, or application policy.
Those decisions remain explicit composition responsibilities.
