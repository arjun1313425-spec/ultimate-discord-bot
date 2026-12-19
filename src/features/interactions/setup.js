"use strict";
function createSetupInteractionHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,getCfg,setCfg,setupPanel,staff,welcomeEmbed,replyFlags}=deps;
 const hasPremium=guildId=>{const p=getCfg(guildId)?.premium;return Boolean(p?.active&&(p.expiresAt==null||p.expiresAt>Date.now()));};
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===BOT_OWNER_ID));
 const ownerOnly=i=>i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can use /quicksetup and change server settings.",flags:replyFlags(i.guild?.id)});
 const premiumRequired=i=>i.reply({content:"💎 AI Assistant requires active NOTKING Premium for this server. Ask the NOTKING bot owner to activate it.",flags:replyFlags(i.guild?.id)});
 const refreshAiSetupPanel=async i=>{if(i.message?.edit)await i.message.edit(aiSetupPanel(i.guild.id));};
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
  if(i.isChatInputCommand?.()&&i.commandName==="quicksetup"){
   if(!canConfigure(i))return ownerOnly(i);
   return i.reply(setupPanel(i.guild.id,0,i.channelId));
  }

  const ticketSetupPanel=guildId=>{
   const cfg=getCfg(guildId),types=deps.ticketTypes(guildId),target=cfg.ticketPanelChannel;
   const embed=new EmbedBuilder().setColor(0x7B2CFF).setTitle("🎟️ "+(cfg.ticketPanelTitle||"SURVIVAL SMP SUPPORT")).setDescription((cfg.ticketPanelDescription||"Need assistance from the Staff team?\\nChoose a category below to open a private support ticket.")+"\\n\\n**Categories**\\n"+types.map(t=>(t.emoji||"🎟️")+" "+t.label).join(", ")+"\\n\\n**Panel Channel**\\n"+(target?"<#"+target+">":"Not selected")+"\\n**Opening Type**\\n"+(cfg.ticketOpeningType==="select"?"Dropdown":"Buttons"));
   const rows=[
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket-setup:add").setLabel("Add Category").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ticket-setup:remove").setLabel("Remove Category").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("ticket-setup:edit-category").setLabel("Edit Category").setStyle(ButtonStyle.Primary)),
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket-setup:customize").setLabel("Customize Panel").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("ticket-setup:opening").setLabel("Opening Type").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticket-setup:post").setLabel("Post Panel").setStyle(ButtonStyle.Success)),
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket-setup:save").setLabel("Save").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ticket-setup:reset").setLabel("Reset").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("ticket-setup:close").setLabel("Close").setStyle(ButtonStyle.Secondary)),
    new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticket-setup:channel").setPlaceholder("Select the panel channel").setChannelTypes(ChannelType.GuildText).setMinValues(0).setMaxValues(1))
   ];
   return {embeds:[embed],components:rows};
  };
  const ticketSetupAllowed=i=>canConfigure(i);
  const ticketSetupDenied=i=>ownerOnly(i);
  const ticketSetupIds=["ticket-setup:add","ticket-setup:remove","ticket-setup:edit-category","ticket-setup:customize","ticket-setup:opening","ticket-setup:post","ticket-setup:save","ticket-setup:reset","ticket-setup:close"];
  if(i.isChatInputCommand?.()&&i.commandName==="ticket-setup"){
   if(!ticketSetupAllowed(i))return ticketSetupDenied(i);
   return i.reply(ticketSetupPanel(i.guild.id));
  }
  if(i.isChannelSelectMenu?.()&&i.customId==="ticket-setup:channel"){
   if(!ticketSetupAllowed(i))return ticketSetupDenied(i);
   setCfg(i.guild.id,"ticketPanelChannel",i.values[0]||null);
   return i.update(ticketSetupPanel(i.guild.id));
  }
  if(i.isButton?.()&&ticketSetupIds.includes(i.customId)){
   if(!ticketSetupAllowed(i))return ticketSetupDenied(i);
   const types=deps.ticketTypes(i.guild.id),cfg=getCfg(i.guild.id);
   if(i.customId==="ticket-setup:close")return i.update({content:"Ticket setup closed.",embeds:[],components:[]});
   if(i.customId==="ticket-setup:save")return i.update({...ticketSetupPanel(i.guild.id),content:"✅ Ticket settings saved for this server."});
   if(i.customId==="ticket-setup:reset"){setCfg(i.guild.id,"ticketPanelTitle","");setCfg(i.guild.id,"ticketPanelDescription","");setCfg(i.guild.id,"ticketPanelChannel",null);setCfg(i.guild.id,"ticketOpeningType","button");setCfg(i.guild.id,"ticketTypes",[{key:"general",label:"General Support",emoji:"🌿"},{key:"bug",label:"Bug Report",emoji:"🐝"},{key:"player",label:"Report a Player",emoji:"👮"}]);return i.update({...ticketSetupPanel(i.guild.id),content:"♻️ Ticket panel settings reset to defaults."});}
   if(i.customId==="ticket-setup:post"){
    const channelId=cfg.ticketPanelChannel||i.channelId,channel=await i.guild.channels.fetch(channelId).catch(()=>null);
    if(!channel?.isTextBased?.())return i.reply({content:"Select a valid text channel before posting the ticket panel.",flags:MessageFlags.Ephemeral});
    await channel.send(deps.ticketPanel(i.guild.id));
    return i.update({...ticketSetupPanel(i.guild.id),content:"✅ Ticket panel posted in <#"+channel.id+">."});
   }
   if(i.customId==="ticket-setup:opening"){
    const menu=new StringSelectMenuBuilder().setCustomId("ticket-setup:opening-select").setPlaceholder("Choose how members open tickets").addOptions({label:"Buttons",value:"button",default:cfg.ticketOpeningType!=="select"},{label:"Dropdown menu",value:"select",default:cfg.ticketOpeningType==="select"});
    return i.reply({content:"Choose the ticket opening style:",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});
   }
   if(i.customId==="ticket-setup:add"||i.customId==="ticket-setup:edit-category"||i.customId==="ticket-setup:customize"){
    const add=i.customId==="ticket-setup:add",edit=i.customId==="ticket-setup:edit-category",custom=i.customId==="ticket-setup:customize";
    if(edit){if(!types.length)return i.reply({content:"There are no categories to edit.",flags:MessageFlags.Ephemeral});const menu=new StringSelectMenuBuilder().setCustomId("ticket-setup:edit-pick").setPlaceholder("Select a category to edit").addOptions(types.map(t=>({label:t.label.slice(0,100),value:t.key,emoji:t.emoji||undefined})));return i.reply({content:"Select the category you want to edit:",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});}
    const modal=new ModalBuilder().setCustomId(custom?"ticket-setup:customize-save":"ticket-setup:add-save").setTitle(custom?"Customize Ticket Panel":"Add Ticket Category");
    if(custom){modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Panel title").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(256).setValue(String(cfg.ticketPanelTitle||"SURVIVAL SMP SUPPORT").slice(0,256))),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description").setLabel("Ticket description").setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(1500).setValue(String(cfg.ticketPanelDescription||"Need assistance from the Staff team?\\nChoose a category below to open a private support ticket.").slice(0,1500))));}
    else{if(types.length>=5)return i.reply({content:"You can add up to 5 ticket categories.",flags:MessageFlags.Ephemeral});modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("name").setLabel("Category name").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(40)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Category emoji").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(16).setValue("🎟️")));}
    return i.showModal(modal);
   }
   if(i.customId==="ticket-setup:remove"){if(types.length<=1)return i.reply({content:"Keep at least one ticket category.",flags:MessageFlags.Ephemeral});const menu=new StringSelectMenuBuilder().setCustomId("ticket-setup:remove-pick").setPlaceholder("Select a category to remove").addOptions(types.map(t=>({label:t.label.slice(0,100),value:t.key,emoji:t.emoji||undefined})));return i.reply({content:"Select the category to remove:",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});}
  }
  if(i.isStringSelectMenu?.()&&i.customId==="ticket-setup:opening-select"){if(!ticketSetupAllowed(i))return ticketSetupDenied(i);setCfg(i.guild.id,"ticketOpeningType",i.values[0]);return i.update({content:"Opening type saved.",components:[]});}
  if(i.isStringSelectMenu?.()&&(i.customId==="ticket-setup:remove-pick"||i.customId==="ticket-setup:edit-pick")){if(!ticketSetupAllowed(i))return ticketSetupDenied(i);const key=i.values[0],types=deps.ticketTypes(i.guild.id),picked=types.find(t=>t.key===key);if(!picked)return i.reply({content:"That category no longer exists. Reopen /ticket-setup.",flags:MessageFlags.Ephemeral});if(i.customId==="ticket-setup:remove-pick"){setCfg(i.guild.id,"ticketTypes",types.filter(t=>t.key!==key));return i.update({content:"Removed **"+picked.label+"**.",components:[]});}const modal=new ModalBuilder().setCustomId("ticket-setup:edit-save:"+key).setTitle("Edit Ticket Category");modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("name").setLabel("Category name").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(40).setValue(picked.label)),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Category emoji").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(16).setValue(picked.emoji||"🎟️")));return i.showModal(modal);}
  if(i.isModalSubmit?.()&&i.customId.startsWith("ticket-setup:")){if(!ticketSetupAllowed(i))return ticketSetupDenied(i);const types=deps.ticketTypes(i.guild.id);if(i.customId==="ticket-setup:add-save"||i.customId.startsWith("ticket-setup:edit-save:")){const name=i.fields.getTextInputValue("name").trim(),emoji=i.fields.getTextInputValue("emoji").trim()||"🎟️",key=deps.slugify(name);if(!name||!key)return i.reply({content:"Enter a valid category name.",flags:MessageFlags.Ephemeral});const old=i.customId.startsWith("ticket-setup:edit-save:")?i.customId.split(":").pop():null;if(types.some(t=>t.key===key&&t.key!==old))return i.reply({content:"A category with that name already exists.",flags:MessageFlags.Ephemeral});const next=old?types.map(t=>t.key===old?{key,label:name,emoji}:t):[...types,{key,label:name,emoji}];setCfg(i.guild.id,"ticketTypes",next);return i.reply({...ticketSetupPanel(i.guild.id),content:"✅ Ticket category saved.",flags:MessageFlags.Ephemeral});}if(i.customId==="ticket-setup:customize-save"){const title=i.fields.getTextInputValue("title").trim(),description=i.fields.getTextInputValue("description").trim();setCfg(i.guild.id,"ticketPanelTitle",title);setCfg(i.guild.id,"ticketPanelDescription",description);return i.reply({...ticketSetupPanel(i.guild.id),content:"✅ Ticket panel customized.",flags:MessageFlags.Ephemeral});}}

  const customId=String(i.customId||"");
  const isAiSetup=(i.isChatInputCommand?.()&&i.commandName==="ai-setup")||customId.startsWith("ai-setup:")||(customId.startsWith("setup:edit:")&&["aiFaq","aiPersonality"].includes(customId.slice("setup:edit:".length)))||(customId.startsWith("setup:modal:")&&["aiFaq","aiPersonality"].includes(customId.slice("setup:modal:".length)));
  const isBrandEmojiSetup=(customId==="setup:edit:brandEmoji"||customId==="setup:modal:brandEmoji");
  if(isBrandEmojiSetup&&!hasPremium(i.guild.id))return i.reply({content:"💎 Brand Emoji requires active NOTKING Premium for this server.",flags:replyFlags(i.guild.id)});
  if(isBrandEmojiSetup&&!(i.user.id===i.guild.ownerId||i.user.id===BOT_OWNER_ID))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can change the Brand Emoji.",flags:replyFlags(i.guild.id)});
  if(isAiSetup&&!hasPremium(i.guild.id))return premiumRequired(i);
  if(isAiSetup&&!canConfigure(i))return ownerOnly(i);
  if(i.isChatInputCommand()&&i.commandName==="ai-setup"){
   if(!canConfigure(i))return ownerOnly(i);
   return i.reply({...aiSetupPanel(i.guild.id),flags:MessageFlags.Ephemeral});
  }
  if(i.isChannelSelectMenu()&&i.customId==="ai-setup:channel"){
   if(!canConfigure(i))return ownerOnly(i);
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
    await refreshAiSetupPanel(i);return i.reply({content:"🗑️ FAQ question and answer deleted.",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&i.customId==="ai-setup:faq:delete-cancel")return i.update({content:"Deletion cancelled.",components:[]});
  if(i.isModalSubmit()&&i.customId.startsWith("ai-setup:faq:edit:save:")){
   if(!canConfigure(i))return ownerOnly(i);
   const index=Number(i.customId.split(":").pop()),entries=Array.isArray(getCfg(i.guild.id).aiFaqEntries)?[...getCfg(i.guild.id).aiFaqEntries]:[];
   if(!Number.isInteger(index)||!entries[index])return i.reply({content:"That FAQ entry no longer exists. Reopen /ai-setup and try again.",flags:MessageFlags.Ephemeral});
   const question=i.fields.getTextInputValue("question").trim(),answer=i.fields.getTextInputValue("answer").trim();
   if(!question||!answer)return i.reply({content:"Both a question and an answer are required.",flags:MessageFlags.Ephemeral});
   entries[index]={question,answer};setCfg(i.guild.id,"aiFaqEntries",entries);
    await refreshAiSetupPanel(i);return i.reply({content:"✏️ FAQ question and answer updated.",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&i.customId.startsWith("ai-setup:edit:")){
   if(!canConfigure(i))return ownerOnly(i);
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
    await refreshAiSetupPanel(i);return i.reply({content:"✅ FAQ question and answer added.",flags:MessageFlags.Ephemeral});
  }
  if(i.isModalSubmit()&&i.customId.startsWith("ai-setup:modal:")){
   if(!canConfigure(i))return ownerOnly(i);
   const key=i.customId.slice("ai-setup:modal:".length),value=i.fields.getTextInputValue("value").trim();
   if(!["aiFaq","aiPersonality"].includes(key))return i.reply({content:"Unknown AI setting.",flags:MessageFlags.Ephemeral});
   setCfg(i.guild.id,key,value);
    await refreshAiSetupPanel(i);return i.reply({content:"✏️ AI "+(key==="aiFaq"?"FAQ":"personality")+" updated.",flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&(i.customId.startsWith("setup:page:")||i.customId==="setup:welcomePreview"||i.customId.startsWith("setup:edit:"))){
   if(i.customId.startsWith("setup:page:")){if(!canConfigure(i))return ownerOnly(i);return i.update(setupPanel(i.guild.id,Number(i.customId.split(":")[2])));}
   if(i.customId==="setup:welcomePreview"){if(!canConfigure(i))return ownerOnly(i);const preview=welcomeEmbed(i.guild);if(!preview)return i.reply({content:"No welcome embed is configured yet. Edit the title, message, banner or footer first.",flags:MessageFlags.Ephemeral});return i.reply({embeds:[preview],flags:MessageFlags.Ephemeral});}
   if(i.customId.startsWith("setup:edit:")){if(!canConfigure(i))return ownerOnly(i);const key=i.customId.slice("setup:edit:".length),map={welcomeMessage:["Edit welcome message","Welcome message",TextInputStyle.Paragraph,4000,"welcomeMessage","Welcome {user} to {server}!"],welcomeTitle:["Edit welcome title","Title",TextInputStyle.Short,256,"welcomeTitle","Welcome to {server}"],welcomeImage:["Edit welcome banner","HTTPS image URL or none",TextInputStyle.Short,500,"welcomeImage","none"],welcomeColor:["Edit embed colour","Hex colour, e.g. #7B2CFF",TextInputStyle.Short,7,"welcomeColor","#7B2CFF"],welcomeFooter:["Edit welcome footer","Footer text or none",TextInputStyle.Short,2048,"welcomeFooter","Welcome to {server}!"],brandEmoji:["Edit server brand emoji","Brand emoji",TextInputStyle.Short,80,"brandEmoji","✦"],aiFaq:["Edit server FAQ","Server FAQ and common answers",TextInputStyle.Paragraph,4000,"aiFaq","Add your server FAQ here..."],aiPersonality:["Edit AI personality","Describe the assistant tone and style",TextInputStyle.Paragraph,1000,"aiPersonality","Friendly, welcoming, and helpful."]},v=map[key];if(!v)return i.reply({content:"Unknown setting.",flags:MessageFlags.Ephemeral});const cfg=getCfg(i.guild.id),modal=new ModalBuilder().setCustomId("setup:modal:"+key).setTitle(v[0]),input=new TextInputBuilder().setCustomId("value").setLabel(v[1]).setStyle(v[2]).setRequired(true).setMaxLength(v[3]).setValue(String(cfg[v[4]]??v[5]).slice(0,v[3]));modal.addComponents(new ActionRowBuilder().addComponents(input));return i.showModal(modal);}
   return true;
  }
  if(i.isModalSubmit()&&i.customId.startsWith("setup:modal:")){
   if(i.isModalSubmit()&&i.customId.startsWith("setup:modal:")){if(!canConfigure(i))return ownerOnly(i);const key=i.customId.slice("setup:modal:".length),value=i.fields.getTextInputValue("value").trim();if(key==="brandEmoji"){const raw=value;let normalized=raw;const markup=raw.match(/^<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>$/);const idMatch=raw.match(/(?:^\s*(\d{17,20})\s*$|\/emojis\/(\d{17,20})(?:\.(?:png|gif|webp))?(?:\?.*)?$)/i);if(markup){normalized=raw;}else if(idMatch){const emojiId=idMatch[1]||idMatch[2];let emoji=i.guild.emojis.cache.get(emojiId);if(!emoji)emoji=await i.guild.emojis.fetch(emojiId).catch(()=>null);if(!emoji)return i.reply({content:"I couldn’t find that emoji ID in this server. Use an emoji from this server, paste its Discord emoji markup (for example `<:name:123456789012345678>`), or paste its Discord CDN emoji link.",flags:MessageFlags.Ephemeral});normalized="<"+(emoji.animated?"a":"")+":"+emoji.name+":"+emoji.id+">";}else if(!raw||/[<>]/.test(raw)||[...raw].length>8)return i.reply({content:"Enter a Unicode emoji, a custom emoji such as `<:name:123456789012345678>`, an emoji ID from this server, or its Discord CDN link.",flags:MessageFlags.Ephemeral});setCfg(i.guild.id,"brandEmoji",normalized);return i.reply({content:"✅ Server brand emoji saved as "+normalized+". Reopen /setup → Branding to see the saved value.",flags:MessageFlags.Ephemeral});}if(["welcomeMessage","aiFaq","aiPersonality"].includes(key))setCfg(i.guild.id,key,value);else if(["welcomeTitle","welcomeImage","welcomeColor","welcomeFooter"].includes(key)){if(key==="welcomeImage"&&value.toLowerCase()!=="none"&&!/^https:\/\//i.test(value))return i.reply({content:"Use an HTTPS image URL, or none to remove the banner.",flags:MessageFlags.Ephemeral});if(key==="welcomeColor"&&value.toLowerCase()!=="none"&&!/^#?[0-9a-fA-F]{6}$/.test(value))return i.reply({content:"Enter a 6-digit hex colour such as #7B2CFF, or none for default.",flags:MessageFlags.Ephemeral});const val=value.toLowerCase()==="none"?"":key==="welcomeColor"&&!value.startsWith("#")?"#"+value:value;setCfg(i.guild.id,key,val);}return i.reply({content:"Setting saved for this server. Open /setup → Community to preview it.",flags:MessageFlags.Ephemeral});}
   return true;
  }
  return false;
 };
}
module.exports={createSetupInteractionHandler};
