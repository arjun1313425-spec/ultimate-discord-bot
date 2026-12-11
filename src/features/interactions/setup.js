"use strict";
function createSetupInteractionHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,getCfg,setCfg,setupPanel,staff,welcomeEmbed,replyFlags}=deps;
 const hasPremium=guildId=>{const p=getCfg(guildId)?.premium;return Boolean(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now()));};
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===BOT_OWNER_ID));
 const ownerOnly=i=>i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can configure the AI Assistant.",flags:replyFlags(i.guild?.id)});
 const premiumRequired=i=>i.reply({content:"💎 AI Assistant requires active NOTKING Premium for this server. Ask the NOTKING bot owner to activate it.",flags:replyFlags(i.guild?.id)});
 const aiSetupPanel=guildId=>{
  const cfg=getCfg(guildId);
  const entries=Array.isArray(cfg.aiFaqEntries)?cfg.aiFaqEntries:[];
  const embed=new EmbedBuilder().setColor(0x7B2CFF).setTitle("🤖 AI Assistant Setup").setDescription("Select the reply channel and build a server FAQ. Each saved question is matched against member messages and its answer is supplied to the AI.\n\n**AI channel:** "+(cfg.aiChannel?"<#"+cfg.aiChannel+">":"Not set")+"\n**FAQ entries:** "+entries.length+"\n**Personality:** "+(cfg.aiPersonality||"Friendly, welcoming, and helpful.")+"\n\nOnly the server owner or NOTKING bot owner can edit these settings.");
  for(const [index,entry] of entries.entries())embed.addFields({name:(index+1)+". Q: "+entry.question.slice(0,180),value:"A: "+entry.answer.slice(0,500)});
  const channelMenu=new ChannelSelectMenuBuilder().setCustomId("ai-setup:channel").setPlaceholder("Select the AI assistant channel").setChannelTypes(ChannelType.GuildText).setMinValues(0).setMaxValues(1);
  const components=[new ActionRowBuilder().addComponents(channelMenu),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ai-setup:faq:add").setLabel("Add Question & Answer").setEmoji("➕").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("ai-setup:edit:personality").setLabel("Edit Personality").setStyle(ButtonStyle.Secondary))];
  if(entries.length){
   const choices=entries.map((entry,index)=>({label:(index+1)+". "+entry.question.slice(0,85),value:String(index),description:entry.answer.slice(0,90)}));
   components.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ai-setup:faq:edit").setPlaceholder("Choose a question to edit").addOptions(choices)));
   components.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ai-setup:faq:delete").setPlaceholder("Choose a question to delete").addOptions(choices)));
  }
  return {embeds:[embed],components};
 };
 return async function handleSetupInteraction(i){
  if(!i.guild)return false;
  const customId=String(i.customId||"");
  const isAiSetup=(i.isChatInputCommand?.()&&i.commandName==="ai-setup")||customId.startsWith("ai-setup:")||(customId.startsWith("setup:edit:")&&["aiFaq","aiPersonality"].includes(customId.slice("setup:edit:".length)))||(customId.startsWith("setup:modal:")&&["aiFaq","aiPersonality"].includes(customId.slice("setup:modal:".length)));
  const isBrandEmojiSetup=(customId==="setup:edit:brandEmoji"||customId==="setup:modal:brandEmoji");
  if(isBrandEmojiSetup&&!hasPremium(i.guild.id))return i.reply({content:"💎 Brand Emoji requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});
  if(isBrandEmojiSetup&&!(i.user.id===i.guild.ownerId||i.user.id===BOT_OWNER_ID))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can change the Brand Emoji.",flags:replyFlags(i.guild.id)});
  if(isAiSetup&&!hasPremium(i.guild.id))return premiumRequired(i);
  if(isAiSetup&&!canConfigure(i))return ownerOnly(i);
  if(i.isChatInputCommand()&&i.commandName==="ai-setup"){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can configure AI-Assistance.",flags:replyFlags(i.guild.id)});
   return i.reply({...aiSetupPanel(i.guild.id),flags:MessageFlags.Ephemeral});
  }
  if(i.isChannelSelectMenu()&&i.customId==="ai-setup:channel"){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change AI settings.",flags:replyFlags(i.guild.id)});
   setCfg(i.guild.id,"aiChannel",i.values[0]||null);
   return i.update(aiSetupPanel(i.guild.id));
  }
  if(i.isButton()&&i.customId==="ai-setup:faq:add"){
   if(!canConfigure(i))return ownerOnly(i);
   const modal=new ModalBuilder().setCustomId("ai-setup:faq:save").setTitle("Add FAQ Question & Answer");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("question").setLabel("Question").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(180)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("answer").setLabel("Answer").setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(900)));
   return i.showModal(modal);
  }
  if(i.isStringSelectMenu()&&i.customId==="ai-setup:faq:edit"){
   if(!canConfigure(i))return ownerOnly(i);
   const index=Number(i.values[0]),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?getCfg(i.guild.id).aiFaqEntries:[];
   if(!Number.isInteger(index)||!entries[index])return i.reply({content:"That FAQ entry no longer exists. Reopen /ai-setup and try again.",flags:MessageFlags.Ephemeral});
   const entry=entries[index],modal=new ModalBuilder().setCustomId("ai-setup:faq:edit:save:"+index).setTitle("Edit FAQ Entry");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("question").setLabel("Question").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(180).setValue(entry.question)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("answer").setLabel("Answer").setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(900).setValue(entry.answer)));
   return i.showModal(modal);
  }
  if(i.isStringSelectMenu()&&i.customId==="ai-setup:faq:delete"){
   if(!canConfigure(i))return ownerOnly(i);
   const index=Number(i.values[0]),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?getCfg(i.guild.id).aiFaqEntries:[];
   if(!Number.isInteger(index)||!entries[index])return i.reply({content:"That FAQ entry no longer exists. Reopen /ai-setup and try again.",flags:MessageFlags.Ephemeral});
   const confirm=new ButtonBuilder().setCustomId("ai-setup:faq:delete-confirm:"+index).setLabel("Delete FAQ entry").setStyle(ButtonStyle.Danger);
   const cancel=new ButtonBuilder().setCustomId("ai-setup:faq:delete-cancel").setLabel("Cancel").setStyle(ButtonStyle.Secondary);
   return i.reply({content:"Are you sure you want to delete **"+entries[index].question.slice(0,180)+"**?",components:[new ActionRowBuilder().addComponents(confirm,cancel)],flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&i.customId.startsWith("ai-setup:faq:delete-confirm:")){
   if(!canConfigure(i))return ownerOnly(i);
   const index=Number(i.customId.split(":").pop()),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?[...getCfg(i.guild.id).aiFaqEntries]:[];
   if(!Number.isInteger(index)||!entries[index])return i.update({content:"That FAQ entry no longer exists.",components:[]});
   const removed=entries.splice(index,1)[0];setCfg(i.guild.id,"aiFaqEntries",entries);
   return i.update({...aiSetupPanel(i.guild.id),content:"🗑️ Deleted FAQ entry: **"+removed.question.slice(0,180)+"**",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&i.customId==="ai-setup:faq:delete-cancel")return i.update({content:"Deletion cancelled.",components:[]});
  if(i.isModalSubmit()&&i.customId.startsWith("ai-setup:faq:edit:save:")){
   if(!canConfigure(i))return ownerOnly(i);
   const index=Number(i.customId.split(":").pop()),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?[...getCfg(i.guild.id).aiFaqEntries]:[];
   if(!Number.isInteger(index)||!entries[index])return i.reply({content:"That FAQ entry no longer exists. Reopen /ai-setup and try again.",flags:MessageFlags.Ephemeral});
   const question=i.fields.getTextInputValue("question").trim(),answer=i.fields.getTextInputValue("answer").trim();
   if(!question||!answer)return i.reply({content:"Both a question and an answer are required.",flags:MessageFlags.Ephemeral});
   entries[index]={question,answer};setCfg(i.guild.id,"aiFaqEntries",entries);
   return i.reply({...aiSetupPanel(i.guild.id),content:"✏️ FAQ question and answer updated.",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&i.customId.startsWith("ai-setup:edit:")){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change AI settings.",flags:replyFlags(i.guild.id)});
   const key=i.customId.endsWith(":faq")?"aiFaq":"aiPersonality",cfg=getCfg(i.guild.id);
   const faq=key==="aiFaq",modal=new ModalBuilder().setCustomId("ai-setup:modal:"+key).setTitle(faq?"Edit Server FAQ":"Edit AI Personality");
   const input=new TextInputBuilder().setCustomId("value").setLabel(faq?"Server FAQ and common answers":"Describe the assistant tone and style").setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(faq?4000:1000).setValue(String(cfg[key]||(faq?"Add your server FAQ here...":"Friendly, welcoming, and helpful.")).slice(0,faq?4000:1000));
   modal.addComponents(new ActionRowBuilder().addComponents(input));
   return i.showModal(modal);
  }
  if(i.isModalSubmit()&&i.customId==="ai-setup:faq:save"){
   if(!canConfigure(i))return ownerOnly(i);
   const question=i.fields.getTextInputValue("question").trim(),answer=i.fields.getTextInputValue("answer").trim(),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?[...getCfg(i.guild.id).aiFaqEntries]:[];
   if(!question||!answer)return i.reply({content:"Both a question and an answer are required.",flags:MessageFlags.Ephemeral});
   if(entries.length>=20)return i.reply({content:"The FAQ is limited to 20 entries for now.",flags:MessageFlags.Ephemeral});
   entries.push({question,answer});setCfg(i.guild.id,"aiFaqEntries",entries);
   return i.reply({...aiSetupPanel(i.guild.id),content:"✅ FAQ entry saved. Add another question whenever you need.",flags:MessageFlags.Ephemeral});
  }
  if(i.isModalSubmit()&&i.customId.startsWith("ai-setup:modal:")){
   if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change AI settings.",flags:replyFlags(i.guild.id)});
   const key=i.customId.slice("ai-setup:modal:".length),value=i.fields.getTextInputValue("value").trim();
   if(!["aiFaq","aiPersonality"].includes(key))return i.reply({content:"Unknown AI setting.",flags:MessageFlags.Ephemeral});
   setCfg(i.guild.id,key,value);
   return i.reply({content:"AI "+(key==="aiFaq"?"server FAQ":"personality")+" saved for this server.",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&(i.customId.startsWith("setup:page:")||i.customId==="setup:welcomePreview"||i.customId.startsWith("setup:edit:"))){
   if(i.customId.startsWith("setup:page:")){if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can use setup.",flags:replyFlags(i.guild?.id)});return i.update(setupPanel(i.guild.id,Number(i.customId.split(":")[2])));}
   if(i.customId==="setup:welcomePreview"){if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only the server owner or configured staff can preview welcome settings.",flags:MessageFlags.Ephemeral});const preview=welcomeEmbed(i.guild);if(!preview)return i.reply({content:"No welcome embed is configured yet. Edit the title, message, banner or footer first.",flags:MessageFlags.Ephemeral});return i.reply({embeds:[preview],flags:MessageFlags.Ephemeral});}
   if(i.customId.startsWith("setup:edit:")){if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change settings.",flags:replyFlags(i.guild?.id)});const key=i.customId.slice("setup:edit:".length),map={welcomeMessage:["Edit welcome message","Welcome message",TextInputStyle.Paragraph,4000,"welcomeMessage","Welcome {user} to {server}!"],welcomeTitle:["Edit welcome title","Title",TextInputStyle.Short,256,"welcomeTitle","Welcome to {server}"],welcomeImage:["Edit welcome banner","HTTPS image URL or none",TextInputStyle.Short,500,"welcomeImage","none"],welcomeColor:["Edit embed colour","Hex colour, e.g. #7B2CFF",TextInputStyle.Short,7,"welcomeColor","#7B2CFF"],welcomeFooter:["Edit welcome footer","Footer text or none",TextInputStyle.Short,2048,"welcomeFooter","Welcome to {server}!"],brandEmoji:["Edit server brand emoji","Brand emoji",TextInputStyle.Short,80,"brandEmoji","✦"],aiFaq:["Edit server FAQ","Server FAQ and common answers",TextInputStyle.Paragraph,4000,"aiFaq","Add your server FAQ here..."],aiPersonality:["Edit AI personality","Describe the assistant tone and style",TextInputStyle.Paragraph,1000,"aiPersonality","Friendly, welcoming, and helpful."]},v=map[key];if(!v)return i.reply({content:"Unknown setting.",flags:MessageFlags.Ephemeral});const cfg=getCfg(i.guild.id),modal=new ModalBuilder().setCustomId("setup:modal:"+key).setTitle(v[0]),input=new TextInputBuilder().setCustomId("value").setLabel(v[1]).setStyle(v[2]).setRequired(true).setMaxLength(v[3]).setValue(String(cfg[v[4]]??v[5]).slice(0,v[3]));modal.addComponents(new ActionRowBuilder().addComponents(input));return i.showModal(modal);}
   return true;
  }
  if(i.isModalSubmit()&&i.customId.startsWith("setup:modal:")){
   if(i.isModalSubmit()&&i.customId.startsWith("setup:modal:")){if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only the server owner, an administrator, or configured staff can change settings.",flags:replyFlags(i.guild?.id)});const key=i.customId.slice("setup:modal:".length),value=i.fields.getTextInputValue("value").trim();if(["welcomeMessage","brandEmoji","aiFaq","aiPersonality"].includes(key))setCfg(i.guild.id,key,value);else if(["welcomeTitle","welcomeImage","welcomeColor","welcomeFooter"].includes(key)){if(key==="welcomeImage"&&value.toLowerCase()!=="none"&&!/^https:\/\//i.test(value))return i.reply({content:"Use an HTTPS image URL, or none to remove the banner.",flags:MessageFlags.Ephemeral});if(key==="welcomeColor"&&value.toLowerCase()!=="none"&&!/^#?[0-9a-fA-F]{6}$/.test(value))return i.reply({content:"Enter a 6-digit hex colour such as #7B2CFF, or none for default.",flags:MessageFlags.Ephemeral});const val=value.toLowerCase()==="none"?"":key==="welcomeColor"&&!value.startsWith("#")?"#"+value:value;setCfg(i.guild.id,key,val);}return i.reply({content:"Setting saved for this server. Open /setup → Community to preview it.",flags:MessageFlags.Ephemeral});}
   return true;
  }
  return false;
 };
}
module.exports={createSetupInteractionHandler};
