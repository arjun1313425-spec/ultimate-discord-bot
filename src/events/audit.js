"use strict";

function registerAuditEvents({client,getCfg,AuditLogEvent,sendLog,EmbedBuilder,recordMod,premiumEmbed}) {
 if(!client||typeof getCfg!=="function"||!AuditLogEvent||typeof sendLog!=="function"||!EmbedBuilder||typeof recordMod!=="function"||typeof premiumEmbed!=="function") throw new TypeError("Audit event dependencies are required");
 const titleOverrides={
  ChannelCreate:"Channel Created",ChannelDelete:"Channel Deleted",ChannelUpdate:"Channel Updated",
  RoleCreate:"Role Created",RoleDelete:"Role Deleted",RoleUpdate:"Role Updated",
  MemberKick:"Member Kicked",MemberBanAdd:"Member Banned",MemberBanRemove:"Member Unbanned",
  MemberUpdate:"Member Updated",MemberRoleUpdate:"Member Roles Updated",MemberMove:"Member Moved Voice Channel",
  MemberDisconnect:"Member Disconnected",MessageDelete:"Message Deleted",MessageBulkDelete:"Messages Bulk Deleted",
  WebhookCreate:"Webhook Created",WebhookDelete:"Webhook Deleted",WebhookUpdate:"Webhook Updated",
  BotAdd:"Bot Added",GuildUpdate:"Server Settings Updated",InviteCreate:"Invite Created",InviteDelete:"Invite Deleted",
  EmojiCreate:"Emoji Created",EmojiDelete:"Emoji Deleted",EmojiUpdate:"Emoji Updated",
  StickerCreate:"Sticker Created",StickerDelete:"Sticker Deleted",StickerUpdate:"Sticker Updated",
  ThreadCreate:"Thread Created",ThreadDelete:"Thread Deleted",ThreadUpdate:"Thread Updated",
  AutoModerationRuleCreate:"AutoMod Rule Created",AutoModerationRuleDelete:"AutoMod Rule Deleted",AutoModerationRuleUpdate:"AutoMod Rule Updated"
 };
 const keyLabels={
  name:"Name",type:"Channel type",topic:"Channel topic",nsfw:"NSFW channel",rate_limit_per_user:"Slowmode",
  parent_id:"Category",permission_overwrites:"Channel permissions",bitrate:"Voice bitrate",user_limit:"User limit",
  color:"Role color",hoist:"Show role separately",mentionable:"Role mentionable",permissions:"Role permissions",
  icon:"Server icon",banner:"Server banner",description:"Server description",verification_level:"Verification level",
  explicit_content_filter:"Explicit content filter",default_message_notifications:"Default notifications",
  system_channel_id:"System channel",rules_channel_id:"Rules channel",afk_channel_id:"AFK channel",afk_timeout:"AFK timeout",
  communication_disabled_until:"Timeout",mute:"Server mute",deaf:"Server deaf",nick:"Nickname",avatar:"Avatar"
 };
 const channelTypes={0:"Text channel",1:"Direct message",2:"Voice channel",3:"Group direct message",4:"Category",5:"Announcement channel",10:"Announcement thread",11:"Public thread",12:"Private thread",13:"Stage channel",14:"Directory",15:"Forum channel",16:"Media channel"};
 const fmt=(key,value)=>{
  if(value===undefined)return "Not set";
  if(value===null||value==="")return "None";
  if(key==="type")return channelTypes[value]||"Channel type updated";
  if(key==="nsfw"||key==="hoist"||key==="mentionable"||key==="mute"||key==="deaf")return value?"Yes":"No";
  if(key==="rate_limit_per_user")return Number(value)===0?"Off":Number(value)+" seconds";
  if(key==="afk_timeout")return Number(value)===0?"Off":Math.round(Number(value)/60)+" minutes";
  if(key==="parent_id")return "Category changed";
  if(key==="permission_overwrites")return Array.isArray(value)?(value.length?"Custom permissions configured":"No custom permission overrides"):"Channel permissions updated";
  if(key==="permissions")return "Role permissions updated";
  if(key==="bitrate")return Math.round(Number(value)/1000)+" kbps";
  if(key==="user_limit")return Number(value)===0?"Unlimited":String(value)+" users";
  if(typeof value==="boolean")return value?"Enabled":"Disabled";
  if(Array.isArray(value))return value.length?value.length+" item(s)":"None";
  if(typeof value==="object")return "Updated";
  const str=String(value);
  return str.length>180?str.slice(0,177)+"...":str;
 };
 const humanKey=keyLabels;
 client.on("guildAuditLogEntryCreate",async(entry,guild)=>{
  try {
   const cfg=getCfg(guild.id);
   const actionName=Object.entries(AuditLogEvent).find(([key,value])=>value===entry.action)?.[0]||"Server action";
   const pretty=titleOverrides[actionName]||actionName.replace(/([a-z])([A-Z])/g,"$1 $2");
   const actor=entry.executor||(entry.executorId?await client.users.fetch(entry.executorId).catch(()=>null):null);
   const actorText=actor?"<@"+actor.id+">":"Unknown moderator";
   const targetId=entry.targetId||entry.target?.id;
   let target=entry.target||null,targetText="Target unavailable";
   if(targetId){
    const member=await guild.members.fetch(targetId).catch(()=>null);
    const channel=member?null:await guild.channels.fetch(targetId).catch(()=>null);
    const role=member||channel?null:await guild.roles.fetch(targetId).catch(()=>null);
    const user=member||channel||role?null:await client.users.fetch(targetId).catch(()=>null);
    if(member)targetText="<@"+member.id+">";
    else if(channel)targetText="<#"+channel.id+">";
    else if(role)targetText="<@&"+role.id+">";
    else if(user)targetText="<@"+user.id+">";
    else if(target?.name)targetText=String(target.name);
   } else if(target?.name)targetText=String(target.name);
   const changes=(entry.changes||[]).slice(0,8).map(change=>{
    const key=String(change.key||"");
    const label=humanKey[key]||key.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase())||"Setting";
    return "**"+label+"**: "+fmt(key,change.old)+" → "+fmt(key,change.new);
   }).join("\n");
   const fields=[{name:"Performed by",value:actorText},{name:"Target",value:targetText}];
   if(entry.reason)fields.push({name:"Reason",value:String(entry.reason).slice(0,1024)});
   if(entry.extra?.channel)fields.push({name:"Related channel",value:"<#"+entry.extra.channel.id+">"});
   else if(entry.extra?.count!==undefined)fields.push({name:"Count",value:String(entry.extra.count)+" item(s)"});
   if(changes)fields.push({name:"What changed",value:changes.slice(0,1024)});
   let description="A server change was made.";
   if(actionName==="ChannelCreate")description=(actor?.username||"A moderator")+" created a new "+(target?.type!==undefined?(channelTypes[target.type]||"channel"):"channel")+".";
   else if(actionName==="ChannelDelete")description="A channel was deleted.";
   else if(actionName==="ChannelUpdate")description="A channel's settings were updated.";
   else if(actionName==="RoleCreate")description="A new server role was created.";
   else if(actionName==="RoleDelete")description="A server role was deleted.";
   else if(actionName==="MemberBanAdd")description="A member was banned from the server.";
   else if(actionName==="MemberBanRemove")description="A member's ban was removed.";
   else if(actionName==="MemberKick")description="A member was removed from the server.";
   else if(actionName==="MessageDelete")description="A message was deleted.";
   else if(actionName==="MessageBulkDelete")description="Multiple messages were deleted.";
   const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("📋 "+pretty.slice(0,240)).setDescription(description).addFields(fields.slice(0,25)).setTimestamp(entry.createdAt||new Date());
   if(actor?.displayAvatarURL)embed.setThumbnail(actor.displayAvatarURL({size:256}));
   if(cfg.auditLogChannel)await sendLog(guild,"discord-audit",embed);
   if(cfg.guard?.nuke&&[AuditLogEvent.ChannelDelete,AuditLogEvent.RoleDelete,AuditLogEvent.MemberBanAdd,AuditLogEvent.WebhookCreate,AuditLogEvent.WebhookDelete,AuditLogEvent.BotAdd].includes(entry.action)){
    recordMod(guild.id,"Anti-nuke alert",actionName+" by "+actorText);
    await sendLog(guild,"all",premiumEmbed(guild.id,"🚨 ANTI-NUKE ALERT","Detected destructive action **"+pretty+"** by "+actorText+". Review the server audit log immediately."));
   }
  } catch(error) { console.error("Audit log mirror error:",error); }
 });
 return true;
}
module.exports={registerAuditEvents};
