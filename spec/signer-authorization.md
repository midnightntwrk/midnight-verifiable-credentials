# Signer Authorization

## Purpose

VC and VP proof validity establishes control of the public key carried by the
proof. It does not establish that an application accepts that key as an issuer
or verifier. Signer authorization is the optional, source-neutral binding
between an exact verification method/key, a role, and a scope.

A consumer MAY verify VC proofs without applying signer authorization. Such a
result is a cryptographic-validity result only and MUST NOT be represented as a
trust-policy decision.

## Authorization sources

A consumer MAY obtain an authorization descriptor from local application
governance or from an external authority such as a Trust Registry. The source
does not change credential or presentation proof semantics.

When local governance installs a descriptor, the consuming contract owns the
authorization lifecycle. When an external authority supplies a descriptor,
the consumer MUST verify a domain-separated authority proof against a locally
configured verification method and public key before materializing it.

This profile does not synchronously call DID or Trust Registry contracts,
including on Ledger9. Consumers therefore MUST keep the accepted descriptor or
authority key in their own ledger state. Relayers MAY transport signed decisions but MUST NOT be treated
as authorities.

### Local flow without a Trust Registry

1. The application obtains an issuer proof and complete credential.
2. It verifies the credential-derived issuance proof.
3. It applies its local issuer policy, optionally represented by a descriptor
   installed through the consuming contract's deployment or governance path.
4. It evaluates holder binding, status, and application policy separately.

The local installation path is a trust boundary. A descriptor supplied as an
ordinary witness is not trusted merely because it is structurally valid.

### Authority-backed flow

1. An external authority evaluates DID state and its own issuer or verifier
   policy off chain or in its owning contract.
2. It creates a descriptor with a newer logical decision sequence.
3. It signs the domain-bound decision root with its configured Jubjub key.
4. A relayer submits the descriptor and proof to the consuming contract.
5. The consumer verifies the authority anchor, domain, signature, and lifecycle
   transition before replacing local state.
6. Later credential or verifier-request checks read only that materialized
   state.

Relaying does not make revocation synchronous. Until the newer decision is
accepted by the consumer, the consumer continues to apply its newest stored
decision.

## Authorized signer descriptor

An authorized signer descriptor contains:

- `version`, which MUST be `1`;
- a non-zero `authorizationId` identifying one decision lifecycle;
- a positive `decisionSequence` ordering updates in that lifecycle;
- an authorization `state` of active, suspended, or revoked;
- a signer `role` of issuer or verifier;
- the exact `VerificationMethodRef` and native Jubjub public key;
- a positive `didStateVersion` recording the `midnight-did` state observed by
  the authorization source;
- the DID verification relationship checked by that source;
- a non-zero `scopeCommitment`; and
- a non-zero, opaque `policyCommitment`.

The public keys in both signer descriptors and authority anchors MUST be valid
Jubjub prime-subgroup points and MUST NOT be the identity point.

### Midnight DID method references

The published VC RC3 selected DID RC3, while current source pins the exact
published DID 1.0.0 stable cohort. Both retain canonical 0.7 big-endian Jubjub
coordinates. Strict packed consumers pass on the stable source graph. The earlier
bounded native signer proof evidence covers the compiler/runtime profile
separately and has not been rerun with DID 1.0.0 stable; see the documented limits in the
[migration gates](../docs/guides/ledger9-migration.md). The optional
`@midnightntwrk/credential-did-midnight` package owns the deterministic mapping
and structural Compact binding. Consumers still own resolver configuration,
DID-state acceptance, and trust policy.

`midnight-did` stores a verification-method identifier as a canonical fragment
reference in `Opaque<"string">`, whereas the VC core uses a fixed-width
`Bytes<32>` method reference. An adapter MUST set
`VerificationMethodRef.controllerAddress` to the exact Midnight DID contract
address and MUST set `methodId` to:

```text
SHA-256(UTF-8(canonical midnight-did fragment identifier))
```

The input is the exact, case-sensitive fragment stored by the Midnight DID
contract, for example `#key-1`. A DID adapter MUST first apply the Midnight DID
package's subject-binding and fragment-normalization rules. The canonical
fragment MUST NOT then be trimmed, case-folded, truncated, or padded. The
authorization source MUST retain that fragment so it can read the matching DID
entry and relationship before signing the descriptor. The conformance vectors
publish canonical fragments and expected 32-byte values.

This mapping is computed off chain. Compact cannot hash an
`Opaque<"string">` into provable state, and this profile does not call the DID
contract. The authority signature binds the resulting method reference, key,
DID contract address, and observed DID state version for the consumer.

The complete mapping and composition rules are specified in
[Midnight DID Binding](./midnight-did-binding.md).

Issuer authorization MUST use the `assertionMethod` verification relationship.
Verifier authorization MUST use `authentication` or `capabilityInvocation`.
These requirements describe the authorization source's attestation. The VC
core does not resolve or mutate a DID document.

