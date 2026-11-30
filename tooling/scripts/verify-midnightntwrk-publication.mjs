#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { setTimeout } from "node:timers/promises";

import { readPublicRegistryMetadata } from "./npm-public-metadata.mjs";

const [directory, version, tag, expectedCountText] = process.argv.slice(2);
const expectedCount = Number(expectedCountText);
if (
  !directory ||
  !/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/u.test(version ?? "") ||
  !/^(?:latest|rc)$/u.test(tag ?? "") ||
  !Number.isSafeInteger(expectedCount) ||
  expectedCount < 1
) {
  throw new Error("usage: verify-midnightntwrk-publication.mjs <tarball-dir> <version> <latest|rc> <expected-count>");
}

const tarballs = readdirSync(directory).filter((name) => name.endsWith(".tgz"));
if (tarballs.length !== expectedCount) {
  throw new Error(`expected ${expectedCount} release tarballs; found ${tarballs.length}`);
}

const names = new Set();
for (const tarball of tarballs) {
  const manifest = JSON.parse(execFileSync("tar", ["-xOf", `${directory}/${tarball}`, "package/package.json"], { encoding: "utf8" }));
  if (!/^@midnight-ntwrk\/[a-z0-9-]+$/u.test(manifest.name) || manifest.version !== version || manifest.private === true) {
    throw new Error(`unexpected source package in ${tarball}`);
  }
  names.add(`@midnightntwrk/${manifest.name.split("/")[1]}`);
}
if (names.size !== expectedCount) {
  throw new Error("release tarballs contain duplicate package names");
}

const registry = "https://registry.npmjs.org/";
const npmCommand = process.env.NPM_COMMAND ?? "npm";
const failures = [];
for (let attempt = 1; attempt <= 20; attempt += 1) {
  failures.length = 0;
  for (const name of names) {
    try {
      const published = readPublicRegistryMetadata({ args: ["view", `${name}@${version}`, "version"], npmCommand, packageName: name, registry });
      const selectedTag = readPublicRegistryMetadata({ args: ["view", name, `dist-tags.${tag}`], npmCommand, packageName: name, registry });
      if (published !== version || selectedTag !== version) failures.push(`${name}: version=${published || "missing"}, ${tag}=${selectedTag || "missing"}`);
    } catch (error) {
      failures.push(`${name}: npm registry lookup failed (${String(error.stderr ?? error.message).trim()})`);
    }
  }
  if (failures.length === 0) {
    console.log(`[verify-midnightntwrk-publication] ${names.size} packages visible at ${version} with ${tag} dist-tag`);
    process.exit(0);
  }
  if (attempt < 20) await setTimeout(Math.min(15_000 * 2 ** (attempt - 1), 60_000));
}
throw new Error(`new-scope publication did not become verifiable: ${failures.join("; ")}`);
