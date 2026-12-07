"use strict";
function createAssetCopyInteractionHandler(deps){
 const {client,EmbedBuilder,isBotOwner,MessageFlags,PermissionFlagsBits,stealPanelPayload,stealPanels}=deps;
 return async function handleAssetCopyInteraction(i){
  if(i.isStringSelectMenu()&&i.customId.startsWith("steal:")){
   const entry=stealPanels.get(i.message.id);
   if(!entry)return i.reply({content:"This asset-copy panel expired. Run /steal again.",flags:MessageFlags.Ephemeral});
   if(i.customId==="steal:dest")entry.destinationId=i.values[0];
   else if(i.customId==="steal:emoji"){const pageIds=entry.emojis.slice((entry.emojiPage||0)*25,(entry.emojiPage||0)*25+25).map(x=>x.id);entry.selectedEmojis=[...entry.selectedEmojis.filter(id=>!pageIds.includes(id)),...i.values];}
   else if(i.customId==="steal:sticker"){const pageIds=entry.stickers.slice((entry.stickerPage||0)*25,(entry.stickerPage||0)*25+25).map(x=>x.id);entry.selectedStickers=[...entry.selectedStickers.filter(id=>!pageIds.includes(id)),...i.values];}
   return i.update(stealPanelPayload(entry));
  }
  if(!i.isButton()||!i.customId.startsWith("steal:"))return false;
  const entry=stealPanels.get(i.message.id);
  if(["steal:eprev","steal:enext","steal:sprev","steal:snext"].includes(i.customId)){
   if(!entry)return i.reply({content:"This asset-copy panel expired. Run /steal again.",flags:MessageFlags.Ephemeral});
   if(i.customId==="steal:eprev")entry.emojiPage=Math.max(0,(entry.emojiPage||0)-1);
   if(i.customId==="steal:enext")entry.emojiPage=Math.min(Math.ceil(entry.emojis.length/25)-1,(entry.emojiPage||0)+1);
   if(i.customId==="steal:sprev")entry.stickerPage=Math.max(0,(entry.stickerPage||0)-1);
   if(i.customId==="steal:snext")entry.stickerPage=Math.min(Math.ceil(entry.stickers.length/25)-1,(entry.stickerPage||0)+1);
   return i.update(stealPanelPayload(entry));
  }
  if(i.customId==="steal:cancel"){stealPanels.delete(i.message.id);return i.update({content:"Asset-copy session cancelled.",embeds:[],components:[]});}
  if(i.customId!=="steal:copy")return false;
  if(!entry)return i.reply({content:"This panel expired. Run /steal again.",flags:MessageFlags.Ephemeral});
  if(!entry.destinationId)return i.reply({content:"Choose a destination server first.",flags:MessageFlags.Ephemeral});
  if(!entry.selectedEmojis.length&&!entry.selectedStickers.length)return i.reply({content:"Select at least one emoji or sticker to copy.",flags:MessageFlags.Ephemeral});
  await i.deferReply({flags:MessageFlags.Ephemeral});
  const dest=await client.guilds.fetch(entry.destinationId).catch(()=>null);
  if(!dest)return i.editReply("I am no longer in that destination server.");
  const member=await dest.members.fetch(i.user.id).catch(()=>null);
  if(!isBotOwner(i.user)&&(!member||!member.permissions.has(PermissionFlagsBits.ManageGuild)))return i.editReply("You must be a member with **Manage Server** permission in the destination server.");
  const me=await dest.members.fetchMe().catch(()=>null);
  if(!me?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))return i.editReply("NOTKING needs **Manage Expressions** permission in the destination server.");
  const copied=[],failed=[];
  for(const id of entry.selectedEmojis){
   const asset=entry.emojis.find(x=>x.id===id);if(!asset)continue;
   if(dest.emojis.cache.some(e=>e.name===asset.name)){failed.push(":"+asset.name+": (name already exists)");continue;}
   try{await dest.emojis.create({attachment:asset.url,name:asset.name,reason:"Copied with NOTKING asset copier by "+i.user.tag});copied.push(":"+asset.name+":");}catch(e){console.error("Steal emoji copy failed:",e);failed.push(":"+asset.name+": (Discord rejected it)");}
  }
  for(const id of entry.selectedStickers){
   const asset=entry.stickers.find(x=>x.id===id);if(!asset)continue;
   if(dest.stickers.cache.some(st=>st.name.toLowerCase()===asset.name.toLowerCase())){failed.push(asset.name+" (name already exists)");continue;}
   try{await dest.stickers.create({file:asset.url,name:asset.name,tags:(asset.tags||"notking").slice(0,30),reason:"Copied with NOTKING asset copier by "+i.user.tag});copied.push(asset.name+" (sticker)");}catch(e){console.error("Steal sticker copy failed:",e);failed.push(asset.name+" (unsupported format, limit, or Discord rejection)");}
  }
  stealPanels.delete(i.message.id);
  await i.message.edit({content:"",embeds:[new EmbedBuilder().setColor(copied.length?0x2ECC71:0xE74C3C).setTitle("📦 Asset Copy Complete").setDescription("**Destination:** "+dest.name+"\n**Copied:** "+copied.length+"\n**Skipped/failed:** "+failed.length).addFields({name:"Copied assets",value:copied.length?copied.join(", ").slice(0,1024):"None"},{name:"Skipped / failed",value:failed.length?failed.join(", ").slice(0,1024):"None"}).setTimestamp()],components:[]}).catch(()=>{});
  return i.editReply("Finished copying to **"+dest.name+"**. Copied: **"+copied.length+"** • Skipped/failed: **"+failed.length+"**.");
 };
}
module.exports={createAssetCopyInteractionHandler};
