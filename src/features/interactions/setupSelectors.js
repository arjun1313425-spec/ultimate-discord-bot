"use strict";
function createSetupSelectorHandler(deps){
 const {BOT_OWNER_ID,MessageFlags,getCfg,setCfg,setupPanel,staff,syncNativeAutoMod,replyFlags}=deps;
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===BOT_OWNER_ID));
 return async function handleSetupSelectorInteraction(i){
  if(!i.guild)return false;
  if(i.isStringSelectMenu()&&i.customId==="setup:navigate"){
   if(Number(i.values[0])===9){const p=getCfg(i.guild.id)?.premium;if(!(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now())))return i.reply({content:"💎 AI Assistant setup requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});if(!canConfigure(i))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can configure the AI Assistant.",flags:replyFlags(i.guild.id)});}
   if(!canConfigure(i))return i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can use /quicksetup and change server settings.",flags:replyFlags(i.guild.id)});
   return i.update(setupPanel(i.guild.id,Number(i.values[0]),i.channelId));
  }
  if(i.isStringSelectMenu()&&i.customId.startsWith("setup:setting:")){
   if(!canConfigure(i))return i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can use /quicksetup and change server settings.",flags:replyFlags(i.guild.id)});
   const key=i.customId.slice("setup:setting:".length),value=i.values[0];
   if(key.startsWith("automod.")){
    const field=key.split(".")[1],a={enabled:false,blockInvites:true,blockLinks:false,badWords:[],...(getCfg(i.guild.id).automod||{})};
    a[field]=value==="true";setCfg(i.guild.id,"automod",a);await syncNativeAutoMod(i.guild,a);
   }else if(key==="minAccountAgeDays")setCfg(i.guild.id,key,Number(value));
   else if(key==="replyMode")setCfg(i.guild.id,key,value);
   return i.update(setupPanel(i.guild.id,key.startsWith("automod.")||key==="minAccountAgeDays"?3:6,i.channelId));
  }
  if((i.isChannelSelectMenu()||i.isRoleSelectMenu())&&i.customId.startsWith("setup:")){
   if(!canConfigure(i))return i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can use /quicksetup and change server settings.",flags:replyFlags(i.guild.id)});
   const [,kind,pageText,key]=i.customId.split(":");
   if(key==="aiChannel"){const p=getCfg(i.guild.id)?.premium;if(!(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now())))return i.reply({content:"💎 AI Assistant setup requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});if(!canConfigure(i))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can configure the AI Assistant.",flags:replyFlags(i.guild.id)});}
   if(key==="applicationAcceptedRole"&&i.user.id!==i.guild.ownerId&&i.user.id!==BOT_OWNER_ID)return i.reply({content:"Only the server owner or NOTKING bot owner can choose the role granted after application approval.",flags:MessageFlags.Ephemeral});
   const selectedId=i.values[0]||null;
   setCfg(i.guild.id,key,selectedId);
   await i.update(setupPanel(i.guild.id,Number(pageText)||0,i.channelId));
   if(key==="autoRoleHuman"&&selectedId){
    const role=await i.guild.roles.fetch(selectedId).catch(()=>null);
    const me=i.guild.members.me||await i.guild.members.fetchMe().catch(()=>null);
    if(!role||!me?.permissions.has("ManageRoles")||role.position>=me.roles.highest.position){
     return i.followUp({content:"⚠️ Human auto-role was saved, but NOTKING cannot assign it. Check that the role exists, NOTKING has Manage Roles, and NOTKING's highest role is above the selected role.",flags:MessageFlags.Ephemeral});
    }
    let members;
    try{members=await i.guild.members.fetch();}
    catch(error){console.error("Human auto-role member backfill failed in "+i.guild.id+":",error);return i.followUp({content:"⚠️ Human auto-role was saved for future joins, but I could not fetch the existing member list. Check that NOTKING has the Server Members Intent enabled, then try selecting the role again.",flags:MessageFlags.Ephemeral});}
    const targets=[...members.values()].filter(member=>!member.user.bot&&!member.roles.cache.has(role.id));
    let assigned=0,failed=0;
    for(let start=0;start<targets.length;start+=5){
     const results=await Promise.all(targets.slice(start,start+5).map(member=>member.roles.add(role,"Human auto-role configured; applying to existing members").then(()=>true).catch(error=>{console.error("Human auto-role assignment failed for "+member.id+" in "+i.guild.id+":",error.message);return false;})));
     assigned+=results.filter(Boolean).length;failed+=results.length-results.filter(Boolean).length;
    }
    return i.followUp({content:"✅ Human auto-role saved. Assigned <@&"+role.id+"> to **"+assigned+"** existing human member(s). New human members will receive it automatically too."+(failed?"\n⚠️ "+failed+" member(s) could not be updated; check role hierarchy and permissions.":""),flags:MessageFlags.Ephemeral});
   }
   return true;
  }
  return false;
 };
}
module.exports={createSetupSelectorHandler};
