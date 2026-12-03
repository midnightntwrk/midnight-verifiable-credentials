# Quickstart

## Prerequisites

- Node.js 24 or newer
- A pnpm version compatible with the consumer workspace; repository
  contributors use pnpm 11.25.0
- Selected Ledger9 migration: Compact `0.36.0` / runtime `0.21.0`, measured
  backend `zkir-3.2.0-rc.2`. Published VC RC3 contains DID RC3 dependencies;
  current source pins published DID 1.0.0 for the stable VC candidate. Strict
  packed consumers pass against that stable DID source graph. The earlier
  bounded native signer proof evidence covers the compiler/runtime profile
  separately and has not been rerun with DID 1.0.0. Read the
  [migration guide](/development/ledger9-migration) before adopting it.
  Do not mix older generated keys/artifacts or interpret compiler backend
  identity as the public `@midnightntwrk/ledger-v9@1.0.2` npm version.

## Install

This source tree uses the `1.0.0` release base. The examples pin the published
`1.0.0-rc3` prerelease. Install only the boundaries the consumer needs:

```bash
# Metadata only
pnpm add -E @midnightntwrk/credential-model@1.0.0-rc3

# Metadata plus schema-neutral Compact primitives
pnpm add -E \
  @midnightntwrk/credential-model@1.0.0-rc3 \
  @midnightntwrk/credential-compact@1.0.0-rc3

# Add only for did:midnight method binding
pnpm add -E @midnightntwrk/credential-did-midnight@1.0.0-rc3
```

The packages do not provide a concrete credential implementation, wallet flow, exchange
protocol, DID resolver, status authority, or issuer trust policy. A consumer
repository owns those choices.

Use [Build with VC Core](/guide/build-with-vc-core) to see the shipped
capabilities, the checks a verifier must add, and an annotated age-eligibility
journey before choosing an application architecture.

On 2026-12-01, `rc` points to `1.0.0-rc3` and `latest` remains
`1.0.0-rc2`; no stable release exists under this scope yet.

For release-sensitive automation, this guarded function demonstrates installing
a published stable graph. It verifies every immutable version before recording
it exactly; it does not publish or promote the planned candidate:

```bash
install_stable_graph() (
  set -euo pipefail
  EXPECTED_STABLE="${1:?usage: install_stable_graph VERSION}"
  NPM_REGISTRY="${NPM_REGISTRY:-https://registry.npmjs.org/}"
  for package in \
    @midnightntwrk/credential-model \
    @midnightntwrk/credential-compact \
    @midnightntwrk/credential-did-midnight; do
    if ! actual_version="$(npm view --registry "$NPM_REGISTRY" \
      "${package}@${EXPECTED_STABLE}" version)"; then
      printf 'could not resolve %s@%s\n' \
        "$package" "$EXPECTED_STABLE" >&2
      exit 1
    fi
    if [[ "$actual_version" != "$EXPECTED_STABLE" ]]; then
      printf 'expected %s version=%s, got %s\n' \
        "$package" "$EXPECTED_STABLE" "$actual_version" >&2
      exit 1
    fi
  done
  pnpm add --registry "$NPM_REGISTRY" -E \
    "@midnightntwrk/credential-model@${EXPECTED_STABLE}" \
    "@midnightntwrk/credential-compact@${EXPECTED_STABLE}" \
    "@midnightntwrk/credential-did-midnight@${EXPECTED_STABLE}"
)

# Invoke with an exact version once a stable release exists.
```

Keep the package graph on one exact version for reproducible consumer
builds. The moving `rc` dist-tag may identify a prerelease older or newer than
`latest`; inspect it before opting in:

```bash
NPM_REGISTRY="${NPM_REGISTRY:-https://registry.npmjs.org/}"
MODEL_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-model dist-tags.rc)"
COMPACT_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-compact dist-tags.rc)"
DID_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-did-midnight dist-tags.rc)"
printf 'model=%s compact=%s did=%s\n' "$MODEL_RC" "$COMPACT_RC" "$DID_RC"
```

Only after confirming that all three `rc` tags identify the prerelease graph you
intend to evaluate, record that exact version as `EXPECTED_RC`. The guarded
install rechecks every moving tag against that approved version before using the
immutable version:

```bash
install_rc_graph() (
  set -euo pipefail
  EXPECTED_RC="${1:?usage: install_rc_graph VERSION}"
  NPM_REGISTRY="${NPM_REGISTRY:-https://registry.npmjs.org/}"
  MODEL_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-model dist-tags.rc)"
  COMPACT_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-compact dist-tags.rc)"
  DID_RC="$(npm view --registry "$NPM_REGISTRY" @midnightntwrk/credential-did-midnight dist-tags.rc)"
  if [[ "$MODEL_RC" != "$EXPECTED_RC" || \
    "$COMPACT_RC" != "$EXPECTED_RC" || "$DID_RC" != "$EXPECTED_RC" ]]; then
    printf 'refusing unapproved RC graph: expected=%s model=%s compact=%s did=%s\n' \
      "$EXPECTED_RC" "$MODEL_RC" "$COMPACT_RC" "$DID_RC" >&2
    exit 1
  fi
  pnpm add --registry "$NPM_REGISTRY" -E \
    "@midnightntwrk/credential-model@${EXPECTED_RC}" \
    "@midnightntwrk/credential-compact@${EXPECTED_RC}" \
    "@midnightntwrk/credential-did-midnight@${EXPECTED_RC}"
)
```

Use those install commands only when the reported `rc` versions are the exact
prerelease graph you intend to evaluate. After recording that version, invoke
the function explicitly, for example `install_rc_graph 1.0.0-rc3`. Keep all
three packages on that same exact version. Prerelease adoption should not
happen implicitly.

## Define Metadata

`credential-model` validates protocol-neutral credential schema metadata:

```ts
import { defineCredentialSchema } from "@midnightntwrk/credential-model";

export const membershipSchema = defineCredentialSchema({
  id: "urn:example:membership",
  version: "1.0.0",
  credentialTypes: ["VerifiableCredential", "MembershipCredential"],
  claims: [
    {
      id: "memberId",
      path: ["memberId"],
      disclosure: "selective",
      required: true,
    },
  ],
});
```

This validates schema metadata only. It does not check the member ID value or
ensure that a claim classified as selective is absent from public credential
fields; the schema implementation must enforce that split.

## Select a Compact Entrypoint

`credential-compact` publishes exactly two supported Compact roots:

| Entrypoint                         | Use                                                        |
| ---------------------------------- | ---------------------------------------------------------- |
| `./credentials.compact`            | Standalone use of the complete core surface                |
| `./credentials/composable.compact` | Include shared declarations once before schema composition |

Use only package exports. Do not import repository `src`, generated `managed`,
or `dist` internals.

For Midnight DID-aware contracts, include either the binding package's
standalone `./did-midnight.compact` root or include the core composable root
once followed by `./did-midnight/composable.compact`.

## Verify the Repository

From a source checkout:

```bash
pnpm install --frozen-lockfile
./run.sh --light
./run.sh docs
```
