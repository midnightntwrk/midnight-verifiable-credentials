# Midnight DID Binding

## Purpose

The Midnight DID binding maps a resolved, subject-owned native Jubjub
verification method into the protocol-independent VC/VP structures. It is an
optional extension: the core VC/VP primitives remain usable with another
verification-method source.

The binding does not define DID creation or mutation, key custody, trust
policy, credential exchange, or a transport protocol. It reuses the core proof
semantics without defining a second signature scheme or challenge domain.

## Resolution profile

Except for the authenticated historical-snapshot migration defined under
[Canonical mapping](#canonical-mapping), an implementation MUST resolve an
on-chain `did:midnight` through a resolver compatible with the published DID
cohort selected by that VC release. The published VC RC3 used DID RC3; current
source pins published DID 1.0.0 for the selected Ledger9 migration profile. The canonical
coordinate profile is retained from 0.7. Full consumer
compatibility remains subject to the
[migration validation gates](../docs/guides/ledger9-migration.md).
The live-resolution path MUST reject:

- an unresolved or deactivated DID;
- a DID document whose subject differs from the requested DID;
- an off-chain Midnight DID, because it has no Compact contract address;
- a DID whose network differs from the caller's required `expectedNetwork`;
- a verification method not controlled by the DID subject;
- a method absent from the requested verification relationship;
- a non-`JsonWebKey` method;
- a key other than native `EC`/`Jubjub`; and
- a missing, zero, non-decimal, or greater-than-`uint64` DID `versionId`.

The supported relationships are `assertionMethod`, `authentication`, and
`capabilityInvocation`. Issuer authorization requires `assertionMethod`.
Holder binding requires `authentication`. Verifier authorization requires
`authentication` or `capabilityInvocation`.

## Canonical mapping

`VerificationMethodRef.controllerAddress` MUST contain the exact 32-byte
contract address encoded by the DID subject.

The caller MUST supply `expectedNetwork` to
`resolveMidnightDIDMethodBinding`. The adapter MUST compare it with the network
parsed from the DID before accepting the resolved document. The adapter MUST
commit the parsed network as `networkCode: Uint<8>` in the Compact binding,
using this fixed mapping:

| Midnight DID network | `networkCode` |
| --- | ---: |
| `Undeployed` | 0 |
| `DevNet` | 1 |
| `Testnet` | 2 |
| `Mainnet` | 3 |
| `Preview` | 4 |
| `Preprod` | 5 |

`Offchain` has no code and remains unsupported. A future or unknown network
MUST fail closed until the mapping is explicitly extended. Consumers MUST NOT
derive the code from locale, display names, or resolver configuration. The
code is part of every method-binding root; a pinned root from an earlier
version lacks this commitment and MUST be recomputed and reauthorized.

The verification method MUST be a fragment of that subject. After applying the
Midnight DID package's subject-binding and reference normalization rules,
`VerificationMethodRef.methodId` MUST be:

```text
SHA-256(UTF-8(canonical fragment))
```

The hash input includes the leading `#` and remains case-sensitive. For
example, `#key-1` and `#Key-1` are different methods.

Jubjub JWK `x` and `y` coordinates MUST use the Midnight DID 0.7 profile:
canonical unpadded base64url of exactly 32 unsigned big-endian bytes, with each
decoded integer below the Jubjub base-field modulus. The binding MUST use the
public `decodeJubjubJwkCoordinate` codec from
`@midnightntwrk/midnight-did-domain`.

Midnight DID 0.6 used fixed-width little-endian coordinate bytes. Persisted 0.6
DID-document snapshots MUST NOT be supplied directly to the 0.7 binding.
Consumers MUST either re-resolve the DID through a 0.7-compatible resolver or
perform an explicit migration whose authenticated provenance establishes the
snapshot's DID, verification method, relationship, positive observed
`versionId`, network, and 0.6 encoding profile. That migration MUST decode the known 0.6
little-endian coordinates and re-encode the same native point in the canonical
0.7 profile while preserving the authenticated binding fields. The binding
MUST NOT guess the profile by trying both byte orders. Resolver `versionId`
describes ledger state and MUST NOT be used as an encoding-version
discriminator. Some 0.6 byte strings are also valid 0.7 coordinate encodings
and will silently map to a different native point, so range validation alone is
not a migration detector.

After successful re-resolution or migration, consumers MUST discard or
quarantine the old snapshot. Outside the authenticated, version-specific
migration defined above, reinterpretation or byte reversal is forbidden. A
migration MUST use the known 0.6 profile directly and MUST NOT trial both byte
orders. An offline migration reconstructs an authenticated historical binding;
it does not prove that the DID remains active or that the method is current.
The migration provenance MUST authenticate that the DID was not deactivated at
the observed historical state. The migrated snapshot MUST still satisfy the
on-chain subject, subject match, subject-owned method, relationship membership,
`JsonWebKey`, native `EC`/`Jubjub`, and positive `uint64` `versionId`
requirements above. A consumer MUST expose the canonical migrated snapshot
through a `MidnightDIDResolutionSource` and MUST invoke
`resolveMidnightDIDMethodBinding`; it MUST NOT construct a
`MidnightDIDMethodBinding` directly. This preserves the adapter's subject,
controller, relationship-membership, key-profile, state-version, and canonical
method-ID checks.
Consumers MUST apply the snapshot trust boundary below before relying
on that binding for authorization.

`didStateVersion` MUST equal the positive resolver `versionId` observed for the
document used to create the binding. It is a logical ledger state version, not
a timestamp.

## Compact extension

`MidnightDIDMethodBinding` contains the canonical verification-method
reference, fixed network code, native Jubjub key, observed DID state version,
and verification relationship. Its root is the canonical Compact persistent
hash of the complete structure.

Each extension operation owns a different part of that binding:

| Operation | Checks | Does not establish |
| --- | --- | --- |
| `assertValidMidnightDIDMethodBinding` | non-empty method reference, supported network code, usable native Jubjub key, and positive state version | current DID state, a role-specific relationship, or proof of possession |
| `midnightDIDMethodBindingRoot` | validates and commits the complete method reference, network, key, state version, and relationship | who accepted or pinned that root |
| `assertMidnightDIDProofMatchesMethod` | proof signer reference and key equal the supplied method binding | signature validity, an independently accepted state version, or relationship policy |
| `assertMidnightDIDHolderBinding` | authentication relationship, holder reference, proof reference, and proof key equal the supplied method binding | signature validity or independent acceptance of the supplied state version |
| `assertMidnightDIDSignerAuthorization` | descriptor method reference, key, state version, and relationship equal the supplied method binding | the authority signature or governance policy that authorized the descriptor |

The core `Proof` and `ExplicitHolderBinding` values do not carry a separate DID
state version. Their equality checks therefore cannot compare one. A consumer
binds state-version acceptance by pinning the complete method-binding root or
by matching the binding against an authenticated signer descriptor. The holder
helper additionally requires the `authentication` relationship; the proof
helper does not apply relationship policy.

The binding circuits establish reference and key equality only. They do not
verify a signature or authenticate a credential, presentation, authorization
decision, or verifier request. A consumer MUST also invoke the matching core
context proof circuit over a body root derived from the complete input:

- cryptographic-only issuance proof validation uses
  `VC<>::assertValidCredentialProof`; authorization-aware issuance MUST use
  `VC<>::assertAuthorizedIssuerProof` unless equivalent authorization is
  enforced independently;
- presentation validates the complete presentation envelope, matches its
  holder binding, derives `VP<>::presentationBodyRoot`, and invokes
  `assertValidPresentationContextProof`; and
- authority and verifier decisions use
  `assertValidSignerAuthorizationProof` and
  `assertAuthorizedVerifierProof`, respectively.

Calling `assertMidnightDIDProofMatchesMethod`,
`assertMidnightDIDHolderBinding`, or
`assertMidnightDIDSignerAuthorization` alone MUST NOT be represented as proof
of possession or an authenticated VC/VP decision.

An implementation MAY provide software signing helpers for the issuance and
presentation contexts. The caller MUST derive the body root from the complete
VC or VP with the matching core circuit and supply that root to the signing
helper. The helper does not receive a complete VC or VP and cannot derive or
validate that envelope itself. It MUST derive the challenge with the matching
core challenge circuit, MUST require the signing public key to equal the
resolved method binding, and MUST use a fresh nonzero nonce. It MUST return a
proof accepted by both the matching core context verifier and the Midnight DID
method-binding circuit. The Midnight DID contract payload-signing challenge is
not an equivalent VC/VP challenge.

A software helper that accepts raw key material MUST derive its nonce from the
secret, operation domain, complete signed inputs, and fresh cryptographic
entropy. A wallet or hardware-backed implementation SHOULD retain the scalar
inside its signing boundary and perform the same nonce/challenge/response flow.

The standalone `did-midnight.compact` entrypoint exports the exact union of the
core and Midnight DID extension circuits. The
`did-midnight/composable.compact` entrypoint exports only the Midnight DID
extension circuits and requires a consumer to include the VC core composition
root exactly once before it. Both published surfaces are bound by the
conformance circuit inventories.

## Snapshot trust boundary

The binding establishes consistency between resolved off-chain input and values
used by a consumer contract. This extension does not call the DID contract,
even on Ledger9, and therefore cannot independently establish that the supplied
state is current.

A consumer that makes a trust decision MUST either pin an accepted method
binding root through its own governance path or verify an authority-signed
`AuthorizedSignerDescriptor`. A caller-supplied binding that is merely
structurally valid MUST NOT be represented as current DID or trust-registry
evidence.

The selected migration targets Compact `0.36.0`, runtime `0.21.0`, backend
`zkir-3.2.0-rc.2`, and public npm cohort `@midnightntwrk/ledger-v9@1.0.2`.
Compiler backend identity is not the npm Ledger version. Cross-contract DID
validation remains outside this extension. Ledger8 DID replacement changes
DID/address and requires explicit consumer rebinding or reissuance policy;
see the migration guide for artifact/key and evidence limits.
