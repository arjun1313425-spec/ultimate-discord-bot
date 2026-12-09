"use strict";
function createMinecraftInteractionHandler(deps){
 const {MessageFlags,fetchMcStatus,mcPanelPayload,mcStatusText,state}=deps;
 const nameCache=new Map();
 async function resolvePlayerName(player){
  const direct=typeof player==="string"?null:player?.name;
  if(direct&&String(direct).trim())return String(direct).trim();
  const raw=typeof player==="string"?player:(player?.uuid||player?.id||"");
  const uuid=String(raw).replace(/-/g,"").trim();
  if(!/^[a-f0-9]{32}$/i.test(uuid))return "Unknown player";
  if(nameCache.has(uuid))return nameCache.get(uuid);
  try{
   const response=await fetch("https://sessionserver.mojang.com/session/minecraft/profile/"+encodeURIComponent(uuid),{signal:AbortSignal.timeout(5000)});
   if(response.ok){const data=await response.json();if(data?.name){nameCache.set(uuid,data.name);return data.name;}}
  }catch(error){}
  return "Unknown player";
 }
 return async function handleMinecraftInteraction(i){
  if(!i.customId?.startsWith("mc:"))return false;
  if(i.customId.startsWith("mc:")){const entry=state.mcPanels?.[i.message.id];if(!entry)return i.reply({content:"This Minecraft status panel is no longer active. Run /mcstatus again.",flags:MessageFlags.Ephemeral});const address=entry.host+(entry.port===25565?"":":"+entry.port);if(i.customId==="mc:copy")return i.reply({content:"Server IP: `"+address+"`",flags:MessageFlags.Ephemeral});if(i.customId==="mc:players"||i.customId==="mc:stats"){await i.deferReply({flags:MessageFlags.Ephemeral});try{const result=await fetchMcStatus(entry.host,entry.port),s=mcStatusText(result),list=result.data.players?.list||[];if(i.customId==="mc:players"){const players=await Promise.all(list.slice(0,20).map(resolvePlayerName));return i.editReply({content:"**Players online: "+s.playersOnline+"/"+s.playersMax+"**\n"+(players.length?players.map((name,k)=>(k+1)+". "+name).join("\n"):"Player names are not exposed by this server.")});}return i.editReply({content:"**Minecraft Server Statistics**\n**Address:** `"+address+"`\n**Status:** "+(s.online?"Online":"Offline")+"\n**Ping:** "+(s.online?s.ping+" ms":"—")+"\n**Players:** "+s.playersOnline+"/"+s.playersMax+"\n**Version:** "+s.version+"\n**Software:** "+s.software+"\n**MOTD:** "+(s.motd||"Not provided")});}catch(e){return i.editReply({content:"Could not retrieve server details right now."});}}if(i.customId==="mc:refresh"){await i.deferReply({flags:MessageFlags.Ephemeral});try{const result=await fetchMcStatus(entry.host,entry.port);await i.message.edit(mcPanelPayload(entry.host,entry.port,result));return i.editReply("🔄 Minecraft status refreshed successfully.");}catch(e){console.error("Minecraft panel refresh failed:",e);return i.editReply("❌ Could not refresh the server status right now. Please try again in a moment.");}}}
  return false;
 };
}
module.exports={createMinecraftInteractionHandler};
