function createStorage({fs,path,rootDir=process.cwd()}) {
  const configPath=path.join(rootDir,"data","config.json");
  const statePath=path.join(rootDir,"data","state.json");
  let state={xp:{},invites:{},tickets:{},warnings:{},giveaways:{},afk:{}};
  try { const loaded=JSON.parse(fs.readFileSync(statePath,"utf8")); if(loaded&&typeof loaded==="object"&&!Array.isArray(loaded))state=loaded; } catch {}
  state.tickets ||= {};
  state.warnings ||= {};
  state.mcPanels ||= {};
  state.mcServerMonitors ||= {};
  state.mcServerStats ||= {};
  state.giveaways ||= {};
  state.afk ||= {};
  state.noPrefix ||= {};
  state.games ||= {};
  state.tempRoles ||= {};
  state.playlists ||= {};
  state.favorites ||= {};
  state.raidLocks ||= {};
  state.afkNotices ||= {};
  let configs={};
  try { const loaded=JSON.parse(fs.readFileSync(configPath,"utf8")); if(loaded&&typeof loaded==="object"&&!Array.isArray(loaded))configs=loaded; } catch {}
  function writeJsonAtomically(file,value) {
    fs.mkdirSync(path.dirname(file),{recursive:true});
    const temporaryPath=file+".tmp";
    fs.writeFileSync(temporaryPath,JSON.stringify(value,null,2));
    fs.renameSync(temporaryPath,file);
  }
  function saveState() { writeJsonAtomically(statePath,state); }
  function getCfg(guildId) { return configs[guildId]||{}; }
  function setCfg(guildId,key,value) {
    configs[guildId]={...getCfg(guildId),[key]:value};
    writeJsonAtomically(configPath,configs);
  }
  return {state,configs,saveState,getCfg,setCfg};
}

module.exports = { createStorage };
