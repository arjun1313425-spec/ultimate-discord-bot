function createTicketSystem(deps) {
  const {state,saveState,ticketTypes,ticketOwner,replyFlags,staff,slugify,ChannelType,PermissionFlagsBits,ModalBuilder,ActionRowBuilder,TextInputBuilder,TextInputStyle,EmbedBuilder,PURPLE,BRAND,ButtonBuilder,ButtonStyle,getCfg,client,sendLog}=deps;
  async function openTicket(i,type){
  const typeInfo=ticketTypes(i.guild.id).find(t=>t.key===type);if(!typeInfo)return i.reply({content:"That ticket category is no longer available.",flags:replyFlags(i.guild?.id)});
  const old=i.guild.channels.cache.find(c=>c.type===ChannelType.GuildText&&ticketOwner(c)===i.user.id&&(state.tickets?.[c.id]?.type===type||c.topic?.includes("ticket-type:"+type)));
  if(old)return i.reply({content:"🔒 **You already have an open ticket!**\nPlease continue your conversation here: <#"+old.id+">",flags:replyFlags(i.guild?.id),allowedMentions:{parse:[]}});
  const modal=new ModalBuilder().setCustomId("ticket:submit:"+type).setTitle(("Ticket • "+typeInfo.label).slice(0,45));
  const qs=[["subject","What do you need help with?","Short summary of your issue",TextInputStyle.Short,100],["details","Describe your issue","Include all important details",TextInputStyle.Paragraph,1000],["tried","What have you tried so far?","Tell us what you already attempted",TextInputStyle.Paragraph,1000]];
  modal.addComponents(...qs.map(q=>new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId(q[0]).setLabel(q[1]).setPlaceholder(q[2]).setStyle(q[3]).setRequired(true).setMaxLength(q[4]))));
  return i.showModal(modal);
  }
  async function createTicket(i,type){
  const g=i.guild,typeInfo=ticketTypes(g.id).find(t=>t.key===type);if(!typeInfo)return i.reply({content:"That ticket category is no longer available.",flags:replyFlags(g.id)});
  const old=g.channels.cache.find(c=>c.type===ChannelType.GuildText&&ticketOwner(c)===i.user.id&&(state.tickets?.[c.id]?.type===type||c.topic?.includes("ticket-type:"+type)));
  if(old)return i.reply({content:"🔒 **You already have an open ticket!**\nPlease continue your conversation here: <#"+old.id+">",flags:replyFlags(g.id),allowedMentions:{parse:[]}});
  const cfg=getCfg(g.id),role=cfg.staffRole,controlRole=cfg.ticketControlRole;
  const perms=[{id:g.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]},{id:client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}];
  if(role&&g.roles.cache.has(role))perms.push({id:role,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]});if(controlRole&&g.roles.cache.has(controlRole)&&controlRole!==role)perms.push({id:controlRole,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]});
  const ch=await g.channels.create({name:slugify(typeInfo.label)+"-"+i.user.username.toLowerCase().replace(/[^a-z0-9-]/g,"").slice(0,12),type:ChannelType.GuildText,topic:"🔒 PRIVATE SUPPORT • "+typeInfo.label+" • Opened for "+i.user.username+" • Please keep all support details in this channel. • ticket-owner:"+i.user.id+" • ticket-type:"+type,parent:cfg.ticketCategory||undefined,permissionOverwrites:perms});
  const subject=i.fields.getTextInputValue("subject").trim(),details=i.fields.getTextInputValue("details").trim(),tried=i.fields.getTextInputValue("tried").trim();
  state.tickets[ch.id]={owner:i.user.id,type,createdAt:Date.now(),subject};saveState();
  const design=state?.globalCustomization?.studio?.tickets||{},labels=design.buttons||{},label=(key,fallback)=>String(labels[key]||fallback).slice(0,80),raw=String(design.color||"").replace(/^#/,"");const embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setTitle(design.title||("🎟️ "+typeInfo.label+" Ticket")).setDescription(design.description?(design.description.includes("{subject}")?design.description.replaceAll("{subject}",subject).replaceAll("{details}",details).replaceAll("{tried}",tried):design.description+"\n\n**"+subject+"**"):("**"+subject+"**")).addFields({name:"Issue details",value:details.slice(0,1024)},{name:"What they've tried",value:tried.slice(0,1024)}).setFooter({text:BRAND+" • Support",...(state?.globalCustomization?.logoImage?{iconURL:state.globalCustomization.logoImage}:{})}).setTimestamp();if(design.image&&/^https:\/\//i.test(design.image))embed.setThumbnail(design.image);else if(state?.globalCustomization?.logoImage)embed.setThumbnail(state.globalCustomization.logoImage);
  const staffRoleIds=[role,controlRole].filter((id,index,all)=>id&&g.roles.cache.has(id)&&all.indexOf(id)===index);
  await ch.send({content:"Hello <@"+i.user.id+">! "+staffRoleIds.map(id=>"<@&"+id+">").join(" "),allowedMentions:{users:[i.user.id],roles:staffRoleIds},embeds:[embed],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:claim").setLabel(label("ticket:claim","Claim")).setEmoji("🙋").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ticket:close").setLabel(label("ticket:close","Close Ticket")).setEmoji("🔒").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("ticket:add_member").setLabel(label("ticket:add_member","Add Member")).setEmoji("➕").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("ticket:remove_member").setLabel(label("ticket:remove_member","Remove Member")).setEmoji("➖").setStyle(ButtonStyle.Secondary))]});
  return i.reply({content:"Your ticket has been submitted and created: <#"+ch.id+">",flags:replyFlags(g.id),allowedMentions:{parse:[]}});
  }
  async function closeTicket(i){
  const ch=i.channel, owner=ticketOwner(ch);if(!owner)return i.reply({content:"This is not a ticket channel. Open tickets using the ticket panel.",flags:replyFlags(i.guild?.id)});
  if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only members with the configured Staff role can close tickets.",flags:replyFlags(i.guild?.id)});
  await i.reply("🔒 Ticket closing in 5 seconds.");
  const auditId=getCfg(i.guild.id).auditLogChannel;
  if(auditId){
   try {
    const auditChannel=await i.guild.channels.fetch(auditId).catch(()=>null);
    if(auditChannel?.isTextBased?.()){
     const collected=[];
     let before;
     const maxMessages=500;
     while(collected.length<maxMessages){
      const batch=await ch.messages.fetch({limit:Math.min(100,maxMessages-collected.length),...(before?{before}:{})});
      if(!batch.size)break;
      collected.push(...batch.values());
      before=batch.last()?.id;
      if(batch.size<100)break;
     }
     collected.reverse();
     const lines=collected.map(message=>{
      const stamp=message.createdAt?.toISOString?.()||"Unknown time";
      const author=(message.author?.tag||message.author?.username||"Unknown user")+" ("+(message.author?.id||"unknown")+")";
      const parts=["["+stamp+"] "+author];
      if(message.content)parts.push(message.content);
      for(const attachment of message.attachments?.values?.()||[])parts.push("[Attachment: "+attachment.name+"] "+attachment.url);
      for(const embed of message.embeds||[]){
       const summary=[embed.title,embed.description].filter(Boolean).join(" — ");
       if(summary)parts.push("[Embed] "+summary);
       if(embed.url)parts.push("[Embed URL] "+embed.url);
      }
      if(parts.length===2)parts.push("[No text content]");
      return parts.join("\n");
     });
     const truncated=collected.length>=maxMessages;
     const transcript=[
      "Ticket transcript",
      "Server: "+i.guild.name+" ("+i.guild.id+")",
      "Channel: #"+ch.name+" ("+ch.id+")",
      "Ticket owner: "+owner,
      "Claimed by: "+(state.tickets?.[ch.id]?.claimedBy||"Unclaimed"),
      "Closed by: "+i.user.tag+" ("+i.user.id+")",
      "Created: "+(state.tickets?.[ch.id]?.createdAt?new Date(state.tickets[ch.id].createdAt).toISOString():"Unknown"),
      "Exported: "+new Date().toISOString(),
      "Messages included: "+collected.length+(truncated?" (limit reached; older messages may be omitted)":""),
      "",
      ...lines
     ].join("\n");
     const safeName=String(ch.name||"ticket").replace(/[^a-z0-9-_]/gi,"-").slice(0,60)||"ticket";
     const logEmbed=new EmbedBuilder().setColor(PURPLE).setAuthor({name:"NOTKING • TICKET SYSTEM"}).setTitle("🎟️ Ticket Closed").setDescription("Channel: #"+ch.name+"\nOwner: <@"+owner+">\nClaimed by: "+(state.tickets?.[ch.id]?.claimedBy?"<@"+state.tickets[ch.id].claimedBy+">":"Unclaimed")+"\nClosed by: "+i.user+"\nMessages exported: "+collected.length+(truncated?" (latest 500 maximum)":"")).setTimestamp();
     await auditChannel.send({embeds:[logEmbed],files:[{attachment:Buffer.from(transcript,"utf8"),name:safeName+"-transcript.txt"}]});
    } else {
     await sendLog(i.guild,"audit",new EmbedBuilder().setColor(PURPLE).setAuthor({name:"NOTKING • TICKET SYSTEM"}).setTitle("🎟️ Ticket Closed").setDescription("Channel: #"+ch.name+"\nOwner: <@"+owner+">\nClosed by: "+i.user+"\nTranscript could not be attached: audit log channel unavailable.").setTimestamp());
    }
   } catch(error) {
    console.error("Ticket transcript export failed:",error);
    await sendLog(i.guild,"audit",new EmbedBuilder().setColor(PURPLE).setAuthor({name:"NOTKING • TICKET SYSTEM"}).setTitle("⚠️ Ticket Transcript Export Failed").setDescription("Channel: #"+ch.name+"\nOwner: <@"+owner+">\nClosed by: "+i.user+"\nError: "+String(error.message||error).slice(0,500)).setTimestamp());
   }
  }
  setTimeout(async()=>{await ch.delete("Ticket closed").catch(()=>{});delete state.tickets[ch.id];saveState();},5000);
  }
  return {openTicket,createTicket,closeTicket};
}
module.exports = { createTicketSystem };
