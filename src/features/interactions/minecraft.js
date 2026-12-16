"use strict";
function createMinecraftInteractionHandler(deps){
 const {MessageFlags,fetchMcStatus,mcPanelPayload,mcStatusText,state}=deps;
 const nameCache=new Map();
 function formatDuration(ms){const total=Math.max(0,Math.floor(ms/1000)),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60);return [days?days+"d":null,hours?hours+"h":null,minutes+"m"].filter(Boolean).join(" ")||"Less than 1m";}
 async function resolvePlayerName(player){
  const cleanName=value=>{
   if(typeof value==="string")return value.replace(/<[^>]*>/g,"").trim();
   if(value&&typeof value==="object")return String(value.clean||value.raw||value.text||"").replace(/<[^>]*>/g,"").trim();
   return "";
  };
  if(typeof player==="string"){
   const value=player.trim();
   if(value&&!/^[a-f0-9-]{32,36}$/i.test(value))return value;
  }
  const direct=cleanName(player?.name_clean)||cleanName(player?.name_raw)||cleanName(player?.name)||cleanName(player?.displayName);
  if(direct)return direct;
  const raw=typeof player==="string"?player:(player?.uuid||player?.id||player?.uniqueId||"");
  const uuid=String(raw).replace(/-/g,"").trim();
  if(!/^[a-f0-9]{32}$/i.test(uuid))return "";
  if(nameCache.has(uuid))return nameCache.get(uuid);
  try{
   const response=await fetch("https://sessionserver.mojang.com/session/minecraft/profile/"+encodeURIComponent(uuid),{signal:AbortSignal.timeout(5000)});
   if(response.ok){const data=await response.json();if(data?.name){nameCache.set(uuid,data.name);return data.name;}}
  }catch(error){}
  return "";
 }
 return async function handleMinecraftInteraction(i){
  if(!i.customId?.startsWith("mc:"))return false;
  if(i.customId.startsWith("mc:")){const entry=state.mcPanels?.[i.message.id];if(!entry)return i.reply({content:"This Minecraft status panel is no longer active. Run /mcstatus again.",flags:MessageFlags.Ephemeral});const address=entry.host+(entry.port===25565?"":":"+entry.port);if(i.customId==="mc:copy")return i.reply({content:"Server IP: `"+address+"`",flags:MessageFlags.Ephemeral});if(i.customId==="mc:players"||i.customId==="mc:stats"){await i.deferReply({flags:MessageFlags.Ephemeral});try{const result=await fetchMcStatus(entry.host,entry.port),s=mcStatusText(result),list=Array.isArray(result.data.players?.list)?result.data.players.list:Array.isArray(result.data.players?.sample)?result.data.players.sample:[];if(i.customId==="mc:players"){const resolved=await Promise.all(list.slice(0,20).map(resolvePlayerName));const players=resolved.filter(Boolean);const shown=players.length?players.map((name,k)=>(k+1)+". "+name).join("\n"):"Player names are not exposed by this server.";return i.editReply({content:"**Players online: "+s.playersOnline+"/"+s.playersMax+"**\n"+shown});}const now=Date.now(),key=entry.host.toLowerCase()+":"+entry.port,history=state.mcServerStats?.[key];if(!history||!Array.isArray(history.samples)||!history.samples.length)return i.editReply({content:"No historical samples yet. Ask a server administrator to run `/mcactivity setup` for this address. Background tracking works even when the status panel is deleted."});const samples=history.samples.filter(sample=>Number.isFinite(sample.at)&&Number.isFinite(sample.players)&&now-sample.at<=30*24*60*60*1000),avg=samples.length?Math.round(samples.reduce((sum,sample)=>sum+sample.players,0)/samples.length):0;const uptime=s.online&&history.onlineSince?formatDuration(now-history.onlineSince):"Offline";return i.editReply({content:"**MINECRAFT SERVER STATISTICS**\nAddress:- `"+address+"`\nStatus:- "+(s.online?"🟢 Online":"🔴 Offline")+"\nAverage players (30d):- `"+avg+"`\nAll-time peak players*:- `"+(Number(history.peakPlayers)||0)+"`\nUptime:- `"+uptime+"`\nSamples:- `"+samples.length+"`\nLast checked:- <t:"+Math.floor(Number(history.lastChecked||now)/1000)+":R>\n\n*Peak is tracked since monitoring first started; average and samples use the rolling 30-day window.*"});;}catch(e){return i.editReply({content:"Could not retrieve server details right now."});}}if(i.customId==="mc:refresh"){await i.deferReply({flags:MessageFlags.Ephemeral});try{const result=await fetchMcStatus(entry.host,entry.port);await i.message.edit(mcPanelPayload(entry.host,entry.port,result,state.globalCustomization?.panels?.minecraft||{}));return i.editReply("🔄 Minecraft status refreshed successfully.");}catch(e){console.error("Minecraft panel refresh failed:",e);return i.editReply("❌ Could not refresh the server status right now. Please try again in a moment.");}}}
  return false;
 };
}
module.exports={createMinecraftInteractionHandler};
