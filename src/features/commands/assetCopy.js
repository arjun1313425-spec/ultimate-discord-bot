"use strict";
function createAssetCopyCommandHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
 const commandNames=new Set(["steal"]);
 return async function handleAssetCopyCommand(i,n){
  if(!commandNames.has(n))return false;
  await (async()=>{
   if(n==="steal"){
     const source=i.guild;
     await i.deferReply({flags:MessageFlags.Ephemeral});
     try{
      const emojis=await source.emojis.fetch(),stickers=await source.stickers.fetch();
      const destinations=[...client.guilds.cache.values()].slice(0,25).map(g=>({id:g.id,name:g.name}));
      const entry={sourceId:source.id,sourceName:source.name,emojis:[...emojis.values()].map(e=>({id:e.id,name:e.name,animated:e.animated,url:e.imageURL({extension:e.animated?"gif":"png",size:1024})})),stickers:[...stickers.values()].map(st=>({id:st.id,name:st.name,format:st.format?.toString?.()||"sticker",url:st.url,tags:st.tags})),destinations, destinationId:null,selectedEmojis:[],selectedStickers:[],emojiPage:0,stickerPage:0};
      if(!entry.emojis.length&&!entry.stickers.length)return i.editReply("This server has no custom emojis or stickers available to copy.");
      if(!destinations.length)return i.editReply("NOTKING is not installed in any destination server.");
      const msg=await i.editReply(stealPanelPayload(entry));
      stealPanels.set(msg.id,entry);
      return;
     }catch(e){console.error("Steal panel creation failed:",e);return i.editReply("I couldn't load this server's emojis and stickers. Check NOTKING's View Channels and expression access, then try again.");}
    }
  })();
  return true;
 };
}
module.exports={createAssetCopyCommandHandler};
