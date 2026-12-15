"use strict";

function createNativeAutoMod({PermissionFlagsBits,AutoModerationActionType,AutoModerationRuleEventType,AutoModerationRuleTriggerType,AutoModerationRuleKeywordPresetType,getCfg,client}) {
 if(!PermissionFlagsBits||!AutoModerationActionType||!AutoModerationRuleEventType||!AutoModerationRuleTriggerType||!AutoModerationRuleKeywordPresetType||typeof getCfg!=="function"||!client) throw new TypeError("AutoMod dependencies are required");
 async function syncNativeAutoMod(guild,automod){
 const me=guild.members.me||await guild.members.fetchMe().catch(()=>null);
 if(!me?.permissions.has(PermissionFlagsBits.ManageGuild))throw new Error("I need Manage Server (ManageGuild) to create Discord AutoMod rules.");
 const rules=await guild.autoModerationRules.fetch(),cfg=getCfg(guild.id),enabled=Boolean(automod.enabled);
 const actions=[{type:AutoModerationActionType.BlockMessage,metadata:{customMessage:"This message was blocked by the server's NOTKING AutoMod rules."}}];
 const logChannel=cfg.auditLogChannel?await guild.channels.fetch(cfg.auditLogChannel).catch(()=>null):null;
 if(logChannel?.isTextBased?.()&&logChannel.permissionsFor(me)?.has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages]))actions.push({type:AutoModerationActionType.SendAlertMessage,metadata:{channel:logChannel.id}});
 const exemptRoles=cfg.staffRole&&guild.roles.cache.has(cfg.staffRole)?[cfg.staffRole]:[];
 const specs=[
  {name:"NOTKING • Keyword Filter",triggerType:AutoModerationRuleTriggerType.Keyword,triggerMetadata:{keywordFilter:(automod.badWords||[]).filter(Boolean).slice(0,1000),regexPatterns:[...(automod.blockInvites?["(?i)(discord\\.gg/|discord(app)?\\.com/invite/)"]:[]),...(automod.blockLinks&&!automod.allowedDomains?.length?["(?i)(https?://|www\\.)\\S+","(?i)https?://[^\\s/@]+@","(?i)https?://(?:[0-9]{1,3}\\.){3}[0-9]{1,3}(?:[:/]|\\b)","(?i)(https?://)?xn--[a-z0-9-]+\\."]:[])]},active:enabled&&((automod.badWords||[]).length>0||automod.blockInvites||(automod.blockLinks&&!automod.allowedDomains?.length))},
  {name:"NOTKING • Spam Protection",triggerType:AutoModerationRuleTriggerType.Spam,active:enabled&&automod.nativeSpam!==false},
  {name:"NOTKING • Mention Spam",triggerType:AutoModerationRuleTriggerType.MentionSpam,triggerMetadata:{mentionTotalLimit:5,mentionRaidProtectionEnabled:true},active:enabled&&automod.nativeMentionSpam!==false},
  {name:"NOTKING • Keyword Presets",triggerType:AutoModerationRuleTriggerType.KeywordPreset,triggerMetadata:{presets:[AutoModerationRuleKeywordPresetType.Profanity,AutoModerationRuleKeywordPresetType.SexualContent,AutoModerationRuleKeywordPresetType.Slurs]},active:enabled&&automod.keywordPresets===true}
 ];
 const updated=[];
 for(const spec of specs){
  const existing=rules.find(rule=>rule.name===spec.name&&rule.creatorId===client.user.id);
  if(!spec.active){if(existing?.enabled)await existing.setEnabled(false,"NOTKING AutoMod disabled or no longer configured");updated.push(spec.name+": off");continue;}
  const payload={name:spec.name,eventType:AutoModerationRuleEventType.MessageSend,triggerType:spec.triggerType,...(spec.triggerMetadata?{triggerMetadata:spec.triggerMetadata}:{}),actions,enabled:true,exemptRoles,reason:"Managed by NOTKING /automod"};
  if(existing)await existing.edit(payload);else await guild.autoModerationRules.create(payload);
  updated.push(spec.name+": on");
 }
 return updated;
}
 return {syncNativeAutoMod};
}

module.exports={createNativeAutoMod};
