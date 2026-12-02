# @midnightntwrk/credential-did-midnight

> Release stage: `supported`
> Maturity: `core extension`
> Package class: `dist`

Composable Midnight DID binding for the protocol-independent VC/VP primitives
in `@midnightntwrk/credential-compact`.

See [`CHANGELOG.md`](./CHANGELOG.md) for package release history.

## Install

```bash
# Pin the published prerelease.
pnpm add -E @midnightntwrk/credential-did-midnight@1.0.0-rc3
```

The new scope published `1.0.0-rc3` under the `rc` tag on 2026-12-01. It installs the matching Compact core
dependency; keep the model and Compact packages on that same version. The RC is
a prerelease. Inspect the moving registry tags before selecting a stable or
release-candidate graph.

The TypeScript adapter resolves an on-chain `did:midnight` document through an
injected structural `MidnightDIDResolutionSource`. The published
`@midnightntwrk/midnight-did` RC4 resolver retains that interface, but the
full resolver implementation is not a runtime dependency of this package. The
adapter binds a subject-owned native Jubjub verification method to the core
`VerificationMethodRef`, an explicit expected network, the observed DID state version, and one supported
verification relationship. Bounded software helpers can sign credential and
presentation proofs with that method. The package does not store keys, deploy
or mutate a DID, select a trust policy, or call another contract.

The selected source profile is Midnight DID `1.0.0-rc4`, retaining the
canonical 0.7 coordinate codec. Strict packed RC4 consumers pass. The bounded
native signer proof evidence covers the compiler/runtime profile separately and
has not been rerun with RC4; see the
[Ledger9 migration guide](../../docs/guides/ledger9-migration.md).
Jubjub JWK coordinates
are canonical unpadded base64url of exactly 32 unsigned big-endian bytes and
are decoded with `@midnightntwrk/midnight-did-domain`'s public codec. Persisted
0.6 little-endian DID-document snapshots must be re-resolved through a 0.7
resolver or explicitly migrated from authenticated 0.6 provenance. The adapter
does not auto-detect the byte order. Not every 0.6 snapshot is detectably
invalid under the 0.7 decoder, so supplying one directly can silently bind a
different native point rather than fail.

> **Snapshot security boundary (also on Ledger9):** this package's binding circuits compare DID
> references and keys; they do not verify signatures or prove that resolved DID
> state is current. Always compose them with the matching core context-proof
> circuit over a root recomputed from the complete VC/VP input, then pin the
> accepted binding root or verify an authority-signed descriptor.

## Migrating Midnight DID 0.6 snapshots

Prefer re-resolution: resolve the DID through a Midnight DID 0.7 resolver, then call
`resolveMidnightDIDMethodBinding` with that resolver, DID, method ID, and
required verification relationship. This validates the current DID document
and captures its observed resolver `versionId` in the binding.

When re-resolution is unavailable, an external migration must authenticate the
snapshot's DID, network, method, relationship, positive observed `versionId`, and 0.6
encoding profile. It must decode the known little-endian coordinates and
re-encode the same native point as canonical 0.7 JWK coordinates while
preserving the authenticated binding fields. The provenance must also
authenticate that the DID was not deactivated at that observed historical
state. Expose the migrated document through a snapshot-backed
`MidnightDIDResolutionSource`, then call
`resolveMidnightDIDMethodBinding`; do not construct a
`MidnightDIDMethodBinding` directly. The adapter will still enforce the on-chain
subject, subject-owned method, relationship membership, native Jubjub profile,
canonical method ID, and positive `uint64` state version. This package does not
authenticate or migrate the snapshot itself.

`expectedNetwork` is mandatory at resolution. The fixed network code is
committed into `MidnightDIDMethodBinding` and its root, so otherwise identical
testnet and mainnet methods have different roots. Consumers with previously
pinned binding roots must recompute and reauthorize them before upgrading.

