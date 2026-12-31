"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createStorage } = require("../src/core/storage");

function withTempDirectory(run) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "notking-storage-"));
  try {
    run(rootDir);
  } finally {
    fs.rmSync(rootDir, { recursive: true, force: true });
  }
}

test("storage creates defaults and persists state/config changes", () => {
  withTempDirectory(rootDir => {
    const storage = createStorage({ fs, path, rootDir });
    assert.deepEqual(storage.getCfg("guild-1"), {});
    assert.deepEqual(storage.state.tickets, {});

    storage.state.warnings["guild-1"] = [{ id: "case-1" }];
    storage.saveState();
    storage.setCfg("guild-1", "staffRole", "role-1");

    const reloaded = createStorage({ fs, path, rootDir });
    assert.equal(reloaded.state.warnings["guild-1"][0].id, "case-1");
    assert.equal(reloaded.getCfg("guild-1").staffRole, "role-1");
  });
});

test("malformed JSON is not overwritten during startup", () => {
  withTempDirectory(rootDir => {
    const dataDir = path.join(rootDir, "data");
    fs.mkdirSync(dataDir, { recursive: true });
    const statePath = path.join(dataDir, "state.json");
    const original = "{ this is not valid JSON";
    fs.writeFileSync(statePath, original);

    const warnings = [];
    const storage = createStorage({
      fs,
      path,
      rootDir,
      logger: { warn: (...args) => warnings.push(args) }
    });

    assert.deepEqual(storage.state.tickets, {});
    assert.equal(fs.readFileSync(statePath, "utf8"), original);
    assert.equal(warnings.length, 1);
  });
});

test("invalid root values fall back to empty objects", () => {
  withTempDirectory(rootDir => {
    const dataDir = path.join(rootDir, "data");
    fs.mkdirSync(dataDir, { recursive: true });
    fs.writeFileSync(path.join(dataDir, "config.json"), "[]");
    fs.writeFileSync(path.join(dataDir, "state.json"), "null");

    const warnings = [];
    const storage = createStorage({
      fs,
      path,
      rootDir,
      logger: { warn: (...args) => warnings.push(args) }
    });

    assert.deepEqual(storage.configs, {});
    assert.deepEqual(storage.state.tickets, {});
    assert.equal(warnings.length, 2);
  });
});

test("setCfg rejects missing identifiers and empty keys", () => {
  withTempDirectory(rootDir => {
    const storage = createStorage({ fs, path, rootDir });
    assert.throws(() => storage.setCfg("", "staffRole", "role-1"), /guild ID/);
    assert.throws(() => storage.setCfg("guild-1", " ", "role-1"), /config key/);
  });
});
