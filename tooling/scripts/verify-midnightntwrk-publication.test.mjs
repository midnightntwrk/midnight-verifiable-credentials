import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("./verify-midnightntwrk-publication.mjs", import.meta.url));

test("new-scope verification checks every tarball and requested npm tag", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "vc-new-scope-verify-"));
  try {
    const tarballs = path.join(root, "tarballs");
    const packageDir = path.join(root, "package");
    mkdirSync(tarballs);
    mkdirSync(packageDir);
    for (const name of ["credential-model", "credential-compact"]) {
      writeFileSync(path.join(packageDir, "package.json"), JSON.stringify({ name: `@midnight-ntwrk/${name}`, version: "1.0.0", private: false }));
      const packed = spawnSync("tar", ["-czf", path.join(tarballs, `${name}.tgz`), "-C", root, "package"]);
      assert.equal(packed.status, 0, String(packed.stderr));
    }
    const npm = path.join(root, "npm");
    writeFileSync(npm, `#!/usr/bin/env bash
set -euo pipefail
if [[ "$1" != "view" ]]; then exit 1; fi
if [[ "$2" == *@1.0.0 && "$3" == "version" ]]; then echo 1.0.0; exit 0; fi
if [[ "$3" == "dist-tags.latest" ]]; then echo 1.0.0; exit 0; fi
exit 1
`);
    chmodSync(npm, 0o755);
    const env = { ...process.env, NPM_COMMAND: npm };
    const good = spawnSync(process.execPath, [script, tarballs, "1.0.0", "latest", "2"], { env, encoding: "utf8" });
    assert.equal(good.status, 0, good.stderr);
    assert.match(good.stdout, /2 packages visible/u);

    const partial = spawnSync(process.execPath, [script, tarballs, "1.0.0", "latest", "3"], { env, encoding: "utf8" });
    assert.notEqual(partial.status, 0);
    assert.match(partial.stderr, /expected 3 release tarballs/u);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
