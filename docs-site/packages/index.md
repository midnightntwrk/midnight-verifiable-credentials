# Packages

The supported release graph contains three public packages.

| Package                                                   | Runtime                    | Primary consumer                            |
| --------------------------------------------------------- | -------------------------- | ------------------------------------------- |
| [`@midnightntwrk/credential-model`](/packages/model)     | TypeScript ESM             | Credential repositories and tooling         |
| [`@midnightntwrk/credential-compact`](/packages/compact) | Compact and TypeScript ESM | Schema contracts and verification contracts |
| [`@midnightntwrk/credential-did-midnight`](/packages/credential-did-midnight) | Compact and TypeScript ESM | Midnight DID-aware consumers |

The model and Compact core packages are independent. The optional Midnight DID
binding depends one-way on the Compact core. A concrete credential
repository selects only the boundaries it needs.
