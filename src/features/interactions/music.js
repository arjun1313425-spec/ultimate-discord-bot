"use strict";
function createMusicInteractionHandler(deps){
 const {ActionRowBuilder,MessageFlags,ModalBuilder,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,musicDuration,musicEmbed,musicSessions,refreshMusicPanel,shoukaku,startMusicTrack}=deps;
 return async function handleMusicInteraction(i){
  if(!i.guild)return false;
  if(i.isStringSelectMenu()&&i.customId==="musicfilter:select"){
   const session=musicSessions.get(i.guild.id);if(!session?.player)return i.reply({content:"There is no active music player.",flags:MessageFlags.Ephemeral});if(i.member?.voice?.channelId!==session.voiceChannelId)return i.reply({content:"Join NOTKING's music voice channel first.",flags:MessageFlags.Ephemeral});
   const preset=i.values[0];let filters={};
   if(preset==="bassboost")filters.equalizer=Array.from({length:15},(_,band)=>({band,gain:band<5?0.18:band<10?0.1:0.02}));
   if(preset==="nightcore")filters.timescale={speed:1.2,pitch:1.2,rate:1};
   if(preset==="vaporwave")filters.timescale={speed:0.85,pitch:0.85,rate:1};
   if(preset==="8d")filters.rotation={rotationHz:0.2};
   if(preset==="karaoke")filters.karaoke={level:1.0,monoLevel:1.0,filterBand:220.0,filterWidth:100.0};
   try{await session.player.setFilters(filters);session.filterPreset=preset;return i.update({content:"🎚️ Applied **"+preset+"**.",components:[]});}
   catch(e){console.error("Music panel filter failed:",e);return i.update({content:"Could not apply that filter: "+e.message,components:[]});}
  }
  if(i.isModalSubmit()&&i.customId==="musicvolume:modal"){
   const session=musicSessions.get(i.guild.id);if(!session?.player)return i.reply({content:"There is no active music player.",flags:MessageFlags.Ephemeral});if(i.member?.voice?.channelId!==session.voiceChannelId)return i.reply({content:"Join NOTKING's music voice channel first.",flags:MessageFlags.Ephemeral});
   const raw=i.fields.getTextInputValue("percent").trim(),volume=Number(raw);if(!/^\d{1,3}$/.test(raw)||!Number.isInteger(volume)||volume<0||volume>100)return i.reply({content:"Enter a whole number from 0 to 100.",flags:MessageFlags.Ephemeral});
   try{if(typeof session.player.setGlobalVolume==="function")await session.player.setGlobalVolume(volume);else if(typeof session.player.setVolume==="function")await session.player.setVolume(volume);else throw new Error("Volume control is unavailable.");session.volume=volume;return i.reply({content:"🔊 Volume set to **"+volume+"%**.",flags:MessageFlags.Ephemeral});}
   catch(e){console.error("Music panel volume failed:",e);return i.reply({content:"Could not change volume: "+e.message,flags:MessageFlags.Ephemeral});}
  }
  if(i.isButton()&&i.customId.startsWith("music:")){
   const session=musicSessions.get(i.guild.id);if(!session)return i.reply({content:"This music session has ended. Use /play to start again.",flags:MessageFlags.Ephemeral});
   if(i.member?.voice?.channelId!==session.voiceChannelId)return i.reply({content:"Join NOTKING's voice channel to use the music controls.",flags:MessageFlags.Ephemeral});
   const action=i.customId.slice(6);
   if(action==="filter"){const menu=new StringSelectMenuBuilder().setCustomId("musicfilter:select").setPlaceholder("Choose an audio filter").addOptions([{label:"Off",value:"off",description:"Clear active audio filters"},{label:"Bass Boost",value:"bassboost"},{label:"Nightcore",value:"nightcore"},{label:"Vaporwave",value:"vaporwave"},{label:"8D Audio",value:"8d"},{label:"Karaoke",value:"karaoke"}]);return i.reply({content:"🎚️ Choose a filter for the current track:",components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});}
   if(action==="volume"){const modal=new ModalBuilder().setCustomId("musicvolume:modal").setTitle("Set Music Volume").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("percent").setLabel("Volume percentage (0–100)").setStyle(TextInputStyle.Short).setMinLength(1).setMaxLength(3).setPlaceholder("75").setRequired(true)));return i.showModal(modal);}
   if(action==="queue"){const lines=[];if(session.current)lines.push("**Now:** ["+session.current.title+"]("+session.current.url+")");session.queue.forEach((t,index)=>lines.push("**"+(index+1)+".** ["+t.title+"]("+t.url+") — "+musicDuration(t.duration)));return i.reply({embeds:[musicEmbed("📜 Music Queue",lines.join("\n")||"The queue is empty.")],flags:MessageFlags.Ephemeral});}
   await i.deferUpdate();
   if(action==="pause"){if(session.current)await session.player.setPaused(!session.player.paused);}
   else if(action==="skip"){if(session.current){session.skipCurrent=true;await session.player.stopTrack();}}
   else if(action==="stop"){session.queue=[];session.current=null;session.loading=false;session.playbackState="stopped";await session.player.stopTrack().catch(()=>{});await refreshMusicPanel(session);if(!session.persistent){musicSessions.delete(i.guild.id);await shoukaku.leaveVoiceChannel(i.guild.id).catch(()=>{});}}
   else if(action==="loop"){session.loopMode=session.loopMode==="off"?"track":session.loopMode==="track"?"queue":"off";}
   else if(action==="replay"){if(session.current){try{await startMusicTrack(session,0);}catch(e){session.loading=false;console.error("Replay failed:",e);}}}
   else if(action==="previous"){if(session.history?.length){if(session.current)session.queue.unshift(session.current);session.current=session.history.pop();try{await startMusicTrack(session,0);}catch(e){session.loading=false;console.error("Previous track failed:",e);}}else return i.followUp({content:"There is no previous track in this session yet.",flags:MessageFlags.Ephemeral});}
   else if(action==="back"||action==="forward"){
    if(!session.current)return refreshMusicPanel(session);
    const elapsed=Math.max(0,Number(session.player.position||0)/1000);
    const target=action==="back"?Math.max(0,elapsed-10):(session.current.duration?Math.min(session.current.duration-1,elapsed+10):elapsed+10);
    try{await session.player.seekTo(Math.floor(target*1000));session.seekOffset=target;session.startedAt=Date.now();}
    catch(e){console.error("Lavalink seek failed:",e);return i.followUp({content:"This track could not seek on the Lavalink node.",flags:MessageFlags.Ephemeral});}
   }
   await refreshMusicPanel(session);return;
  }
  return false;
 };
}
module.exports={createMusicInteractionHandler};
