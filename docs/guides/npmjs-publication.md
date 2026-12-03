# npmjs Publication Runbook

This runbook covers public releases of reusable packages from
`midnight-verifiable-credentials`. Concrete credential schemas, prototypes,
use cases, reporting packages, and integration infrastructure are never part
of this release train.

## Ownership

- Technical package owner: `@midnightntwrk/ex-identus`
- npm credentials and incident owner: `@midnightntwrk/mn-sre`
- Security disclosure and escalation: [`SECURITY.md`](../../SECURITY.md)

## Authentication

The normal release workflow uses npm trusted publishing through GitHub OIDC.
It does not receive a long-lived npm token. Each publish runs in the protected
`npm-publish-stable` GitHub environment and requests `id-token: write` only for the
publishing job.

An npm owner must configure a trusted publisher on all supported packages
with these exact values:

| Setting | Value |
| --- | --- |
| Organization | `midnightntwrk` |
| Repository | `midnight-verifiable-credentials` |
| Workflow filename | `publish.yml` |
| Environment | `npm-publish-stable` |
| Allowed action | `npm publish` |

The GitHub environment should require the designated release reviewers and
permit only the repository release branches. `@midnightntwrk/mn-sre` owns the
npm trusted-publisher bindings and incident response. Never place a token in
repository files, workflow inputs, command arguments, artifacts, or logs.

npm trusted publishing requires npm 11.5.1 or newer and Node.js 22.14.0 or
newer. The workflow uses the repository's Node.js 24 baseline and rejects an
older npm CLI before any release work begins.

