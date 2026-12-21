"use strict";
function buildPollEmbed(EmbedBuilder,PURPLE,p){const votes=Object.values(p.votes||{}),total=votes.length;const lines=p.options.map((option,index)=>{const count=votes.filter(v=>v===index).length,percent=total?Math.round(count/total*100):0,bar="█".repeat(Math.round(percent/10))+"░".repeat(10-Math.round(percent/10));return "**"+(index+1)+". "+option+"**\n`"+bar+"` **"+percent+"%** · "+count+" vote"+(count===1?"":"s");});return new EmbedBuilder().setColor(PURPLE).setAuthor({name:"NOTKING • COMMUNITY"}).setTitle("📊 Community Poll").setDescription("**"+p.question+"**\n\n"+lines.join("\n\n")).addFields({name:"TOTAL VOTES",value:String(total),inline:true},{name:"CREATED BY",value:"<@"+p.createdBy+">",inline:true}).setFooter({text:"Select an option to vote • You can change your vote"}).setTimestamp(p.createdAt?new Date(p.createdAt):new Date());}
function createCommunityCommandHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,minecraftActivity,minecraftStats,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
 const commandNames=new Set(["filters","volume","poll","mcstatus","mcmonitor","mcactivity","invites","invitesleaderboard","slowmode"]);
 return async function handleCommunityCommand(i,n){if(!commandNames.has(n))return false;await (async()=>{
if(n==="filters"||n==="volume"){const session=musicSessionFor(i.guild.id);if(!session?.player)return i.reply({content:"There is no active music player in this server.",flags:MessageFlags.Ephemeral});if(i.member?.voice?.channelId!==session.voiceChannelId)return i.reply({content:"Join NOTKING’s music voice channel to change audio settings.",flags:MessageFlags.Ephemeral});try{if(n==="volume"){const volume=i.options.getInteger("percent");if(typeof session.player.setGlobalVolume==="function")await session.player.setGlobalVolume(volume);else if(typeof session.player.setVolume==="function")await session.player.setVolume(volume);else throw new Error("Volume control is unavailable on this Lavalink node.");session.volume=volume;return i.reply({content:"🔊 Volume set to **"+volume+"%**.",flags:replyFlags(i.guild.id)});}const preset=i.options.getString("preset");let filters={};if(preset==="bassboost")filters.equalizer=Array.from({length:15},(_,band)=>({band,gain:band<5?0.18:band<10?0.1:0.02}));if(preset==="nightcore")filters.timescale={speed:1.2,pitch:1.2,rate:1};if(preset==="vaporwave")filters.timescale={speed:0.85,pitch:0.85,rate:1};if(typeof session.player.setFilters!=="function")throw new Error("Audio filters are unavailable on this Lavalink player.");await session.player.setFilters(filters);session.filterPreset=preset;return i.reply({content:"🎚️ Filter set to **"+preset+"**.",flags:replyFlags(i.guild.id)});}catch(e){console.error("Music settings failed:",e);return i.reply({content:"Could not apply that setting: "+e.message,flags:MessageFlags.Ephemeral});}}
if(n==="poll"){const opts=[1,2,3,4,5].map(k=>i.options.getString("option"+k)).filter(Boolean),id=Date.now().toString(36),p={guildId:i.guild.id,question:i.options.getString("question"),options:opts,votes:{},createdBy:i.user.id,createdAt:Date.now()};state["poll_"+id]=p;const rows=[new ActionRowBuilder().addComponents(opts.map((x,k)=>new ButtonBuilder().setCustomId("poll:"+id+":"+k).setLabel((k+1)+". "+x.slice(0,55)).setStyle(ButtonStyle.Primary)))];const embed=buildPollEmbed(EmbedBuilder,PURPLE,p);const msg=await i.channel.send({embeds:[embed],components:rows});p.messageId=msg.id;saveState();return i.reply({content:"✅ Poll dashboard posted in "+i.channel+".",flags:MessageFlags.Ephemeral});}
if(n==="mcstatus"){const host=i.options.getString("host").trim(),port=i.options.getInteger("port")||25565;if(!/^[a-zA-Z0-9.-]+$/.test(host))return i.reply({content:"Enter a valid Minecraft server hostname or IP address.",flags:MessageFlags.Ephemeral});await i.deferReply();try{const result=await fetchMcStatus(host,port),reply=await i.editReply(mcPanelPayload(host,port,result,state.globalCustomization?.panels?.minecraft||{}));state.mcPanels[reply.id]={guildId:i.guild.id,channelId:i.channelId,host,port};saveState();return;}catch(e){console.error("Minecraft status panel creation failed:",e);return i.editReply({content:"Could not check that server. Verify the address and try again."});}}
if(n==="mcmonitor"){
 if(!staff(i.member,i.guild.id,i.guild.ownerId)&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"You need Manage Server or a configured staff role to manage Minecraft monitoring.",flags:MessageFlags.Ephemeral});
 const sub=i.options.getSubcommand();
 if(sub==="status"){
  const entries=minecraftStats.list(i.guild.id);
  const content=entries.length?"**Configured Minecraft monitors**\n"+entries.map(entry=>"• `"+entry.host+(entry.port===25565?"":":"+entry.port)+"`").join("\n"):"No Minecraft monitors configured. Run `/mcmonitor setup` to start tracking."; 
  return i.reply({content,flags:MessageFlags.Ephemeral});
 }
 const host=i.options.getString("host",true).trim(),port=i.options.getInteger("port")||25565;
 if(!/^[a-zA-Z0-9.-]+$/.test(host))return i.reply({content:"Enter a valid Minecraft server hostname or IP address.",flags:MessageFlags.Ephemeral});
 if(sub==="setup"){
  minecraftStats.setup(i.guild.id,host,port);
  return i.reply({content:"📊 Continuous Minecraft statistics tracking enabled for **"+host+(port===25565?"":":"+port)+"**. Samples are collected in the background every minute, independently of status-panel messages. Run `/mcmonitor status` to view configured monitors or `/mcmonitor disable` to stop tracking.",flags:MessageFlags.Ephemeral});
 }
 const removed=minecraftStats.disable(i.guild.id,host,port);
 return i.reply({content:removed?"Minecraft statistics tracking disabled for **"+host+(port===25565?"":":"+port)+"**. Previously collected history is preserved.":"That server was not configured for monitoring in this server.",flags:MessageFlags.Ephemeral});
}
if(n==="mcactivity"){
 const sub=i.options.getSubcommand();
 if(!staff(i.member,i.guild.id,i.guild.ownerId)&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"You need Manage Server or a configured staff role to manage Minecraft activity monitoring.",flags:MessageFlags.Ephemeral});
 const current=state.mcActivity?.[i.guild.id];
 if(sub==="status")return i.reply({content:current?"📊 Minecraft activity monitoring is enabled for **"+current.host+(current.port===25565?"":":"+current.port)+"** in <#"+current.channelId+">. Saved samples: **"+(current.history||[]).length+"**.":"Minecraft activity monitoring is not configured. Run /mcactivity setup to start it.",flags:replyFlags(i.guild.id)});
 if(sub==="disable"){
  if(!current)return i.reply({content:"Minecraft activity monitoring is not configured.",flags:MessageFlags.Ephemeral});
  const channel=await client.channels.fetch(current.channelId).catch(()=>null);
  const message=channel?.isTextBased()?await channel.messages.fetch(current.messageId).catch(()=>null):null;
  if(message)await message.delete().catch(()=>{});
  delete state.mcActivity[i.guild.id];saveState();
  return i.reply({content:"Minecraft activity monitoring has been disabled and its dashboard removed.",flags:replyFlags(i.guild.id)});
 }
 const host=i.options.getString("host",true).trim(),port=i.options.getInteger("port")||25565;
 if(!/^[a-zA-Z0-9.-]+$/.test(host))return i.reply({content:"Enter a valid Minecraft Java server hostname or IP address.",flags:MessageFlags.Ephemeral});
 await i.deferReply({flags:replyFlags(i.guild.id)});
 try{
  await minecraftActivity.setup(i.guild,i.channel,host,port);
  if(current){const oldChannel=await client.channels.fetch(current.channelId).catch(()=>null),oldMessage=oldChannel?.isTextBased()?await oldChannel.messages.fetch(current.messageId).catch(()=>null):null;if(oldMessage)await oldMessage.delete().catch(()=>{});}
  return i.editReply("📊 Minecraft activity monitoring started in this channel for **"+host+(port===25565?"":":"+port)+"**. The graph shows a rolling 5-day history, with samples collected every minute.");
 }catch(error){console.error("[mcactivity] Setup failed:",error);return i.editReply("Could not start Minecraft activity monitoring. Check the server address and make sure NOTKING can send messages and embeds here.");}
}
if(n==="invites"){const u=i.options.getUser("member")||i.user;const count=state.invites[xpKey(i.guild.id,u.id)]||0;return i.reply({embeds:[premiumEmbed(i.guild.id,"INVITE INSIGHTS",u+" has **"+count+"** tracked invite(s) in this server.")],flags:replyFlags(i.guild.id)});}
if(n==="invitesleaderboard"){const prefix=i.guild.id+":",rows=Object.entries(state.invites||{}).filter(([key,count])=>key.startsWith(prefix)&&Number.isFinite(count)&&count>0).sort((a,b)=>b[1]-a[1]).slice(0,10),desc=rows.length?rows.map(([key,count],idx)=>"**"+(idx+1)+".** <@"+key.slice(prefix.length)+"> — **"+count+"** invite"+(count===1?"":"s")).join("\n"):"No tracked invites yet. Invite tracking requires NOTKING to have permission to view server invites.";return i.reply({embeds:[premiumEmbed(i.guild.id,"🏆 INVITE LEADERBOARD • TOP 10",desc)],flags:replyFlags(i.guild.id)});}
if(n==="slowmode"){if(!staff(i.member,i.guild?.id,i.guild?.ownerId)&&!i.memberPermissions?.has(PermissionFlagsBits.ManageChannels))return i.reply({content:"You need Manage Channels or a configured staff role.",flags:MessageFlags.Ephemeral});const seconds=i.options.getInteger("seconds");await i.channel.setRateLimitPerUser(seconds,"Slowmode updated by "+i.user.tag);return i.reply({embeds:[premiumEmbed(i.guild.id,"SLOWMODE UPDATED",seconds?"Slowmode is now **"+seconds+" seconds** in this channel.":"Slowmode has been disabled.")]});}
  })();return true;};
}
module.exports={createCommunityCommandHandler};
