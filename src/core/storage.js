"use strict";

function createStorage({fs, path, rootDir = process.cwd(), logger = console}) {
  if (!fs || !path) throw new TypeError("Storage requires fs and path modules.");

  const dataDir = path.join(rootDir, "data");
  const configPath = path.join(dataDir, "config.json");
  const statePath = path.join(dataDir, "state.json");
  let temporaryFileSequence = 0;

  function readObject(file, fallback) {
    try {
      const raw = fs.readFileSync(file, "utf8");
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new TypeError("Expected a JSON object at the file root.");
      }
      return parsed;
    } catch (error) {
      if (error.code === "ENOENT") return fallback;
      logger.warn("[storage] Could not load " + file + "; keeping the file untouched and using defaults:", error.message);
      return fallback;
    }
  }

  const state = readObject(statePath, {
    xp: {},
    invites: {},
    tickets: {},
    warnings: {},
    giveaways: {},
    afk: {}
  });
  const configs = readObject(configPath, {});

  const stateDefaults = {
    tickets: {},
    warnings: {},
    mcPanels: {},
    mcServerMonitors: {},
    mcServerStats: {},
    giveaways: {},
    afk: {},
    noPrefix: {},
    games: {},
    tempRoles: {},
    playlists: {},
    favorites: {},
    raidLocks: {},
    afkNotices: {}
  };

  for (const [key, fallback] of Object.entries(stateDefaults)) {
    if (!state[key] || typeof state[key] !== "object" || Array.isArray(state[key])) {
      state[key] = fallback;
    }
  }

  function writeJsonAtomically(file, value) {
    const serialized = JSON.stringify(value, null, 2);
    if (serialized === undefined) throw new TypeError("Cannot save a value that JSON cannot represent.");

    fs.mkdirSync(path.dirname(file), { recursive: true });
    const temporaryPath = file + "." + process.pid + "." + (++temporaryFileSequence) + ".tmp";

    try {
      fs.writeFileSync(temporaryPath, serialized, { encoding: "utf8", flag: "wx" });
      fs.renameSync(temporaryPath, file);
    } catch (error) {
      try { fs.unlinkSync(temporaryPath); } catch {}
      throw error;
    }
  }

  function saveState() {
    writeJsonAtomically(statePath, state);
  }

  function getCfg(guildId) {
    if (typeof guildId !== "string" || !guildId) return {};
    const config = configs[guildId];
    return config && typeof config === "object" && !Array.isArray(config) ? config : {};
  }

  function setCfg(guildId, key, value) {
    if (typeof guildId !== "string" || !guildId.trim()) throw new TypeError("A valid guild ID is required.");
    if (typeof key !== "string" || !key.trim()) throw new TypeError("A non-empty config key is required.");

    configs[guildId] = { ...getCfg(guildId), [key]: value };
    writeJsonAtomically(configPath, configs);
    return configs[guildId];
  }

  return { state, configs, saveState, getCfg, setCfg };
}

module.exports = { createStorage };
