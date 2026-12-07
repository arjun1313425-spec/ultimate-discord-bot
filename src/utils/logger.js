"use strict";

function createAuditLogger({getCfg}) {
 if(typeof getCfg!=="function") throw new TypeError("getCfg is required");
 async function sendLog(guild,type,embed) {
  if(!guild?.id||!embed) return false;
  const cfg=getCfg(guild.id),id=cfg.auditLogChannel;
  if(!id) return false;
  const channel=await guild.channels.fetch(id).catch(()=>null);
  if(!channel?.isTextBased?.()) return false;
  try { await channel.send({embeds:[embed]}); return true; }
  catch(error) { console.error("Could not send audit log in "+(guild.name||guild.id)+":",error); return false; }
 }
 return {sendLog};
}

module.exports={createAuditLogger};