For issuer authorization, `scopeCommitment` is the canonical persistent hash of
the exact `SchemaRef`. For verifier authorization, it is a consumer-defined
canonical commitment to a protocol-neutral signed request scope. Protocol and
transport definitions remain outside this specification.

Only an active descriptor authorizes an operation. A suspended or revoked
descriptor remains a valid signed lifecycle statement but MUST fail signer
authorization checks.

## Proof binding

An issuer authorization check MUST require all of the following:

1. the descriptor is structurally valid and active;
2. its role is issuer and its relationship is `assertionMethod`;
3. its scope equals the credential schema commitment;
4. the credential issuer verification method equals the proof signer;
5. its verification-method controller and method ID equal the proof signer
   reference; and
6. its Jubjub public key equals `Proof.publicKey`.

`VC<>::assertAuthorizedIssuerProof` accepts the complete credential and derives
its schema, issuer reference, and body root internally before verifying both the
normal issuance-context signature and the authorization binding. Consumers MUST
use this composed helper when making an authorization-aware credential decision.
`assertAuthorizedIssuerDescriptor` is a lower-level signer-and-scope primitive;
it does not verify that a credential carries those fields and does not inspect
or verify `Proof.signature`. A proof with a forged signature can satisfy this
primitive when its method/key metadata matches the descriptor. It MUST NOT be
used as an authorization decision without the composed credential proof check.

A verifier authorization check verifies a proof over the request scope with
the `midnight:vc:verifier-req:v1` context and applies the same exact method/key
binding. It MUST NOT be applied to the holder's presentation proof as though
the verifier signed the presentation.

## Authority proof

An authority-signed descriptor uses the existing `Proof` structure with the
`midnight:vc:signer-auth:v1` context tag. The proof signs a decision root that
contains the complete canonical descriptor root and the configured authority
`domainCommitment`.

The roots are derived as:

```text
descriptorRoot = persistentHash<AuthorizedSignerDescriptor>(descriptor)

decisionRoot = persistentHash<Vector<2, Bytes<32>>>([
  domainCommitment,
  descriptorRoot
])
```

The proof signer reference, public key, and non-zero domain commitment MUST equal
a locally configured authority anchor. The domain commitment MUST uniquely bind
the intended network and consuming contract or registry profile; consumers MUST
NOT reuse a generic value across those domains. At minimum, its canonical
preimage MUST identify the Midnight network and consuming contract. A
registry-backed profile SHOULD additionally identify the registry and authority
profile. The core accepts the resulting `Bytes<32>` commitment and does not
define a portable string encoding for that preimage.

`Proof.createdAt` MUST equal
`decisionSequence` under this context. This equality defines sequence semantics
only; it does not establish wall-clock time.

## Time and freshness

Compact integer values and witnesses do not authenticate real-world datetime.
Consequently, `decisionSequence` and `didStateVersion` are logical state
versions, not Unix timestamps.

`issuedAt`, `expiresAt`, and `Proof.createdAt` are signed numeric assertions
unless a consuming application supplies a separately authenticated time source.
An implementation MUST NOT compare a caller- or witness-supplied current time
to an expiry and represent that result as trusted time.

This version defines current-trust semantics: a signer is trusted according to
the newest authorization decision processed by the consumer. Consumers MUST
reject an update whose sequence is not greater than the stored sequence for the
same authorization. They MUST also reject an update whose observed DID state
version is lower than the preceding descriptor. Registry-backed deployments
require a relayer or monitor; revocation is not visible to a consumer
until the signed update is processed.

Historical claims such as “trusted at issuance time” require an independently
authenticated registry sequence or ledger event and are outside this version.

For the same `authorizationId`, an update MAY replace the signer method/key,
role, relationship, scope, or policy when the authority signs the complete
new descriptor. Such a replacement is a new current decision, not inheritance
from the previous key or role. The sequence MUST increase and the observed DID
state version MUST NOT decrease.

## DID key rotation

A changed DID key or DID state version does not silently inherit an existing
authorization. The authorization source MUST issue a newer descriptor binding
the replacement method/key before consumers accept it. A consumer that has
processed a newer suspended, revoked, or replacement decision MUST reject
replay of an older active descriptor.

Revocation is terminal for an `authorizationId`. Re-authorizing a previously
revoked signer requires a new authorization ID. Suspension MAY return to active
through a newer authority decision.

## Trust Registry profile

A Trust Registry integration SHOULD produce the same complete descriptor and
authority proof defined above. Its profile MUST define a canonical
`domainCommitment` preimage that includes the Midnight network, consuming
contract, registry identifier, and authority or registry contract identity.
The consumer pins the resulting commitment and authority verification method;
it does not call the registry contract, including on Ledger9. Trust Registry policy
evaluation, governance, DID resolution, decision delivery, and key rotation
remain outside the VC core.