npm OIDC authorizes publication but not separate `dist-tag` or `access`
commands. The normal path therefore applies public access and the intended tag
as options to `npm publish` and performs no separate authenticated mutation.
By default, `--tag rc` applies `rc` and preserves `latest`. Only a stable
release may move `latest`.
The workflow snapshots every dist-tag, records absent `latest` and `rc` tags
explicitly, verifies the selected tag independently, and fails if any
non-selected tag changes. Registry metadata errors fail closed. A tokenless
idempotent rerun is a no-op when the immutable version and requested tag already
exist. Publication runs share one repository-wide concurrency group, so RC and
stable jobs cannot mutate separate tags at the same time.
If the version exists under the wrong tag, the workflow stops and reports that
a separately authorized maintenance operation is required. See the
[npm trusted-publishing limitations](https://docs.npmjs.com/trusted-publishers/#limitations-and-future-improvements).

## Release gates

For the selected Ledger9 migration, follow the
[compiler/runtime/DID and schema-2 metadata contract](./ledger9-migration.md).
Compiler/backend probes do not replace frozen-install, strict declaration,
conformance/negative-vector, clean packed-consumer/installed-graph or proving
parameter evidence. Do not publish a partial toolchain migration with an old
lockfile or dependency hash. This guide does not authorize publication.

Before dispatch:

1. After a stable release, advance the root and every publishable package
   manifest to the next approved stable base before creating its first RC.
2. Confirm the release PR is merged to the intended branch and CI is green.
3. Confirm `workspace-catalog.mjs --publishable-paths` lists only approved
   reusable packages.
4. Confirm the package changelog, support policy, and version are current.
5. Confirm all packages have the exact npm trusted-publisher configuration
   above and the `npm-publish-stable` GitHub environment is protected.
6. Confirm the requested version does not already contain different bytes.
7. For the next DID-bound VC candidate, verify the exact new-scope DID domain,
   Jubjub Schnorr, and development DID package versions on npm: inspect their
   `rc` tags, tarball integrity and dependency metadata, and match those bytes
   to the corresponding upstream release artifacts. Then pin those versions in
   the DID binding, regenerate the lockfile under the existing supply policy,
   and check that packed VC manifests and clean consumer installs resolve the
   new-scope DID graph. Keep the RC dispatch on hold until that graph passes
   conformance and the bounded signer proof checks.

The workflow reruns `./run.sh --light`, validates the packed release contents,
runs local clean-consumer tests, generates SBOMs, and publishes with provenance. It uploads
the tested tarballs and SPDX SBOMs as a 90-day GitHub Actions artifact.
Before an RC build starts, it fails closed if the manifest base is older than
the current npm `latest` version of any catalog package. An equal base is
allowed only when `latest` is a prerelease of that base; an equal stable latest
requires a newer base. A stable build permits an equal base for an idempotent
rerun, but rejects any base older than npm `latest`.
Individual catalog packages without a published version are allowed so a new
package can join an existing release train. The guard rejects a catalog where
every package appears absent, because that result cannot be distinguished
safely from a registry or configuration failure.
An existing package without a `latest` tag also blocks publication until its
registry state is triaged explicitly.

## Prerelease publication

Published channels for the new scope (registry verified 2026-12-03):

| Channel | Version | Meaning |
| --- | --- | --- |
| `latest` | `1.0.0` | First stable release; see the [GitHub release](https://github.com/midnightntwrk/midnight-verifiable-credentials/releases/tag/v1.0.0) |
| `rc` | `1.0.0-rc3` | Preserved evaluation release |

Update this table and all guarded install examples only after registry
verification succeeds. Cutting a changelog section or merging a release PR does
not make a version installable.

### 1.0.0 RC series

The reviewed source base is prepared as `1.0.0` in the root and all three
supported package manifests. The new scope has published `1.0.0-rc3`; any
later RC needs an unused higher index and separate authorization.

Use the existing undotted `-rcN` spelling, matching the
[published Midnight DID RC3](https://github.com/midnightntwrk/midnight-did/releases/tag/v1.0.0-rc3)
and this repository's earlier npm RCs. Both `-rc1` and `-rc.1` are valid
[SemVer prereleases](https://semver.org/spec/v2.0.0.html#spec-item-9), but they
are distinct versions. Do not mix suffixes within this release sequence. The
DID binding now pins exact `@midnightntwrk` DID `1.0.0` dependencies with
Ledger 9 `1.0.2`. The exact stable DID release-age exceptions in
`pnpm-workspace.yaml` require maintainer review and removal after
2026-12-09 13:51 UTC. The npm RC3 version is `1.0.0-rc3`.

Keep committed manifests at the stable base, not the suffixed version. The RC3
preflight used this read-only candidate check:

```bash
node ./tooling/scripts/prepare-release-version.mjs \
  --channel rc --rc-index 3 --dry-run --json
```

The result names `1.0.0-rc3`, npm tag `rc`, and three packages. The explicitly
authorized RC3 publication dispatched `Publish npmjs Packages` from `develop`
with:

```text
channel: rc
rc_index: 3
```

The completed [RC3 workflow](https://github.com/midnightntwrk/midnight-verifiable-credentials/actions/runs/46643949728)
used source `3e21a4fb63b0eb5e9cce58d94b877e1177074fdd` (attempt 1). Its
release-evidence archive, artifact `15488015365`, has SHA-256
`8e440ced1425f44008655981f2a288e54e52e40e4ab61efe75400dc7255a527a`.
The archive tarballs match npm, their SPDX checksums match, and each package's
provenance signature identifies that workflow attempt. The `rc` tags moved to
RC3 while `latest` stayed at RC2. The release graph contains:

- `@midnightntwrk/credential-model`
- `@midnightntwrk/credential-compact`
- `@midnightntwrk/credential-did-midnight`

The workflow preserves an existing `latest` tag and fails if npm changes it
during a prerelease.

Source manifests retain the approved base version. The workflow applies the
channel suffix only to its ephemeral release checkout, so the reviewed source
stays ready for the next channel dispatch.

Branch rules are fail closed:

- `rc`: `develop` or `main`
- `release`: `main` only

Automatic publication on pushes is intentionally disabled.

## Stable publication

The first stable publication completed on 2026-12-03. Its source used the
approved `1.0.0` manifest base and the published DID `1.0.0` cohort; the
[GitHub release](https://github.com/midnightntwrk/midnight-verifiable-credentials/releases/tag/v1.0.0)
contains the run and registry evidence.
The steps below describe how to prepare a future stable promotion.

The immutable `1.0.0` npm bytes correspond to the signed `v1.0.0` source tag.
Post-release package README corrections on `main` change packed bytes while
the manifests still say `1.0.0`. Do not dispatch another `1.0.0` publish from
this later `main`: the byte comparison must reject it. Verify the existing
release read-only against its artifact and npm metadata instead. A future
publication needs a coordinated new version; [issue #798](https://github.com/midnightntwrk/midnight-verifiable-credentials/issues/798)
tracks the proposed `1.0.1` README correction.

| VC source edge | Stable release pin |
| --- | --- |
| Adapter runtime: `@midnightntwrk/midnight-did-domain` | `1.0.0` |
| Adapter runtime: `@midnightntwrk/midnight-did-jubjub-schnorr` | `1.0.0` |
| Adapter development: `@midnightntwrk/midnight-did` | `1.0.0` |
| Resolved transitive: `@midnightntwrk/midnight-did-contract` | `1.0.0` |
| Packed adapter dependency: `@midnightntwrk/credential-compact` | `1.0.0` |

The Compact edge remains `workspace:*` in source and is rewritten to the exact
VC version in each published tarball. For the next stable release, refresh the
lockfile and Nix pnpm hash,
remove expired release-age exceptions, rebuild package-owned Compact artifacts,
and rerun the light, docs, packed-consumer, and native compatibility gates
against the published DID stable packages. Check DID stable provenance and
artifact identities before claiming compatibility. Review the stable source
and release promotion to `main`, require green checks there, and obtain release
authorization. Then dispatch `Publish npmjs Packages` from `main` with:

```text
channel: release
rc_index: <empty>
```

The release channel publishes the exact manifest version under `latest`; the
publish command does not intentionally mutate `rc`. Stable publication from
`develop` causes the publish job to be skipped before evidence or packages are
produced; operators MUST treat that skipped job as a failed release attempt.
The workflow verifies the selected `latest` tag, while the operator must compare
`rc` with the pre-dispatch snapshot in the release-evidence artifact.

## Verification

The workflow waits for bounded npmjs propagation, installs each exact package
version into a fresh temporary project, rejects local locators, and runs the
cataloged Node, TypeScript, browser, and applicable Compact checks.

Pass `VERSION` and `TAG` as positional arguments to the verifier below so the
selected values cannot be shadowed by defaults. This example verifies the
published stable `1.0.0` under `latest`:

```bash
verify_release() (
  set -euo pipefail
  VERSION="${1:?usage: verify_release VERSION TAG}"
  TAG="${2:?usage: verify_release VERSION TAG}"
  NPM_REGISTRY=https://registry.npmjs.org/
  verification_failed=0
  if ! package_paths="$(node \
    ./tooling/scripts/workspace-catalog.mjs --publishable-paths)"; then
    printf 'unable to read the publishable package catalog\n' >&2
    exit 1
  fi
  if [[ -z "$package_paths" ]]; then
    printf 'publishable package catalog is empty\n' >&2
    exit 1
  fi
  while IFS= read -r package_path; do
    if ! package="$(node -p \
      "require('./${package_path}/package.json').name")"; then
      printf 'unable to read package metadata for %s\n' "$package_path" >&2
      verification_failed=1
      continue
    fi
    if ! actual_version="$(npm view --registry "$NPM_REGISTRY" \
      "${package}@${VERSION}" version)"; then
      printf 'unable to read %s@%s\n' "${package}" "${VERSION}" >&2
      verification_failed=1
    elif [[ "${actual_version}" != "${VERSION}" ]]; then
      printf 'expected %s version=%s, got %s\n' \
        "${package}" "${VERSION}" "${actual_version}" >&2
      verification_failed=1
    fi
    if ! actual_tag="$(npm view --registry "$NPM_REGISTRY" \
      "${package}" "dist-tags.${TAG}")"; then
      printf 'unable to read %s dist-tag %s\n' "${package}" "${TAG}" >&2
      verification_failed=1
    elif [[ "${actual_tag}" != "${VERSION}" ]]; then
      printf 'expected %s %s=%s, got %s\n' \
        "${package}" "${TAG}" "${VERSION}" "${actual_tag}" >&2
      verification_failed=1
    fi
    if ! npm view --registry "$NPM_REGISTRY" "${package}" dist-tags --json; then
      printf 'unable to read %s dist-tags\n' "${package}" >&2
      verification_failed=1
    fi
  done <<< "$package_paths"
  exit "$verification_failed"
)

verify_release 1.0.0 latest
```

For an RC readback, pass its exact prerelease version and `rc` instead. The
workflow verifies the selected tag and fails
if any other recorded tag is added, removed, or changed relative to the
pre-dispatch snapshot. Inspecting `release-state.json` from the release-evidence
artifact remains useful secondary evidence, but it is not the only guard for
stable channels. Retain the workflow URL and artifact with the release record.

## Retry and rollback

npm package versions are immutable. A rerun skips an existing exact version.
It is a no-op when the requested dist-tag is already correct. A mismatched tag
requires a separate, human-authorized npm maintenance operation because OIDC
does not authorize `npm dist-tag`. Never unpublish a consumed release as a
routine rollback.

A successful `npm publish` response means npm accepted the mutation, but the
new version may remain temporarily absent from registry reads. If the workflow
times out after publication, do not immediately rerun the publishing job.
Preserve the run evidence and repeat the read-only verification commands above
until the propagation window has been ruled out. Rerun only after confirming
the exact version is absent; the workflow will otherwise take its idempotent
verification path.

For a bad RC:

1. Move or remove the `rc` tag so new consumers cannot select it.
2. Deprecate the bad immutable version with a concise migration message.
3. Fix the source and publish the next RC index.
4. Record the affected version, workflow run, impact, and corrective action.

Example operator commands:

```bash
rollback_rc() (
  set -euo pipefail
  VERSION="${1:?usage: rollback_rc CONFIRMED_BAD_RC}"
  NPM_REGISTRY=https://registry.npmjs.org/
  view_stderr="$(mktemp)"
  trap 'rm -f "$view_stderr"' EXIT
  if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+-rc[1-9][0-9]*$ ]]; then
    printf 'refusing rollback: %s is not an RC version\n' "$VERSION" >&2
    exit 1
  fi
  if ! package_paths="$(node \
    ./tooling/scripts/workspace-catalog.mjs --publishable-paths)"; then
    printf 'unable to read the publishable package catalog\n' >&2
    exit 1
  fi
  if [[ -z "$package_paths" ]]; then
    printf 'publishable package catalog is empty\n' >&2
    exit 1
  fi
  packages=()
  while IFS= read -r package_path; do
    if ! package="$(node -p \
      "require('./${package_path}/package.json').name")"; then
      printf 'unable to read package metadata for %s\n' "$package_path" >&2
      exit 1
    fi
    packages+=("$package")
  done <<< "$package_paths"
  published_packages=()
  for package in "${packages[@]}"; do
    if ! current_rc="$(npm view --registry "$NPM_REGISTRY" \
      "$package" dist-tags.rc 2>"$view_stderr")"; then
      view_error="$(<"$view_stderr")"
      if grep -Eq '(E404|404 Not Found)' \
        <<< "$current_rc"$'\n'"$view_error"; then
        current_rc=""
      else
        printf 'unable to read %s rc tag: %s\n' \
          "$package" "$current_rc$view_error" >&2
        exit 1
      fi
    elif [[ -s "$view_stderr" ]]; then
      cat "$view_stderr" >&2
    fi
    if ! versions_json="$(npm view --registry "$NPM_REGISTRY" \
      "$package" versions --json 2>"$view_stderr")"; then
      view_error="$(<"$view_stderr")"
      if grep -Eq '(E404|404 Not Found)' \
        <<< "$versions_json"$'\n'"$view_error"; then
        continue
      fi
      printf 'unable to read published versions for %s: %s\n' \
        "$package" "$versions_json$view_error" >&2
      exit 1
    elif [[ -s "$view_stderr" ]]; then
      cat "$view_stderr" >&2
    fi
    if node -e '
      const value = JSON.parse(process.argv[1]);
      const versions = Array.isArray(value) ? value : [value];
      process.exit(versions.includes(process.argv[2]) ? 0 : 1);
    ' "$versions_json" "$VERSION"; then
      published_packages+=("$package")
    elif [[ "$current_rc" == "$VERSION" ]]; then
      printf 'refusing rollback: %s rc tag names an unpublished version\n' \
        "$package" >&2
      exit 1
    fi
  done
  if [[ "${#published_packages[@]}" -eq 0 ]]; then
    printf 'nothing to roll back: %s is not published\n' "$VERSION"
    exit 0
  fi
  for package in "${published_packages[@]}"; do
    if ! current_rc="$(npm view --registry "$NPM_REGISTRY" \
      "$package" dist-tags.rc 2>"$view_stderr")"; then
      view_error="$(<"$view_stderr")"
      printf 'unable to re-read %s rc tag: %s\n' \
        "$package" "$current_rc$view_error" >&2
      exit 1
    elif [[ -s "$view_stderr" ]]; then
      cat "$view_stderr" >&2
    fi
    if [[ "$current_rc" == "$VERSION" ]]; then
      npm dist-tag rm --registry "$NPM_REGISTRY" "${package}" rc
    fi
    npm deprecate --registry "$NPM_REGISTRY" \
      "${package}@${VERSION}" "Use the replacement RC"
  done
)
```

The command is resumable after a partial failure: it accepts an already-absent
`rc` tag, preserves a tag that already points to a different version, and
rechecks every tag before each mutation. From the repository root, invoke it
with the confirmed bad RC, for example `rollback_rc 0.3.0-rc3`.

Do not move `latest` during RC rollback.

For a bad stable release:

1. Stop any pending promotion or dependent release.
2. Deprecate the bad immutable version with a concrete impact and upgrade
   message.
3. Fix the source and publish a new patch version; that successful release moves
   `latest` forward.
4. If impact requires immediately removing the bad version from `latest`, an npm
   owner must use a separately authorized, audited maintenance operation to move
   `latest` back to the last known-good version while the patch is prepared.
5. Record both tag states, affected versions, workflow runs, impact, and
   corrective action. Do not unpublish the consumed stable version as a routine
   rollback.

## Incident response

For suspected token, workflow, provenance, or tarball compromise:

1. Stop or reject pending publish jobs.
2. Revoke the npm token or trusted-publisher binding.
3. Remove affected moving tags without deleting evidence.
4. Preserve workflow logs, uploaded tarballs, SBOMs, provenance, and npm
   metadata.
5. Notify `@midnightntwrk/mn-sre`, the technical owner, and the security
   channel defined in `SECURITY.md`.
6. Publish a corrected version only after the source commit and evidence have
   been independently verified.