An offline snapshot cannot prove current DID activation or method state. Never
try both byte orders or use `versionId` as an encoding marker. Discard or
quarantine the old snapshot after either path. See the
[normative canonical mapping](../../spec/midnight-did-binding.md#canonical-mapping)
for the required validation and migration boundary.

## Resolve a current method

```ts
import {
  createMidnightDIDSignerDescriptor,
  resolveMidnightDIDMethodBinding,
} from "@midnightntwrk/credential-did-midnight";
import {
  AuthorizationState,
  SignerRole,
} from "@midnightntwrk/credential-compact";
import { MidnightNetwork } from "@midnightntwrk/midnight-did-domain";

const method = await resolveMidnightDIDMethodBinding({
  resolver,
  did,
  expectedNetwork: MidnightNetwork.Testnet,
  verificationMethodId: "#issuer-key",
  relationship: "assertionMethod",
});

const descriptor = createMidnightDIDSignerDescriptor(method, {
  authorizationId,
  decisionSequence: 1n,
  state: AuthorizationState.active,
  role: SignerRole.issuer,
  scopeCommitment,
  policyCommitment,
});
```

## Signing credential and presentation proofs

The signing helpers accept a software-held Jubjub secret scalar and require it
to match the resolved method binding. They derive each nonce with HMAC-SHA-512
over the secret, operation domain, signed inputs, method reference, fresh
platform entropy, and retry counter. Secret and signed-input binding preserves
per-message separation even if the entropy source repeats; the helper retries
only when the derived scalar is zero. Each completed proof is verified before
it is returned.

```ts
import {
  signMidnightDIDCredentialProof,
  signMidnightDIDPresentationProof,
} from "@midnightntwrk/credential-did-midnight";

const credentialProof = signMidnightDIDCredentialProof({
  methodBinding: issuerMethod,
  secretScalar: issuerSecretScalar,
  bodyRoot: credentialBodyRoot,
  createdAt: issuedAt,
  challengeHash: issuanceContextHash,
});

const presentationProof = signMidnightDIDPresentationProof({
  methodBinding: holderMethod,
  secretScalar: holderSecretScalar,
  bodyRoot: presentationBodyRoot,
  createdAt: presentedAt,
  challengeHash: verifierChallengeHash,
});
```

`signMidnightDIDCredentialProof` requires an `assertionMethod` binding;
`signMidnightDIDPresentationProof` requires an `authentication` binding. The
caller remains responsible for secure scalar storage and for the application
semantics of `createdAt` and `challengeHash`. `bodyRoot` must be derived with
the matching core circuit from the complete credential or presentation; signing
an arbitrary caller-provided root does not authenticate a different envelope.

Do not substitute
`@midnightntwrk/midnight-did-jubjub-schnorr`'s
`signJubjubPayloadFromSeed`. That operation intentionally uses the DID
contract's payload-digest challenge domain. These helpers reuse its Jubjub key
and scalar primitives but use the VC core's issuance or presentation challenge.
Wallet and hardware-backed signers should implement that same two-phase
nonce/challenge/response operation without exporting their secret scalar.

`methodId` is `SHA-256(UTF-8(fragment))` over the exact canonical,
case-sensitive fragment, including `#`. Only on-chain Midnight DIDs are
accepted because the core controller is a Compact `ContractAddress`.

## Compact composition

Add each installed package's `dist` directory to the Compact compiler search
path. On Unix-like systems, for example:

```bash
compact compile --compact-path \
  "node_modules/@midnightntwrk/credential-compact/dist:node_modules/@midnightntwrk/credential-did-midnight/dist" \
  src/contract.compact managed/contract
```

Use the standalone entrypoint when the consumer does not already include the VC
core:

```compact
include "did-midnight";
```

Use the composition entrypoint when assembling a larger contract. Include the
core root exactly once, then this extension:

```compact
include "credentials/composable";
include "did-midnight/composable";
```

The extension exports `MidnightDIDMethodBinding`,
`MidnightDIDHolderBinding`, and circuits that validate the method binding, bind
a proof or holder, bind an authorized signer descriptor, and derive a stable
binding root.

The exported `assertMidnightDID*` circuits are low-level equality checks, not
proof-of-possession checks. For issuance use
`VC<>::assertValidCredentialProof` only for cryptographic validity of the
self-declared issuer. Authorization-aware issuance MUST use
`VC<>::assertAuthorizedIssuerProof` unless equivalent authorization is enforced
independently. For
presentation, use
`ExplicitHolderPresentationProof<>::assertValidPresentationProof` with the
credential and an independently accepted
`MidnightDIDHolderBinding.methodBinding.publicKey`, followed by
`assertMidnightDIDHolderBinding` to validate the authentication relationship and
the proof and holder references against the supplied DID method snapshot. The
holder helper does not independently accept the snapshot's state version. The
complete method-binding root must be pinned or
authenticated outside the circuit; supplying a matching binding and key as an
untrusted witness does not establish DID authorization. Schema-specific
disclosure relations remain separate. Authority and verifier decisions likewise
require the core
`assertValidSignerAuthorizationProof` or `assertAuthorizedVerifierProof`
circuit.

The packed-package release gate compiles and executes one synthetic composition
using only public tarball surfaces. It resolves separate issuer and holder
Midnight DID methods, validates nonempty schema metadata with
`@midnightntwrk/credential-model`, signs typed credential and presentation
bodies, and rejects credential-claim, disclosure, body, issuer, holder, method,
key, relationship, context, and signature substitution. This is
package-composition evidence, not
an issuance protocol, product credential schema, wallet flow, or trust-policy
implementation.

## Snapshot trust boundary

These circuits prove internal consistency between values already supplied to a
consumer contract. They do not query the DID contract, including on Ledger9,
and therefore do not prove that a method is current. The consumer must pin an accepted binding
root or verify an authority-signed descriptor before relying on it. DID and
Trust Registry policy stays outside this package.

The selected build profile is Compact `0.36.0`, runtime `0.21.0`, backend
`zkir-3.2.0-rc.2`, and public npm cohort `@midnightntwrk/ledger-v9@1.0.2`.
Schema-2 build manifests distinguish backend identity from Ledger support.
Ledger9 cross-contract validation is outside this extension; capability does
not imply live-resolution guarantees. Bounded local proof validation does not
establish live provider or deployment support.

## Compatibility and support

- The TypeScript surface is ESM-only and supports Node.js 24 or newer.
- The selected source adapter profile is Midnight DID `1.0.0-rc4`, with canonical
  0.7-compatible coordinates; it is not compatible with raw
  0.6 little-endian DID-document snapshots.
- Both Compact packages select compiler `0.36.0` / runtime `0.21.0` together.
  Use exact published DID domain/Schnorr RC4 packages, never sibling sources.
  Ledger8 DIDs require explicit application migration/rebinding, not a
  transparent history-preserving upgrade. See the migration guide for limits.
- During `0.x`, breaking API changes may ship in a minor release. Keep exact
  versions pinned and read [`CHANGELOG.md`](./CHANGELOG.md) before upgrading.
- Release candidates are supported only until a newer candidate or stable
  release in the same minor line is published.

Technical ownership belongs to `@midnightntwrk/ex-identus`. Release operations
belong to `@midnightntwrk/mn-sre`. Security reports follow the repository
[`SECURITY.md`](../../SECURITY.md) process.
