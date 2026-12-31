"use strict";
function createMusicCommandHandler(deps){
 const {voiceAi,ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
 const commandNames=new Set(["247","play","skip","stop","pause","resume","nowplaying","queue"]);
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===BOT_OWNER_ID));
 return async function handleMusicCommand(i,n){
  if(!commandNames.has(n))return false;
  if(!i.guild)return i.reply({content:"This command is only available inside a Discord server.",flags:MessageFlags.Ephemeral});
  await (async()=>{
   if(n==="247"){
    const premium=getCfg(i.guild.id).premium;if(!(premium?.active&&(premium.expiresAt==null||premium.expiresAt>Date.now())))return i.reply({content:"💎 24/7 Music requires active NOTKING Premium for this server. Ask the bot owner to activate it with /redeem.",flags:MessageFlags.Ephemeral});
    if(!canConfigure(i))return i.reply({content:"🔒 Only the server owner or NOTKING bot owner can configure 24/7 Music.",flags:MessageFlags.Ephemeral});
    const action=i.options.getString("action",true),selected=i.options.getChannel("channel"),saved=getCfg(i.guild.id).music247Channel;
    if(action==="status")return i.reply({content:saved?"24/7 mode is enabled in <#"+saved+">.":"24/7 mode is disabled. Use /247 with action Enable and select a voice channel.",flags:MessageFlags.Ephemeral});
    if(action==="disable"){setCfg(i.guild.id,"music247Channel",null);const active=musicSessions.get(i.guild.id);if(active){active.queue=[];active.current=null;active.loading=false;active.stopping=true;musicSessions.delete(i.guild.id);await active.player.stopTrack().catch(()=>{});await shoukaku.leaveVoiceChannel(i.guild.id).catch(()=>{});}return i.reply({content:"24/7 mode disabled. NOTKING has left the voice channel.",flags:MessageFlags.Ephemeral});}
    if(!selected||!selected.isVoiceBased?.())return i.reply({content:"Select a voice channel with the channel option to enable 24/7 mode.",flags:MessageFlags.Ephemeral});
    if(voiceAi?.status(i.guild.id)?.active)return i.reply({content:"🎙️ Voice AI is already using this server’s voice connection. Run /voiceai leave before enabling 24/7 Music.",flags:MessageFlags.Ephemeral});
    await i.deferReply({flags:MessageFlags.Ephemeral});
    try{const session=await createMusicSession(i.guild,selected,true);session.textChannel=i.channel;setCfg(i.guild.id,"music247Channel",selected.id);return i.editReply("24/7 mode enabled. NOTKING will stay in <#"+selected.id+">, remain there when the queue is empty, and try to rejoin if disconnected.");}
    catch(error){console.error("24/7 setup failed:",error);const message=error?.code==="LAVALINK_SESSION_NOT_FOUND"?"Lavalink lost its session. This is not a Discord permission issue. Wait 30 seconds for the music node to reconnect, then try /247 again.":/Connect and Speak permissions/i.test(String(error?.message||""))?"NOTKING needs Connect and Speak permissions in that voice channel.":"The music server could not complete the voice connection. Check the FadeHost console and try again shortly.";return i.editReply(message);}
   }
   if(["play","skip","stop","pause","resume","queue","nowplaying"].includes(n)){
    const configuredChannelId=getCfg(i.guild.id).music247Channel;const voice=i.member?.voice?.channel;const session=musicSessionFor(i.guild.id);
    if(n==="play"){
     if(voiceAi?.status(i.guild.id)?.active)return i.reply({content:"🎙️ Voice AI is active in this server. Run /voiceai leave before starting music.",flags:MessageFlags.Ephemeral});
     const targetChannel=configuredChannelId?await i.guild.channels.fetch(configuredChannelId).catch(()=>null):voice;
     if(!targetChannel?.isVoiceBased?.())return i.reply({content:configuredChannelId?"The saved 24/7 voice channel is missing. Reconfigure it with /247.":"Join a voice channel first, then use /play.",flags:MessageFlags.Ephemeral});
     if(!configuredChannelId&&!voice)return i.reply({content:"Join a voice channel first, then use /play.",flags:MessageFlags.Ephemeral});
     if(session&&session.voiceChannelId!==targetChannel.id)return i.reply({content:"NOTKING is already connected to a different voice channel in this server.",flags:MessageFlags.Ephemeral});
     await i.deferReply({flags:MessageFlags.Ephemeral});
     try{
      const query=i.options.getString("song",true).trim();
      const track=await resolveMusicTrack(query,i.user.id);
      if(!track)return i.editReply("No matching track was found by the Lavalink node. Try another song title or supported URL.");
      let active=musicSessions.get(i.guild.id);if(!active)active=await createMusicSession(i.guild,targetChannel,Boolean(configuredChannelId));
      active.textChannel=i.channel;active.queue.push(track);
      const queuedPosition=active.queue.length;
      if(!active.current&&!active.loading)musicPlayNext(i.guild.id).catch(e=>console.error("Lavalink music start error:",e));
      return i.editReply("Added **"+track.title+"** to the music queue. "+(active.current||active.loading?"Queue position: **"+queuedPosition+"**.":"Starting playback now.")+" A new player panel has been created for this request.");
     }catch(error){console.error("Play command failed:",error);const message=error?.code==="LAVALINK_SESSION_NOT_FOUND"?"Lavalink lost its session. Wait 30 seconds for the music node to reconnect, then try /play again.":/Connect and Speak permissions/i.test(String(error?.message||""))?"NOTKING needs Connect and Speak permissions in that voice channel.":"Music could not start because the Lavalink voice connection failed. Check the FadeHost console and try again shortly.";return i.editReply(message);}
    }
    if(!session)return i.reply({content:"There is no music playing or active 24/7 connection. Use /play or /247 to connect.",flags:MessageFlags.Ephemeral});
    if(n!=="queue"&&n!=="nowplaying"&&i.member?.voice?.channelId!==session.voiceChannelId)return i.reply({content:"Join the same voice channel as NOTKING to control music.",flags:MessageFlags.Ephemeral});
    if(n==="skip"){if(!session.current)return i.reply({content:"Nothing is currently playing.",flags:MessageFlags.Ephemeral});session.skipCurrent=true;await session.player.stopTrack();return i.reply({content:"Skipped the current song.",flags:MessageFlags.Ephemeral});}
    if(n==="stop"){session.queue=[];session.current=null;session.loading=false;await session.player.stopTrack().catch(()=>{});if(session.persistent)return i.reply({content:"Music stopped. NOTKING will remain connected because 24/7 mode is enabled.",flags:MessageFlags.Ephemeral});musicSessions.delete(i.guild.id);await shoukaku.leaveVoiceChannel(i.guild.id).catch(()=>{});return i.reply({content:"Music stopped and I left the voice channel.",flags:MessageFlags.Ephemeral});}
    if(n==="pause"){if(!session.current)return i.reply({content:"The music is not playing right now.",flags:MessageFlags.Ephemeral});await session.player.setPaused(true);await refreshMusicPanel(session);return i.reply({content:"Music paused.",flags:MessageFlags.Ephemeral});}
    if(n==="resume"){if(!session.player.paused)return i.reply({content:"The music is not paused.",flags:MessageFlags.Ephemeral});await session.player.setPaused(false);await refreshMusicPanel(session);return i.reply({content:"Music resumed.",flags:MessageFlags.Ephemeral});}
    if(n==="nowplaying"){if(!session.current)return i.reply({content:"Nothing is currently playing.",flags:MessageFlags.Ephemeral});return i.reply({embeds:[musicEmbed("Now Playing","**["+session.current.title+"]("+session.current.url+")**\nRequested by <@"+session.current.requesterId+">\nDuration: **"+musicDuration(session.current.duration)+"**")],flags:MessageFlags.Ephemeral});}
    if(n==="queue"){const lines=[];if(session.current)lines.push("**Now:** ["+session.current.title+"]("+session.current.url+")");session.queue.slice(0,10).forEach((t,index)=>lines.push("**"+(index+1)+".** ["+t.title+"]("+t.url+") — "+musicDuration(t.duration)));if(session.queue.length>10)lines.push("…and "+(session.queue.length-10)+" more.");return i.reply({embeds:[musicEmbed("Music Queue",lines.join("\n")||"The queue is empty.")],flags:MessageFlags.Ephemeral});}
   }
  })();
  return true;
 };
}
module.exports={createMusicCommandHandler};
