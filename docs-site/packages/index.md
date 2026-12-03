# Packages

The supported [1.0.0 release](https://github.com/midnightntwrk/midnight-verifiable-credentials/releases/tag/v1.0.0)
contains three public packages. Pin one exact version across the package graph.

| Package                                                   | Runtime                    | Primary consumer                            |
| --------------------------------------------------------- | -------------------------- | ------------------------------------------- |
| [`@midnightntwrk/credential-model`](/packages/model)     | TypeScript ESM             | Credential repositories and tooling         |
| [`@midnightntwrk/credential-compact`](/packages/compact) | Compact and TypeScript ESM | Schema contracts and verification contracts |
| [`@midnightntwrk/credential-did-midnight`](/packages/credential-did-midnight) | Compact and TypeScript ESM | Midnight DID-aware consumers |

The model and Compact core packages are independent. The optional Midnight DID
binding depends one-way on the Compact core. A concrete credential
repository selects only the boundaries it needs.
