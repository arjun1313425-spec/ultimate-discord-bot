"use strict";
function createSetupSelectorHandler(deps){
 const {BOT_OWNER_ID,MessageFlags,getCfg,setCfg,setupPanel,staff,syncNativeAutoMod,replyFlags}=deps;
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===BOT_OWNER_ID));
 return async function handleSetupSelectorInteraction(i){
  if(!i.guild)return false;
  if(i.isStringSelectMenu()&&i.customId==="setup:navigate"){
   if(Number(i.values[0])===9){const p=getCfg(i.guild.id)?.premium;if(!(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now())))return i.reply({content:"💎 AI Assistant setup requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});if(!canConfigure(i))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can configure the AI Assistant.",flags:replyFlags(i.guild.id)});}
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change settings.",flags:replyFlags(i.guild.id)});
   return i.update(setupPanel(i.guild.id,Number(i.values[0]),i.channelId));
  }
  if(i.isStringSelectMenu()&&i.customId.startsWith("setup:setting:")){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change settings.",flags:replyFlags(i.guild.id)});
   const key=i.customId.slice("setup:setting:".length),value=i.values[0];
   if(key.startsWith("automod.")){
    const field=key.split(".")[1],a={enabled:false,blockInvites:true,blockLinks:false,badWords:[],...(getCfg(i.guild.id).automod||{})};
    a[field]=value==="true";setCfg(i.guild.id,"automod",a);await syncNativeAutoMod(i.guild,a);
   }else if(key==="minAccountAgeDays")setCfg(i.guild.id,key,Number(value));
   else if(key==="replyMode")setCfg(i.guild.id,key,value);
   return i.update(setupPanel(i.guild.id,key.startsWith("automod.")||key==="minAccountAgeDays"?3:6,i.channelId));
  }
  if((i.isChannelSelectMenu()||i.isRoleSelectMenu())&&i.customId.startsWith("setup:")){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change settings.",flags:replyFlags(i.guild.id)});
   const [,kind,pageText,key]=i.customId.split(":");
   if(key==="aiChannel"){const p=getCfg(i.guild.id)?.premium;if(!(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now())))return i.reply({content:"💎 AI Assistant setup requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});if(!canConfigure(i))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can configure the AI Assistant.",flags:replyFlags(i.guild.id)});}
   if(key==="applicationAcceptedRole"&&i.user.id!==i.guild.ownerId&&i.user.id!==BOT_OWNER_ID)return i.reply({content:"Only the server owner or NOTKING bot owner can choose the role granted after application approval.",flags:MessageFlags.Ephemeral});
   setCfg(i.guild.id,key,i.values[0]||null);
   return i.update(setupPanel(i.guild.id,Number(pageText)||0,i.channelId));
  }
  return false;
 };
}
module.exports={createSetupSelectorHandler};
