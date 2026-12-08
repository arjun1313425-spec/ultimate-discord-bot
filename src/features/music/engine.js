function createMusicEngine({musicSessions,shoukaku,isLavalinkReady,musicPanelPayload,EmbedBuilder,PURPLE,client,getCfg,setCfg,PermissionFlagsBits}) {
  function musicEmbed(title,description){return new EmbedBuilder().setColor(PURPLE).setTitle(title).setDescription(description).setFooter({text:"NOTKING Music"}).setTimestamp();}
  async function resolveMusicTrack(query,requesterId){
   if(!isLavalinkReady())throw new Error("The Lavalink node is not connected yet.");
   const node=shoukaku.getIdealNode();if(!node)throw new Error("No available Lavalink node.");
   const isUrl=/^https?:\/\//i.test(query);
   const identifiers=isUrl?[query]:["ytsearch:"+query,"ytmsearch:"+query,"scsearch:"+query];
   for(const identifier of identifiers){
    try{
     const result=await node.rest.resolve(identifier);
     const tracks=Array.isArray(result?.data)?result.data:Array.isArray(result?.data?.tracks)?result.data.tracks:result?.data?.encoded?[result.data]:Array.isArray(result?.tracks)?result.tracks:[];
     console.log("[music] Resolve",identifier.startsWith("http")?"direct URL":identifier.split(":")[0],"loadType:",result?.loadType||"unknown","tracks:",tracks.length);
     const found=tracks.find(track=>track?.encoded);
     if(!found)continue;
     const info=found.info||{};
     return {encoded:found.encoded,title:info.title||"Unknown title",url:info.uri||query,duration:info.isStream?0:Math.floor((info.length||0)/1000),requesterId,thumbnail:info.artworkUrl||null};
    }catch(error){
     console.warn("[music] Source lookup failed for",identifier.startsWith("http")?"direct URL":identifier.split(":")[0],"-",error.message);
    }
   }
   return null;
  }
  
  async function createMusicPanel(session,track){
   if(!session?.textChannel?.isTextBased())return null;
   const message=await session.textChannel.send(musicPanelPayload(session,track)).catch(error=>{console.error("[music] Player panel send failed:",error.message);return null;});
   if(message){
    session.panelMessages ||= [];
    session.panelMessages.push({message,track});
    if(session.panelMessages.length>30)session.panelMessages.shift();
    session.panelMessage=message;
   }
   return message;
  }
  async function refreshMusicPanel(session){
   if(!session?.textChannel?.isTextBased())return;
   await Promise.all((session.panelMessages||[]).map(async entry=>{
    if(!entry?.message?.edit)return;
    try{await entry.message.edit(musicPanelPayload(session,entry.track));}
    catch(error){console.warn("[music] A player panel could not be refreshed:",error.message);}
   }));
  }
  async function startMusicTrack(session,seekSeconds=0){
   const track=session.current;if(!track?.encoded)throw new Error("This queued track has no Lavalink track data.");
   session.loading=true;
   await session.player.playTrack({track:{encoded:track.encoded},position:Math.max(0,Math.floor(seekSeconds*1000))});
   session.seekOffset=seekSeconds;session.startedAt=Date.now();session.loading=false;
   await refreshMusicPanel(session);
  }
  async function musicPlayNext(guildId){
   const session=musicSessions.get(guildId);if(!session||session.loading||session.stopping)return;
   const track=session.queue.shift();
   if(!track){
    session.current=null;
    if(!session.persistent){musicSessions.delete(guildId);await shoukaku.leaveVoiceChannel(guildId).catch(()=>{});}
    else await refreshMusicPanel(session);
    return;
   }
   session.current=track;session.loading=true;
   try{await startMusicTrack(session,0);}
   catch(error){console.error("Lavalink track start failed:",error);session.current=null;session.loading=false;if(session.textChannel?.isTextBased())await session.textChannel.send({content:"Unable to play **"+track.title+"** on the Lavalink node. Skipping to the next song."}).catch(()=>{});return musicPlayNext(guildId);}
  }
  async function musicHandleTrackEnd(guildId,event){
   const session=musicSessions.get(guildId);if(!session||session.loading||session.stopping||!session.current)return;
   if(event?.reason==="replaced")return;
   if(session.loopMode==="track"&&!session.skipCurrent){try{return await startMusicTrack(session,0);}catch(e){console.error("Lavalink track repeat failed:",e);}}
   if(session.history)session.history.push(session.current);
   session.history=(session.history||[]).slice(-20);
   if(session.loopMode==="queue"&&!session.skipCurrent)session.queue.push(session.current);
   session.skipCurrent=false;session.current=null;session.loading=false;
   await musicPlayNext(guildId);
  }
  async function musicHandleTrackError(session,error){
   if(!session||session.loading||session.stopping||!session.current)return;
   console.error("Lavalink playback error:",error);
   const failed=session.current;session.current=null;session.loading=false;session.skipCurrent=false;
   if(session.textChannel?.isTextBased())await session.textChannel.send({content:"Could not play **"+failed.title+"**. Moving to the next track."}).catch(()=>{});
   await musicPlayNext(session.guildId);
  }
  function musicSessionFor(guildId){return musicSessions.get(guildId)||null;}
  async function createMusicSession(guild,channel,persistent=false){
   if(!isLavalinkReady()||!shoukaku.getIdealNode())throw new Error("Lavalink is not connected yet. Please try again in a few seconds.");
   const old=musicSessions.get(guild.id);
   if(old&&old.voiceChannelId===channel.id&&shoukaku.players.has(guild.id)){old.persistent=old.persistent||persistent;return old;}
   if(old){old.stopping=true;old.queue=[];old.current=null;musicSessions.delete(guild.id);await shoukaku.leaveVoiceChannel(guild.id).catch(()=>{});}
   else if(shoukaku.players.has(guild.id))await shoukaku.leaveVoiceChannel(guild.id).catch(()=>{});
   const me=guild.members.me||await guild.members.fetchMe();const perms=channel.permissionsFor(me);
   if(!perms?.has(PermissionFlagsBits.Connect)||!perms?.has(PermissionFlagsBits.Speak))throw new Error("NOTKING needs Connect and Speak permissions.");
   const player=await shoukaku.joinVoiceChannel({guildId:guild.id,channelId:channel.id,shardId:guild.shardId??0,deaf:true,mute:false});
   const session={guildId:guild.id,player,queue:[],current:null,loading:false,voiceChannelId:channel.id,textChannel:null,persistent,loopMode:"off",history:[],skipCurrent:false,seekOffset:0,startedAt:0};
   musicSessions.set(guild.id,session);
   player.on("end",event=>musicHandleTrackEnd(guild.id,event).catch(e=>console.error("Lavalink queue advance failed:",e)));
   player.on("exception",event=>musicHandleTrackError(session,event).catch(e=>console.error("Lavalink exception handler failed:",e)));
   player.on("stuck",event=>musicHandleTrackError(session,event).catch(e=>console.error("Lavalink stuck-track handler failed:",e)));
   player.on("closed",event=>{console.warn("Lavalink voice connection closed in "+guild.name+":",event);if(musicSessions.get(guild.id)===session){musicSessions.delete(guild.id);if(session.persistent)console.warn("24/7 connection will be restored by the maintenance check.");}});
   return session;
  }
  async function maintain247Connections(){
   for(const guild of client.guilds.cache.values()){
    const cfg=getCfg(guild.id),channelId=cfg.music247Channel;if(!channelId)continue;
    const premium=cfg.premium;
    if(!(premium?.active&&(premium.expiresAt==null||premium.expiresAt>Date.now()))){
     setCfg(guild.id,"music247Channel",null);
     const expiredSession=musicSessions.get(guild.id);
     if(expiredSession){expiredSession.queue=[];expiredSession.current=null;expiredSession.loading=false;expiredSession.stopping=true;musicSessions.delete(guild.id);await expiredSession.player.stopTrack().catch(()=>{});}
     await shoukaku.leaveVoiceChannel(guild.id).catch(()=>{});
     console.log("24/7 mode disabled because premium expired in "+guild.name);
     continue;
    }
    try{
     const channel=await guild.channels.fetch(channelId).catch(()=>null);
     if(!channel?.isVoiceBased?.()){console.warn("Saved 24/7 music channel is missing in "+guild.name);continue;}
     const session=musicSessions.get(guild.id);
     if(session&&session.voiceChannelId===channel.id&&shoukaku.players.has(guild.id)){session.persistent=true;continue;}
     if(shoukaku.players.has(guild.id))await shoukaku.leaveVoiceChannel(guild.id).catch(()=>{});
     if(session)musicSessions.delete(guild.id);
     const restored=await createMusicSession(guild,channel,true);
     console.log("24/7 Lavalink connection restored in "+guild.name);
     if(restored)restored.persistent=true;
    }catch(error){console.error("24/7 Lavalink reconnect failed in "+guild.name+":",error.message);}
   }
  }
  return {musicEmbed,resolveMusicTrack,createMusicPanel,refreshMusicPanel,startMusicTrack,musicPlayNext,musicHandleTrackEnd,musicHandleTrackError,musicSessionFor,createMusicSession,maintain247Connections};
}
module.exports = { createMusicEngine };
