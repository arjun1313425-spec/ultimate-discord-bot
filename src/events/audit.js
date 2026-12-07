"use strict";

function registerAuditEvents({client,getCfg,AuditLogEvent,sendLog,EmbedBuilder,recordMod,premiumEmbed}) {
 if(!client||typeof getCfg!=="function"||!AuditLogEvent||typeof sendLog!=="function"||!EmbedBuilder||typeof recordMod!=="function"||typeof premiumEmbed!=="function") throw new TypeError("Audit event dependencies are required");
 client.on("guildAuditLogEntryCreate",async(entry,guild)=>{
  try {
   const cfg=getCfg(guild.id);
   const actionName=Object.entries(AuditLogEvent).find(([key,value])=>value===entry.action)?.[0]||"Server action";
   const pretty=actionName.replace(/([a-z])([A-Z])/g,"$1 $2");
   const actor=entry.executor||(entry.executorId?await client.users.fetch(entry.executorId).catch(()=>null):null);
   const actorText=actor?"<@"+actor.id+"> ("+(actor.tag||actor.username)+")":"Unknown moderator";
   const targetId=entry.targetId||entry.target?.id;
   let target=entry.target||null,targetText="Target unavailable";
   if(targetId){
    const member=await guild.members.fetch(targetId).catch(()=>null);
    const channel=member?null:await guild.channels.fetch(targetId).catch(()=>null);
    const role=member||channel?null:await guild.roles.fetch(targetId).catch(()=>null);
    const user=member||channel||role?null:await client.users.fetch(targetId).catch(()=>null);
    if(member)targetText="<@"+member.id+"> ("+member.user.tag+")";
    else if(channel)targetText="<#"+channel.id+"> ("+channel.name+")";
    else if(role)targetText="<@&"+role.id+"> ("+role.name+")";
    else if(user)targetText="<@"+user.id+"> ("+(user.tag||user.username)+")";
    else if(target?.name)targetText=String(target.name);
   } else if(target?.name)targetText=String(target.name);
   const changes=(entry.changes||[]).slice(0,10).map(change=>{
    const fmt=value=>{if(value===undefined)return "—";if(value===null)return "None";if(typeof value==="object"){try{return JSON.stringify(value).slice(0,250);}catch{return "Updated";}}return String(value).slice(0,250);};
    return "**"+String(change.key||"Change")+"**: "+fmt(change.old)+" → "+fmt(change.new);
   }).join("\n");
   const fields=[{name:"Performed by",value:actorText.slice(0,1024)},{name:"Target",value:targetText.slice(0,1024)}];
   if(entry.reason)fields.push({name:"Reason",value:String(entry.reason).slice(0,1024)});
   if(entry.extra?.channel)fields.push({name:"Channel",value:"<#"+entry.extra.channel.id+"> ("+entry.extra.channel.name+")"});
   else if(entry.extra?.count!==undefined)fields.push({name:"Count",value:String(entry.extra.count)});
   if(changes)fields.push({name:"Changes",value:changes.slice(0,1024)});
   const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("📋 "+pretty.slice(0,240)).setDescription("A server audit-log action was recorded.").addFields(fields.slice(0,25)).setFooter({text:"Discord Server Audit Log"}).setTimestamp(entry.createdAt||new Date());
   if(actor?.displayAvatarURL)embed.setThumbnail(actor.displayAvatarURL({size:256}));
   if(cfg.auditLogChannel)await sendLog(guild,"discord-audit",embed);
   if(cfg.guard?.nuke&&[AuditLogEvent.ChannelDelete,AuditLogEvent.RoleDelete,AuditLogEvent.MemberBanAdd,AuditLogEvent.WebhookCreate,AuditLogEvent.WebhookDelete,AuditLogEvent.BotAdd].includes(entry.action)){
    recordMod(guild.id,"Anti-nuke alert",actionName+" by "+actorText);
    await sendLog(guild,"all",premiumEmbed(guild.id,"🚨 ANTI-NUKE ALERT","Detected destructive action **"+actionName+"** by "+actorText+". Review the server audit log immediately."));
   }
  } catch(error) { console.error("Audit log mirror error:",error); }
 });
 return true;
}
module.exports={registerAuditEvents};
