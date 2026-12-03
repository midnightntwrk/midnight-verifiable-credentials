# Repository Boundaries

Every `midnight-*` repository is an independent source and release boundary.

## Allowed

- depend on packages published by the owning repository
- use immutable package tarballs supplied by workspace-root automation before a
  package is published
- link to public documentation and immutable release evidence

## Forbidden

- import source, generated files, or `dist` trees from a sibling repository
- use relative filesystem dependencies across repositories
- make the VC core depend on a concrete credential schema, protocol,
  application, or deployment environment

This documentation site is built entirely from this repository. The
`midnight-did` site is an architectural reference, not a build dependency.

## DID compatibility baseline

The stable VC `1.0.0` optional binding pins the published Midnight DID `1.0.0`
domain and Schnorr packages, with the DID resolver as a development dependency.
Strict packed consumers passed; the earlier bounded native signer proof covers
the selected compiler/runtime profile but was not repeated for the final DID
stable graph. See the [migration guide](/development/ledger9-migration).
The core remains independent of DID packages. An application owns resolver
configuration, DID lifecycle and snapshot trust; the thin binding maps canonical
methods into the core's fixed-width `VerificationMethodRef`. Do not add DID-api,
wallet or deployment infrastructure to consume this cohort.
