"use strict";
const {loadFeatureModule,createFeatureRunner}=require("../core/isolation");
const unavailableFactory=()=>async interaction=>{
 const payload={content:"This feature is temporarily unavailable. Other NOTKING features are still running.",flags:64};
 if(interaction?.isRepliable?.()){
  if(interaction.deferred)await interaction.editReply(payload).catch(()=>{});
  else if(interaction.replied)await interaction.followUp(payload).catch(()=>{});
  else await interaction.reply(payload).catch(()=>{});
 }
 return true;
};
const {createTicketApplicationHandler}=loadFeatureModule("interactions/ticketsApplications",()=>require("../features/interactions/ticketsApplications"),{createTicketApplicationHandler:unavailableFactory});
const {createApplicationDashboard}=loadFeatureModule("interactions/applicationDashboard",()=>require("../features/interactions/applicationDashboard"),{createApplicationDashboard:()=>async()=>false});
const {createMinecraftInteractionHandler}=loadFeatureModule("interactions/minecraft",()=>require("../features/interactions/minecraft"),{createMinecraftInteractionHandler:unavailableFactory});
const {createSetupInteractionHandler}=loadFeatureModule("interactions/setup",()=>require("../features/interactions/setup"),{createSetupInteractionHandler:unavailableFactory});
const {createSetupSelectorHandler}=loadFeatureModule("interactions/setupSelectors",()=>require("../features/interactions/setupSelectors"),{createSetupSelectorHandler:unavailableFactory});
const {createMusicInteractionHandler}=loadFeatureModule("interactions/music",()=>require("../features/interactions/music"),{createMusicInteractionHandler:unavailableFactory});
const {createGameCommandHandler,createGameComponentHandler}=loadFeatureModule("interactions/games",()=>require("../features/interactions/games"),{createGameCommandHandler:unavailableFactory,createGameComponentHandler:unavailableFactory});
const {createPollSuggestionHandler}=loadFeatureModule("interactions/pollsSuggestions",()=>require("../features/interactions/pollsSuggestions"),{createPollSuggestionHandler:unavailableFactory});
const {createAssetCopyInteractionHandler}=loadFeatureModule("interactions/assetCopy",()=>require("../features/interactions/assetCopy"),{createAssetCopyInteractionHandler:unavailableFactory});
const {createHelpNavigationHandler}=loadFeatureModule("interactions/helpNavigation",()=>require("../features/interactions/helpNavigation"),{createHelpNavigationHandler:unavailableFactory});
const {createEmojiManagerHandler}=loadFeatureModule("interactions/emojiManager",()=>require("../features/interactions/emojiManager"),{createEmojiManagerHandler:unavailableFactory});
const {createCustomizationHandler}=loadFeatureModule("interactions/customization",()=>require("../features/interactions/customization"),{createCustomizationHandler:unavailableFactory});

const {createOwnerCommandHandler}=loadFeatureModule("commands/owner",()=>require("../features/commands/owner"),{createOwnerCommandHandler:unavailableFactory});
const {createMusicCommandHandler}=loadFeatureModule("commands/music",()=>require("../features/commands/music"),{createMusicCommandHandler:unavailableFactory});
const {createAssetCopyCommandHandler}=loadFeatureModule("commands/assetCopy",()=>require("../features/commands/assetCopy"),{createAssetCopyCommandHandler:unavailableFactory});
const {createServerConfigCommandHandler}=loadFeatureModule("commands/serverConfig",()=>require("../features/commands/serverConfig"),{createServerConfigCommandHandler:unavailableFactory});
const {createCommunityCommandHandler}=loadFeatureModule("commands/community",()=>require("../features/commands/community"),{createCommunityCommandHandler:unavailableFactory});
const {createModerationCommandHandler}=loadFeatureModule("commands/moderation",()=>require("../features/commands/moderation"),{createModerationCommandHandler:unavailableFactory});
const {createCommunityAdminCommandHandler}=loadFeatureModule("commands/communityAdmin",()=>require("../features/commands/communityAdmin"),{createCommunityAdminCommandHandler:unavailableFactory});
const {createTicketsCommandHandler}=loadFeatureModule("commands/tickets",()=>require("../features/commands/tickets"),{createTicketsCommandHandler:unavailableFactory});
const {createInformationCommandHandler,createServerInfoComponentHandler}=loadFeatureModule("commands/information",()=>require("../features/commands/information"),{createInformationCommandHandler:unavailableFactory,createServerInfoComponentHandler:unavailableFactory});
const {createModerationAdminCommandHandler}=loadFeatureModule("commands/moderationAdmin",()=>require("../features/commands/moderationAdmin"),{createModerationAdminCommandHandler:unavailableFactory});
const {createExtraCommandHandler}=loadFeatureModule("commands/extra",()=>require("../features/commands/extra"),{createExtraCommandHandler:unavailableFactory});

