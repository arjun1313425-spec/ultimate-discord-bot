"use strict";
const unavailableFactory=()=>async interaction=>{
 const payload={content:"This feature is temporarily unavailable. Other NOTKING features are still running.",flags:64};
 if(interaction?.isRepliable?.()){
  if(interaction.deferred)await interaction.editReply(payload).catch(()=>{});
  else if(interaction.replied)await interaction.followUp(payload).catch(()=>{});
  else await interaction.reply(payload).catch(()=>{});
 }
 return true;
};
const {createTicketApplicationHandler}=loadFeatureModule("interactions/ticketsApplications",()=>require("../features/interactions/ticketsApplications"),{createTicketApplicationHandler:()=>async()=>false});
const {createMinecraftInteractionHandler}=loadFeatureModule("interactions/minecraft",()=>require("../features/interactions/minecraft"),{createMinecraftInteractionHandler:()=>async()=>false});
const {createSetupInteractionHandler}=loadFeatureModule("interactions/setup",()=>require("../features/interactions/setup"),{createSetupInteractionHandler:()=>async()=>false});
const {createSetupSelectorHandler}=loadFeatureModule("interactions/setupSelectors",()=>require("../features/interactions/setupSelectors"),{createSetupSelectorHandler:()=>async()=>false});
const {createMusicInteractionHandler}=loadFeatureModule("interactions/music",()=>require("../features/interactions/music"),{createMusicInteractionHandler:()=>async()=>false});
const {createGameCommandHandler,createGameComponentHandler}=loadFeatureModule("interactions/games",()=>require("../features/interactions/games"),{createGameCommandHandler:()=>async()=>false,createGameComponentHandler:()=>async()=>false});
const {createPollSuggestionHandler}=loadFeatureModule("interactions/pollsSuggestions",()=>require("../features/interactions/pollsSuggestions"),{createPollSuggestionHandler:()=>async()=>false});
const {createAssetCopyInteractionHandler}=loadFeatureModule("interactions/assetCopy",()=>require("../features/interactions/assetCopy"),{createAssetCopyInteractionHandler:()=>async()=>false});
const {createHelpNavigationHandler}=loadFeatureModule("interactions/helpNavigation",()=>require("../features/interactions/helpNavigation"),{createHelpNavigationHandler:()=>async()=>false});
const {loadFeatureModule,createFeatureRunner}=require("../core/isolation");
const {createOwnerCommandHandler}=loadFeatureModule("commands/owner",()=>require("../features/commands/owner"),{createOwnerCommandHandler:()=>async()=>false});
const {createMusicCommandHandler}=loadFeatureModule("commands/music",()=>require("../features/commands/music"),{createMusicCommandHandler:()=>async()=>false});
const {createAssetCopyCommandHandler}=loadFeatureModule("commands/assetCopy",()=>require("../features/commands/assetCopy"),{createAssetCopyCommandHandler:()=>async()=>false});
const {createServerConfigCommandHandler}=loadFeatureModule("commands/serverConfig",()=>require("../features/commands/serverConfig"),{createServerConfigCommandHandler:()=>async()=>false});
const {createCommunityCommandHandler}=loadFeatureModule("commands/community",()=>require("../features/commands/community"),{createCommunityCommandHandler:()=>async()=>false});
const {createModerationCommandHandler}=loadFeatureModule("commands/moderation",()=>require("../features/commands/moderation"),{createModerationCommandHandler:()=>async()=>false});
const {createCommunityAdminCommandHandler}=loadFeatureModule("commands/communityAdmin",()=>require("../features/commands/communityAdmin"),{createCommunityAdminCommandHandler:()=>async()=>false});
const {createTicketsCommandHandler}=loadFeatureModule("commands/tickets",()=>require("../features/commands/tickets"),{createTicketsCommandHandler:()=>async()=>false});
const {createInformationCommandHandler}=loadFeatureModule("commands/information",()=>require("../features/commands/information"),{createInformationCommandHandler:()=>async()=>false});
const {createModerationAdminCommandHandler}=loadFeatureModule("commands/moderationAdmin",()=>require("../features/commands/moderationAdmin"),{createModerationAdminCommandHandler:()=>async()=>false});

function createInteractionHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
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
 const commandHandlers=[createOwnerCommandHandler(deps),createMusicCommandHandler(deps),createAssetCopyCommandHandler(deps),createServerConfigCommandHandler(deps),createCommunityCommandHandler(deps),createModerationCommandHandler(deps),createCommunityAdminCommandHandler(deps),createTicketsCommandHandler(deps),createInformationCommandHandler(deps),createModerationAdminCommandHandler(deps)];
 return async function handleInteraction(i){try{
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
if(await runIsolated("tickets/applications",handleTicketApplicationInteraction,i))return;
if(await runIsolated("minecraft",handleMinecraftInteraction,i))return;
if(await runIsolated("setup",handleSetupInteraction,i))return;
if(await runIsolated("music",handleMusicInteraction,i))return;
if(i.isButton()&&i.customId.startsWith("truthdare:")){const kind=i.customId.slice("truthdare:".length);if(!["truth","dare","random"].includes(kind))return i.reply({content:"That Truth or Dare button is invalid.",flags:MessageFlags.Ephemeral});return i.reply(truthDarePanel(i.guild.id,i.user,kind));}
if(i.isButton()&&i.customId==="coinflip:again")return i.reply(coinflipPanel(i.guild.id,i.user));
if(i.isButton()&&i.customId==="dice:again")return i.reply(dicePanel(i.guild.id,i.user));
if(await runIsolated("game components",handleGameComponentInteraction,i))return;
if(await runIsolated("asset copy",handleAssetCopyInteraction,i))return;
 if(await runIsolated("help navigation",handleHelpNavigation,i))return;

if(await runIsolated("setup selectors",handleSetupSelectorInteraction,i))return;
if(i.isButton()){
  if(i.customId==="setup:publishTicket"||i.customId==="setup:publishApplication"){if(!staff(i.member,i.guild?.id,i.guild?.ownerId))return i.reply({content:"Only server staff can publish setup panels.",flags:MessageFlags.Ephemeral});if(i.customId==="setup:publishTicket")await i.channel.send(panel(i.guild.id));else await i.channel.send(appPanel(i.guild.id));return i.reply({content:i.customId==="setup:publishTicket"?"Ticket panel published in this channel.":"Application panel published in this channel.",flags:MessageFlags.Ephemeral});}

 if(await runIsolated("polls/suggestions",handlePollSuggestionInteraction,i))return;




 
}
if(!i.isChatInputCommand())return;const n=i.commandName;
if(n==="ping"&&!isBotOwner(i.user))return i.reply({content:"🔒 `/ping` is restricted to the NOTKING bot owner.",flags:MessageFlags.Ephemeral});
if(n!=="commandchannel"&&!isBotOwner(i.user)&&i.guild.ownerId!==i.user.id&&!i.memberPermissions?.has(PermissionFlagsBits.Administrator)){
 const rules=getCfg(i.guild.id).commandChannelRules||{};
 const restrictedChannelId=i.channel?.isThread?.()?(i.channel.parentId||i.channelId):i.channelId;
 const allowed=rules[restrictedChannelId];
 if(Array.isArray(allowed)&&!allowed.includes(n))return i.reply({content:"⛔ This channel only allows these commands: "+allowed.map(x=>"`/"+x+"`").join(", ")+".",flags:MessageFlags.Ephemeral});
}
if(await runIsolated("game commands",handleGameCommand,i,n))return;
for(const commandHandler of commandHandlers){if(await runIsolated("slash command",commandHandler,i,n))return;}
}catch(e){console.error("Interaction error:",e);const r={content:"That action failed. Check bot permissions, configuration and FadeHost console.",flags:replyFlags(i.guild?.id)};if(i.deferred)await i.editReply(r).catch(()=>{});else if(i.replied)await i.followUp(r).catch(()=>{});else if(i.isRepliable())await i.reply(r).catch(()=>{});}}
}

module.exports={createInteractionHandler};