function createInteractionHandler(deps){
 const {giveawayFeature,minecraftActivity,minecraftStats,ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
 const handleServerInfoComponent=createServerInfoComponentHandler(deps);
 const handleTicketApplicationInteraction=createTicketApplicationHandler(deps);
 const handleMinecraftInteraction=createMinecraftInteractionHandler(deps);
 const handleSetupInteraction=createSetupInteractionHandler(deps);
 const handleSetupSelectorInteraction=createSetupSelectorHandler(deps);
 const handleMusicInteraction=createMusicInteractionHandler(deps);
 const handleGameCommand=createGameCommandHandler(deps);
 const handleGameComponentInteraction=createGameComponentHandler(deps);
 const handlePollSuggestionInteraction=createPollSuggestionHandler(deps);
 const runIsolated=createFeatureRunner({replyFlags});
 const handleAssetCopyInteraction=createAssetCopyInteractionHandler(deps);
 const handleHelpNavigation=createHelpNavigationHandler(deps);
 const handleEmojiManager=createEmojiManagerHandler({...deps,HELP_CATEGORY_DEFS:deps.HELP_CATEGORY_DEFS||[],HELP_MORE_CATEGORY_DEFS:deps.HELP_MORE_CATEGORY_DEFS||[]});
 const handleCustomization=createCustomizationHandler({...deps,HELP_CATEGORY_DEFS:deps.HELP_CATEGORY_DEFS||[],HELP_MORE_CATEGORY_DEFS:deps.HELP_MORE_CATEGORY_DEFS||[]});
 const commandHandlers=[createOwnerCommandHandler(deps),createMusicCommandHandler(deps),createAssetCopyCommandHandler(deps),createServerConfigCommandHandler(deps),createCommunityCommandHandler(deps),createModerationCommandHandler(deps),createCommunityAdminCommandHandler(deps),createTicketsCommandHandler(deps),createInformationCommandHandler(deps),createModerationAdminCommandHandler(deps),createExtraCommandHandler(deps)];
 return async function handleInteraction(i){try{
if(!i?.user?.id){console.warn("[interactions] Ignoring interaction without a valid Discord user.");return;}
if(isBotOwner(i.user)){const original=i;const permissionOverride={has:()=>true};i=new Proxy(original,{get(target,key){if(key==="memberPermissions")return permissionOverride;const value=Reflect.get(target,key,target);return typeof value==="function"?value.bind(target):value;}});}

if(!i.inGuild()){
 if(!i.isChatInputCommand()||i.commandName!=="mcstatus")return;
 const host=i.options.getString("host").trim(),port=i.options.getInteger("port")||25565;
 if(!/^[a-zA-Z0-9.-]+$/.test(host))return i.reply({content:"Enter a valid Minecraft server hostname or IP address.",flags:MessageFlags.Ephemeral});
 await i.deferReply();
 try{const result=await fetchMcStatus(host,port);return i.editReply({embeds:mcPanelPayload(host,port,result).embeds});}
 catch(e){console.error("Minecraft DM status check failed:",e);return i.editReply({content:"Could not check that server. Verify the address and try again."});}
 return;
}
if(await runIsolated("server info components",handleServerInfoComponent,i))return;
if(await runIsolated("application dashboard",createApplicationDashboard(deps),i))return;
if(await runIsolated("tickets/applications",handleTicketApplicationInteraction,i))return;
if(await runIsolated("minecraft",handleMinecraftInteraction,i))return;
if(await runIsolated("setup",handleSetupInteraction,i))return;
if(await runIsolated("music",handleMusicInteraction,i))return;
if(i.customId?.startsWith?.("welcome:")){
 const allowed=staff(i.member,i.guild?.id,i.guild?.ownerId);
 if(!allowed)return i.reply({content:"Only the server owner, administrators, configured staff or extra owners can change welcome settings.",flags:MessageFlags.Ephemeral});
 const render=()=>{
  const cfg=getCfg(i.guild.id),channel=cfg.welcomeChannel?i.guild.channels.cache.get(cfg.welcomeChannel):null;
  const embed=welcomeEmbed(i.guild).setTitle("👋 Welcome Setup").setDescription("Configure the welcome message sent when a member joins.\n\n**Current settings**\n**Channel:** "+(channel?channel.toString():"Not set")+"\n**Title:** "+String(cfg.welcomeTitle||"Welcome to {server}!").slice(0,180)+"\n**Message:** "+String(cfg.welcomeMessage||"Welcome {user}! You are member #{count}.").slice(0,220)+"\n**Image:** "+(cfg.welcomeImage?"Configured":"Not set")+"\n**Colour:** "+(cfg.welcomeColor||"Default")+"\n**Footer:** "+(cfg.welcomeFooter||"Default footer")+"\n**Status:** "+(cfg.welcomeEnabled===false?"Disabled":"Enabled"));
  return {embeds:[embed],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("welcome:edit:channel").setLabel("Channel").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("welcome:edit:title").setLabel("Title").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("welcome:edit:message").setLabel("Message").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("welcome:edit:image").setLabel("Image").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("welcome:edit:color").setLabel("Colour").setStyle(ButtonStyle.Secondary)),new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("welcome:edit:footer").setLabel("Footer").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("welcome:toggle").setLabel(cfg.welcomeEnabled===false?"Enable":"Disable").setStyle(cfg.welcomeEnabled===false?ButtonStyle.Success:ButtonStyle.Danger))]};
 };
 if(i.isButton()&&i.customId==="welcome:toggle"){
  setCfg(i.guild.id,"welcomeEnabled",getCfg(i.guild.id).welcomeEnabled===false);
  return i.update(render());
 }
 if(i.isButton()&&i.customId.startsWith("welcome:edit:")){
  const field=i.customId.split(":")[2],cfg=getCfg(i.guild.id);
  const labels={channel:"Welcome channel",title:"Welcome title",message:"Welcome message",image:"Image URL",color:"Embed colour",footer:"Footer text"};
  const limits={channel:25,title:256,message:4000,image:500,color:7,footer:2048};
  if(!labels[field])return i.reply({content:"Unknown welcome setting.",flags:MessageFlags.Ephemeral});
  const modal=new ModalBuilder().setCustomId("welcome:modal:"+field).setTitle("Edit "+labels[field]);
  const current=field==="channel"?(cfg.welcomeChannel||""):field==="image"?(cfg.welcomeImage||""):field==="color"?(cfg.welcomeColor||""):cfg["welcome"+field.charAt(0).toUpperCase()+field.slice(1)]||"";
  const input=new TextInputBuilder().setCustomId("value").setLabel(labels[field]).setStyle(field==="message"||field==="footer"?TextInputStyle.Paragraph:TextInputStyle.Short).setRequired(field!=="channel"&&field!=="image"&&field!=="color").setMaxLength(limits[field]).setPlaceholder(field==="channel"?"Paste a channel mention or channel ID":field==="image"?"HTTPS image URL, or none to remove":field==="color"?"#7B2CFF, or none for default":"Type none to reset to default");
  if(current)input.setValue(String(current).slice(0,limits[field]));
  modal.addComponents(new ActionRowBuilder().addComponents(input));
  return i.showModal(modal);
 }
 if(i.isModalSubmit()&&i.customId.startsWith("welcome:modal:")){
  const field=i.customId.split(":")[2],value=i.fields.getTextInputValue("value").trim(),cfg=getCfg(i.guild.id);
  if(field==="channel"){
   const id=value.replace(/[<#>]/g,"");
   if(!value){setCfg(i.guild.id,"welcomeChannel","");}
   else{const channel=i.guild.channels.cache.get(id);if(!channel||channel.type!==ChannelType.GuildText)return i.reply({content:"Enter a valid text-channel mention or channel ID, or leave it blank to clear the channel.",flags:MessageFlags.Ephemeral});setCfg(i.guild.id,"welcomeChannel",channel.id);}
  }else if(field==="title")setCfg(i.guild.id,"welcomeTitle",value.toLowerCase()==="none"?"":value);
  else if(field==="message")setCfg(i.guild.id,"welcomeMessage",value.toLowerCase()==="none"?"":value);
  else if(field==="image"){if(value.toLowerCase()!=="none"&&value&&!/^https:\/\//i.test(value))return i.reply({content:"Image must be an HTTPS URL, or none to remove it.",flags:MessageFlags.Ephemeral});setCfg(i.guild.id,"welcomeImage",value.toLowerCase()==="none"?"":value);}
  else if(field==="color"){if(value.toLowerCase()!=="none"&&value&&!/^#?[0-9a-fA-F]{6}$/.test(value))return i.reply({content:"Colour must be a 6-digit hex value such as #7B2CFF, or none for default.",flags:MessageFlags.Ephemeral});setCfg(i.guild.id,"welcomeColor",value.toLowerCase()==="none"?"":value?(value.startsWith("#")?value:"#"+value):"");}
  else if(field==="footer")setCfg(i.guild.id,"welcomeFooter",value.toLowerCase()==="none"?"":value);
  return i.reply({content:"✅ Welcome setting saved. Here is the updated setup panel:",...render(),flags:MessageFlags.Ephemeral});
 }
}
if(i.isButton()&&i.customId.startsWith("truthdare:")){const kind=i.customId.slice("truthdare:".length);if(!["truth","dare","random"].includes(kind))return i.reply({content:"That Truth or Dare button is invalid.",flags:MessageFlags.Ephemeral});return i.reply(truthDarePanel(i.guild.id,i.user,kind));}
if(i.isButton()&&i.customId==="coinflip:again")return i.reply(coinflipPanel(i.guild.id,i.user));
if(i.isButton()&&i.customId==="dice:again")return i.reply(dicePanel(i.guild.id,i.user));
if(await runIsolated("game components",handleGameComponentInteraction,i))return;
if(await runIsolated("asset copy",handleAssetCopyInteraction,i))return;
 if(await runIsolated("global customization",handleCustomization,i))return;
 if(await runIsolated("emoji manager",handleEmojiManager,i))return;
 if(await runIsolated("help navigation",handleHelpNavigation,i))return;

if(i.customId?.startsWith?.("counter:")){
 const key=i.guild.id+":"+i.user.id;
 state.counterSetup||={};
 const pending=state.counterSetup[key];
 const owner=i.user.id===i.guild.ownerId||i.user.id===BOT_OWNER_ID||(getCfg(i.guild.id).extraOwners||[]).includes(i.user.id);
 if(i.customId==="counter:select"&&i.isStringSelectMenu()){
  if(!pending||pending.userId!==i.user.id)return i.reply({content:"This counter setup has expired. Run /counter setup again.",flags:MessageFlags.Ephemeral});
  pending.selected=i.values;
  saveState();
  return i.update({content:"📊 **NOTKING Counter Setup**\\nSelected: "+i.values.map(x=>({members:"👥 Members (total)",bots:"🤖 Bots",humans:"🧑 Humans",goal:"🎯 Goal"}[x])).join(", ")+"\\nGoal target: **"+pending.goal+"**",components:i.message.components});
 }
 if(i.customId==="counter:setgoal"&&i.isButton()){
  if(!owner)return i.reply({content:"Only the server owner, configured extra owners or bot owner can set the Goal target.",flags:MessageFlags.Ephemeral});
  if(!pending)return i.reply({content:"Run /counter setup again first.",flags:MessageFlags.Ephemeral});
  const modal=new ModalBuilder().setCustomId("counter:goalmodal").setTitle("Set member goal");
  const input=new TextInputBuilder().setCustomId("target").setLabel("Target member count").setStyle(TextInputStyle.Short).setPlaceholder("100").setValue(String(pending.goal||100)).setRequired(true).setMinLength(1).setMaxLength(7);
  modal.addComponents(new ActionRowBuilder().addComponents(input));
  return i.showModal(modal);
 }
 if(i.customId==="counter:goalmodal"&&i.isModalSubmit()){
  if(!owner)return i.reply({content:"Only the server owner, configured extra owners or bot owner can set the Goal target.",flags:MessageFlags.Ephemeral});
  if(!pending)return i.reply({content:"Run /counter setup again first.",flags:MessageFlags.Ephemeral});
  const target=Number(i.fields.getTextInputValue("target"));
  if(!Number.isInteger(target)||target<1||target>10000000)return i.reply({content:"Enter a whole number from 1 to 10,000,000.",flags:MessageFlags.Ephemeral});
  pending.goal=target;saveState();
  return i.reply({content:"🎯 Goal target saved as **"+target.toLocaleString()+"**. Select Goal in the counter menu, then confirm.",flags:MessageFlags.Ephemeral});
 }
 if(i.customId==="counter:confirm"&&i.isButton()){
  if(!pending)return i.reply({content:"Run /counter setup again first.",flags:MessageFlags.Ephemeral});
  if(!pending.selected?.length)return i.reply({content:"Select at least one counter first.",flags:MessageFlags.Ephemeral});
  if(pending.selected.includes("goal")&&!owner)return i.reply({content:"Only the server owner, configured extra owners or bot owner can create and set the Goal counter.",flags:MessageFlags.Ephemeral});
  const me=i.guild.members.me;
  if(!me?.permissions.has(PermissionFlagsBits.ManageChannels))return i.reply({content:"I need Manage Channels permission to create counter voice channels.",flags:MessageFlags.Ephemeral});
  await i.deferUpdate();
  const existing=getCfg(i.guild.id).serverCounters||[],next=existing.filter(x=>!pending.selected.includes(x.type));
  const labels={members:"👥・members-"+i.guild.memberCount,bots:"🤖・bots-"+i.guild.members.cache.filter(m=>m.user.bot).size,humans:"🧑・humans-"+i.guild.members.cache.filter(m=>!m.user.bot).size,goal:"🎯・goal-"+i.guild.memberCount+"-of-"+pending.goal};
  try{
   for(const type of pending.selected){
    const channel=await i.guild.channels.create({name:labels[type],type:ChannelType.GuildVoice,reason:"NOTKING live server counter"});
    next.push({type,channelId:channel.id,...(type==="goal"?{goal:pending.goal}: {})});
   }
   setCfg(i.guild.id,"serverCounters",next);
   delete state.counterSetup[key];saveState();
   await updateMemberCounter(i.guild);
   return i.editReply({content:"✅ Created "+pending.selected.map(x=>({members:"👥 Members",bots:"🤖 Bots",humans:"🧑 Humans",goal:"🎯 Goal"}[x])).join(", ")+" counter(s). They will update automatically when members join or leave.",components:[]});
  }catch(error){
   console.error("[counter] setup failed:",error);
   return i.editReply({content:"Could not create all counters. Check Manage Channels permission and try /counter setup again. Any counters already created remain configured only if the setup completed.",components:[]});
  }
 }
}
if(await runIsolated("setup selectors",handleSetupSelectorInteraction,i))return;
if(i.isButton()){
  if(i.customId==="setup:publishTicket"||i.customId==="setup:publishApplication"){if(i.user.id!==i.guild?.ownerId&&i.user.id!==BOT_OWNER_ID)return i.reply({content:"🔒 Only this server’s owner or the NOTKING bot owner can publish setup panels from /setup.",flags:MessageFlags.Ephemeral});if(i.customId==="setup:publishApplication")return i.reply({content:"The legacy application publisher has been replaced. Use /application to configure application types and publish their panels.",flags:MessageFlags.Ephemeral});await i.channel.send(panel(i.guild.id));return i.reply({content:"Ticket panel published in this channel.",flags:MessageFlags.Ephemeral});}

 if(await runIsolated("polls/suggestions",handlePollSuggestionInteraction,i))return;




 
}
if(i.isButton()&&i.customId.startsWith("giveawaydash:"))return giveawayFeature.handleDashboardButton(i);
if(i.isButton()&&i.customId.startsWith("giveaway:"))return giveawayFeature.handleButton(i);
if(i.customId?.startsWith?.("ownerdelete:"))return commandHandlers[0](i,"delete");
 if(!i.isChatInputCommand())return;const n=i.commandName;
if(n==="mcactivity"){
 const sub=i.options.getSubcommand(),guildId=i.guild.id;
 if(sub==="setup"){
  const host=i.options.getString("host")?.trim(),name=i.options.getString("name")?.trim(),port=i.options.getInteger("port")||25565;
  if(!host||!/^[a-zA-Z0-9.-]+$/.test(host))return i.reply({content:"Enter a valid Minecraft server hostname or IP address.",flags:MessageFlags.Ephemeral});
  if(!name)return i.reply({content:"Please provide a server name for the activity panel.",flags:MessageFlags.Ephemeral});
  await i.deferReply({flags:MessageFlags.Ephemeral});
  try{
   await fetchMcStatus(host,port);
   minecraftStats.setup(guildId,host,port);
   try{
    await minecraftActivity.setup(i.guild,i.channel,host,port,name);
    return i.editReply({content:"✅ **"+name.replace(/[*_~`|]/g,"").slice(0,80)+"** is now monitored. Player samples are retained for 30 days; the all-time peak is saved from the start of monitoring, independently of the dashboard message."});
   }catch(panelError){
    console.error("[mcactivity] Dashboard creation failed; background monitoring remains enabled:",panelError);
    return i.editReply({content:"✅ Background monitoring is enabled for **"+host+":"+port+"** and will keep collecting 30-day statistics even without an activity dashboard. I could not post the graph; check channel permissions and try /mcactivity setup again."});
   }
  }catch(error){
   console.error("[mcactivity] Setup failed:",error);
   return i.editReply({content:"Could not start monitoring. Check the host and port, then try again."});
  }
 }
 if(sub==="status"){
  const monitors=minecraftStats.list(guildId);
  if(!monitors.length)return i.reply({content:"No Minecraft servers are being monitored. Use /mcactivity setup to start tracking and create the activity graph.",flags:MessageFlags.Ephemeral});
  const panel=state.mcActivity?.[guildId];
  const lines=monitors.map(monitor=>{
   const history=state.mcServerStats?.[monitor.key]||{};
   const samples=Array.isArray(history.samples)?history.samples:[];
   const avg=samples.length?Math.round(samples.reduce((sum,sample)=>sum+Math.max(0,Number(sample.players)||0),0)/samples.length):0;
   return "• **"+monitor.host+":"+monitor.port+"** — "+samples.length+" samples, average "+avg+", all-time peak since tracking started "+(Number(history.peakPlayers)||0);
  });
  return i.reply({content:"**Minecraft Activity Monitoring**\n"+lines.join("\n")+"\n\nHistory retention: **30 days**. Background collection does not depend on the status or activity dashboard message."+(panel?"\nActivity graph: configured in <#"+panel.channelId+">.":"\nActivity graph: no dashboard currently configured."),flags:MessageFlags.Ephemeral});
 }
 if(sub==="disable"){
  const monitors=minecraftStats.list(guildId);
  for(const monitor of monitors)minecraftStats.disable(guildId,monitor.host,monitor.port);
  const panel=state.mcActivity?.[guildId];
  if(panel){
   const channel=await i.client.channels.fetch(panel.channelId).catch(()=>null);
   if(channel&&panel.messageId){const message=await channel.messages.fetch(panel.messageId).catch(()=>null);if(message)await message.delete().catch(()=>{});}
   delete state.mcActivity[guildId];saveState();
  }
  if(!monitors.length&&!panel)return i.reply({content:"No Minecraft activity monitor is configured.",flags:MessageFlags.Ephemeral});
  return i.reply({content:"Minecraft activity monitoring has been disabled and its dashboard removed. Saved historical samples remain available in storage.",flags:MessageFlags.Ephemeral});
 }
}

if(n==="ping"&&!isBotOwner(i.user))return i.reply({content:"🔒 `/ping` is restricted to the NOTKING bot owner.",flags:MessageFlags.Ephemeral});
if(n!=="commandchannel"&&!isBotOwner(i.user)&&i.guild.ownerId!==i.user.id&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){
 const rules=getCfg(i.guild.id).commandChannelRules||{};
 const restrictedChannelId=i.channel?.isThread?.()?(i.channel.parentId||i.channelId):i.channelId;
 const allowed=rules[restrictedChannelId];
 if(Array.isArray(allowed)&&!allowed.includes(n))return i.reply({content:"⛔ This channel only allows these commands: "+allowed.map(x=>"`/"+x+"`").join(", ")+".",flags:MessageFlags.Ephemeral});
}
const moderationCommandNames=new Set(["kick","ban","timeout","warn","warnings","unwarn","purge","temprole","nick","slowmode"]);if(moderationCommandNames.has(n)){const allowedRoles=getCfg(i.guild.id).moderationRoles||[];const memberRoleCache=i.member?.roles?.cache;const hasAllowedRole=allowedRoles.some(id=>memberRoleCache?.has?.(id)||(Array.isArray(i.member?.roles)&&i.member.roles.includes(id)));const isServerOwner=i.user.id===i.guild.ownerId;if(!isBotOwner(i.user)&&!isServerOwner&&!hasAllowedRole)return i.reply({content:allowedRoles.length?"⛔ You need one of the server’s selected moderation roles to use this command.":"⛔ No moderation roles have been selected. Ask the server owner to configure `/modroles`. ",flags:MessageFlags.Ephemeral});}
if(await runIsolated("game commands",handleGameCommand,i,n))return;
for(const commandHandler of commandHandlers){if(await runIsolated("slash command",commandHandler,i,n))return;}
}catch(e){console.error("Interaction error:",e);const r={content:"That action failed. Check bot permissions, configuration and FadeHost console.",flags:replyFlags(i.guild?.id)};if(i.deferred)await i.editReply(r).catch(()=>{});else if(i.replied)await i.followUp(r).catch(()=>{});else if(i.isRepliable())await i.reply(r).catch(()=>{});}}
}

module.exports={createInteractionHandler};
