"use strict";
function createOwnerCommandHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs}=deps;
 const commandNames=new Set(["commandchannel","create","delete","refresh","nickprotect","playlist","favorite"]);
 const pendingChannelDeletes=new Map();
 const respondOnce=(i,payload)=>i.deferred?i.editReply(payload):i.replied?i.followUp(payload):respondOnce(i,payload);
 async function handleDeleteComponent(i){
  if(!i.customId?.startsWith("ownerdelete:"))return false;
  if(!isBotOwner(i.user))return respondOnce(i,{content:"Only the NOTKING bot owner can use this channel deletion panel.",flags:MessageFlags.Ephemeral});
  const key=i.guild.id+":"+i.user.id,pending=pendingChannelDeletes.get(key);
  if(!pending||Date.now()-pending.createdAt>300000){pendingChannelDeletes.delete(key);return respondOnce(i,{content:"This deletion session expired. Run /delete again.",flags:MessageFlags.Ephemeral});}
  if(i.isChannelSelectMenu()&&i.customId==="ownerdelete:select"){
   pending.channelIds=i.values.slice(0,25);
   return i.update({embeds:[new EmbedBuilder().setColor(PURPLE).setTitle("🗑️ NOTKING • DELETE CHANNELS").setDescription("Selected **"+pending.channelIds.length+"** channel(s).\n\n"+pending.channelIds.map(id=>"<#"+id+">").join("\n")+"\n\nPress **Review deletion** to continue. Nothing has been deleted yet.")],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ownerdelete:review").setLabel("Review deletion").setStyle(ButtonStyle.Danger))]});
  }
  if(i.isButton()&&i.customId==="ownerdelete:review"){
   if(!pending.channelIds?.length)return respondOnce(i,{content:"Select at least one channel first.",flags:MessageFlags.Ephemeral});
   const modal=new ModalBuilder().setCustomId("ownerdelete:confirm").setTitle("Confirm channel deletion");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("confirm").setLabel("Type DELETE to permanently delete channels").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(10)));
   return i.showModal(modal);
  }
  if(i.isModalSubmit()&&i.customId==="ownerdelete:confirm"){
   if(i.fields.getTextInputValue("confirm").trim()!=="DELETE")return respondOnce(i,{content:"Confirmation did not match. Nothing was deleted. Run /delete to try again.",flags:MessageFlags.Ephemeral});
   const me=i.guild.members.me||await i.guild.members.fetchMe().catch(()=>null);
   if(!me?.permissions.has(PermissionFlagsBits.ManageChannels))return respondOnce(i,{content:"I need Manage Channels permission to delete channels.",flags:MessageFlags.Ephemeral});
   await i.deferReply({flags:MessageFlags.Ephemeral});
   const ids=[...pending.channelIds];let deleted=0;const failed=[];
   for(const id of ids){
    const channel=await i.guild.channels.fetch(id).catch(()=>null);
    if(!channel||channel.guildId!==i.guild.id){failed.push(id+" (not found)");continue;}
    try{await channel.delete("Channel deletion requested by NOTKING bot owner");deleted++;}
    catch(error){failed.push((channel.name||id)+" ("+String(error.message||error).slice(0,120)+")");}
   }
   pendingChannelDeletes.delete(key);
   return i.editReply({embeds:[new EmbedBuilder().setColor(failed.length?0xE6A23C:0x2ECC71).setTitle("🗑️ Channel deletion complete").setDescription("Deleted: **"+deleted+"**\nFailed or unavailable: **"+failed.length+"**"+(failed.length?"\n\n"+failed.slice(0,10).join("\n"):"")).setFooter({text:"NOTKING • Owner tools"}).setTimestamp()],components:[]});
  }
  return false;
 }
 return async function handleOwnerCommand(i,n){
  if(i.isButton?.()||i.isChannelSelectMenu?.()||i.isModalSubmit?.()){const handled=await handleDeleteComponent(i);if(handled)return true;}
  if(!commandNames.has(n))return false;
  await (async()=>{
   if(n==="commandchannel"){
    const canManage=isBotOwner(i.user)||i.guild.ownerId===i.user.id||i.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
    if(!canManage)return respondOnce(i,{content:"Only the server owner, administrators with Manage Server, or NOTKING bot owner can configure command-channel restrictions.",flags:MessageFlags.Ephemeral});
    const action=i.options.getString("action",true),channel=i.options.getChannel("channel")||i.channel;
    if(!channel||![ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(channel.type))return respondOnce(i,{content:"Choose a text or announcement channel.",flags:MessageFlags.Ephemeral});
    const rules={...(getCfg(i.guild.id).commandChannelRules||{})};
    if(action==="list"){
     const entries=Object.entries(rules);
     if(!entries.length)return respondOnce(i,{content:"No command-channel restrictions are configured in this server.",flags:MessageFlags.Ephemeral});
     return respondOnce(i,{content:"**Command-channel restrictions**\\n"+entries.map(([id,names])=>"<#"+id+"> → "+names.map(x=>"`/"+x+"`").join(", ")).join("\\n"),flags:MessageFlags.Ephemeral});
    }
    if(action==="clear"){
     if(!rules[channel.id])return respondOnce(i,{content:"That channel has no command restrictions.",flags:MessageFlags.Ephemeral});
     delete rules[channel.id];setCfg(i.guild.id,"commandChannelRules",rules);
     return respondOnce(i,{content:"🔓 Removed command restrictions from "+channel+". All commands are available there again.",flags:MessageFlags.Ephemeral});
    }
    const raw=i.options.getString("commands")||"";
    const names=[...new Set(raw.split(",").map(x=>x.trim().replace(/^\//,"").toLowerCase()).filter(Boolean))];
    if(!names.length)return respondOnce(i,{content:"For `set`, provide comma-separated command names, e.g. `play,queue,skip`.",flags:MessageFlags.Ephemeral});
    const available=new Set(commands.map(c=>c.name));
    const invalid=names.filter(x=>!available.has(x));
    if(invalid.length)return respondOnce(i,{content:"Unknown command name(s): "+invalid.map(x=>"`"+x+"`").join(", ")+". Use the top-level command name for subcommands (for example `playlist` or `favorite`).",flags:MessageFlags.Ephemeral});
    rules[channel.id]=names;setCfg(i.guild.id,"commandChannelRules",rules);
    return respondOnce(i,{content:"🔒 "+channel+" now allows only: "+names.map(x=>"`/"+x+"`").join(", ")+". Other commands are blocked there. Server owner, administrators and NOTKING bot owner can bypass this restriction.",flags:MessageFlags.Ephemeral});
   }
   
   if(n==="delete"){
    if(!isBotOwner(i.user))return respondOnce(i,{content:"Only the NOTKING bot owner can delete channels with this command.",flags:MessageFlags.Ephemeral});
    if(!i.guild)return respondOnce(i,{content:"Use /delete inside a server.",flags:MessageFlags.Ephemeral});
    const me=i.guild.members.me||await i.guild.members.fetchMe().catch(()=>null);
    if(!me?.permissions.has(PermissionFlagsBits.ManageChannels))return respondOnce(i,{content:"I need Manage Channels permission to delete channels.",flags:MessageFlags.Ephemeral});
    const key=i.guild.id+":"+i.user.id;pendingChannelDeletes.set(key,{createdAt:Date.now(),channelIds:[]});
    const menu=new ChannelSelectMenuBuilder().setCustomId("ownerdelete:select").setPlaceholder("Select up to 25 channels to delete").setMinValues(1).setMaxValues(25);
    const embed=new EmbedBuilder().setColor(0xE6A23C).setTitle("🗑️ NOTKING • DELETE CHANNELS").setDescription("Select one or more channels below.\n\n**Safety:** Nothing is deleted until you review the selection and type `DELETE` in the confirmation box. This command is restricted to the NOTKING bot owner.");
    return respondOnce(i,{embeds:[embed],components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral});
   }

   if(n==="create"){
    if(!isBotOwner(i.user))return respondOnce(i,{content:"Only the NOTKING bot owner can create channels with this command.",flags:MessageFlags.Ephemeral});
    if(!i.guild)return respondOnce(i,{content:"Use /create inside a server.",flags:MessageFlags.Ephemeral});
    const rawName=i.options.getString("name",true).trim(),type=i.options.getString("type",true),privateChannel=i.options.getBoolean("private")??false,category=i.options.getChannel("category");
    if(!rawName||rawName.length>100)return respondOnce(i,{content:"Channel name must contain 1–100 characters.",flags:MessageFlags.Ephemeral});
    const me=i.guild.members.me||await i.guild.members.fetchMe().catch(()=>null);
    if(!me?.permissions.has(PermissionFlagsBits.ManageChannels))return respondOnce(i,{content:"I need the Manage Channels permission to create channels.",flags:MessageFlags.Ephemeral});
    if(category&&category.guildId!==i.guild.id)return respondOnce(i,{content:"Choose a category from this server.",flags:MessageFlags.Ephemeral});
    const channelType=type==="forum"?ChannelType.GuildForum:type==="voice"?ChannelType.GuildVoice:ChannelType.GuildText;
    const permissionOverwrites=[];
    if(privateChannel){
     const memberPermissions=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory];
     const botPermissions=[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageMessages];
     if(type==="voice"){memberPermissions.push(PermissionFlagsBits.Connect,PermissionFlagsBits.Speak);botPermissions.push(PermissionFlagsBits.Connect,PermissionFlagsBits.Speak);}
     else{memberPermissions.push(PermissionFlagsBits.SendMessages);botPermissions.push(PermissionFlagsBits.SendMessages);if(type==="forum"){memberPermissions.push(PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.SendMessagesInThreads);botPermissions.push(PermissionFlagsBits.CreatePublicThreads,PermissionFlagsBits.SendMessagesInThreads);}}
     permissionOverwrites.push({id:i.guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:memberPermissions},{id:me.id,allow:botPermissions});
    }
    await i.deferReply({flags:MessageFlags.Ephemeral});
    try{
     const created=await i.guild.channels.create({name:rawName,type:channelType,parent:category?.id??undefined,permissionOverwrites:privateChannel?permissionOverwrites:undefined,reason:"Channel created by NOTKING bot owner"});
     return i.editReply("Created "+(type==="forum"?"forum":type)+" channel "+created.toString()+(privateChannel?" (private; only you and NOTKING can view it).":" (public; server category permissions apply)."));
    }catch(error){console.error("Owner channel creation failed:",error);return i.editReply("Could not create that channel. Check my Manage Channels permission and make sure this server supports forum channels when using Forum. Discord error: "+String(error.message||error).slice(0,250));}
   }
   
   if(n==="refresh"){
    if(!isBotOwner(i.user))return respondOnce(i,{content:"Only the NOTKING bot owner can refresh bot data.",flags:MessageFlags.Ephemeral});
    await i.deferReply({flags:MessageFlags.Ephemeral});
    try{
     if(fs.existsSync(statePath)){Object.assign(state,JSON.parse(fs.readFileSync(statePath,"utf8")));}
     state.tickets ||= {};state.warnings ||= {};state.mcPanels ||= {};state.giveaways ||= {};state.afk ||= {};state.games ||= {};state.tempRoles ||= {};state.playlists ||= {};state.favorites ||= {};state.raidLocks ||= {};state.afkNotices ||= {};
     if(fs.existsSync(configPath)){const latestConfigs=JSON.parse(fs.readFileSync(configPath,"utf8"));for(const key of Object.keys(configs))delete configs[key];Object.assign(configs,latestConfigs);}
     const rest=new REST({version:"10"}).setToken(token);
     const commandPayload=commands.map(command=>({...command,default_member_permissions:null}));await rest.put(Routes.applicationCommands(client.application.id),{body:commandPayload});
     return i.editReply("🔄 NOTKING refresh complete. Saved configuration/data was reloaded and slash commands were re-registered. The bot process and music connections were not restarted. Code changes still require a Redeploy.");
    }catch(error){console.error("Owner refresh failed:",error);return i.editReply("Refresh failed: "+String(error.message||error).slice(0,300));}
   }
   
   if(n==="playlist"||n==="favorite"){
    const kind=n,sub=i.options.getSubcommand(),uid=i.user.id,gid=i.guild.id,store=kind==="playlist"?state.playlists:state.favorites,key=gid+":"+uid;
    if(kind==="playlist"){
     store[key] ||= {};const name=(i.options.getString("name")||"").trim();
     if(sub==="create"){if(store[key][name.toLowerCase()])return respondOnce(i,{content:"That playlist already exists.",flags:MessageFlags.Ephemeral});store[key][name.toLowerCase()]={name,songs:[]};saveState();return respondOnce(i,{content:"Created playlist **"+name+"**.",flags:MessageFlags.Ephemeral});}
     if(sub==="list"){const a=Object.values(store[key]);return respondOnce(i,{content:a.length?a.map(p=>"**"+p.name+"** — "+p.songs.length+" song(s)").join("\n"):"No playlists yet. Use /playlist create.",flags:MessageFlags.Ephemeral});}
     const p=store[key][name.toLowerCase()];if(!p)return respondOnce(i,{content:"Playlist not found. Use /playlist list.",flags:MessageFlags.Ephemeral});
     if(sub==="delete"){delete store[key][name.toLowerCase()];saveState();return respondOnce(i,{content:"Deleted **"+p.name+"**.",flags:MessageFlags.Ephemeral});}
     if(sub==="add"){if(p.songs.length>=25)return respondOnce(i,{content:"A playlist can hold up to 25 songs.",flags:MessageFlags.Ephemeral});await i.deferReply({flags:MessageFlags.Ephemeral});const t=await resolveMusicTrack(i.options.getString("song",true).trim(),uid);if(!t)return i.editReply("Song not found on the music node.");if(p.songs.some(x=>x.url===t.url))return i.editReply("That song is already saved.");p.songs.push(t);saveState();return i.editReply("Added **"+t.title+"** to **"+p.name+"**.");}
     if(!p.songs.length)return respondOnce(i,{content:"That playlist is empty.",flags:MessageFlags.Ephemeral});
     const configured=getCfg(gid).music247Channel,voice=i.member?.voice?.channel,target=configured?await i.guild.channels.fetch(configured).catch(()=>null):voice;if(!target?.isVoiceBased?.())return respondOnce(i,{content:"Join a voice channel first, or enable /247.",flags:MessageFlags.Ephemeral});await i.deferReply({flags:MessageFlags.Ephemeral});let active=musicSessions.get(gid);if(active&&active.voiceChannelId!==target.id)return i.editReply("NOTKING is connected to a different voice channel.");if(!active)active=await createMusicSession(i.guild,target,Boolean(configured));active.textChannel=i.channel;for(const t of p.songs)active.queue.push({...t,requesterId:uid});if(!active.current&&!active.loading)musicPlayNext(gid).catch(e=>console.error("Playlist playback failed:",e));return i.editReply("Queued **"+p.songs.length+"** songs from **"+p.name+"**.");
    }
    store[key] ||= [];
    if(sub==="list")return respondOnce(i,{content:store[key].length?store[key].map((t,k)=>(k+1)+". **"+t.title+"**").join("\n"):"No favorites yet. Use /favorite add.",flags:MessageFlags.Ephemeral});
    if(sub==="add"){await i.deferReply({flags:MessageFlags.Ephemeral});const t=await resolveMusicTrack(i.options.getString("song",true).trim(),uid);if(!t)return i.editReply("Song not found on the music node.");if(store[key].some(x=>x.url===t.url))return i.editReply("That song is already a favorite.");if(store[key].length>=50)return i.editReply("You can save up to 50 favorite songs.");store[key].push(t);saveState();return i.editReply("Saved **"+t.title+"** to favorites.");}
    if(sub==="remove"){const title=i.options.getString("song",true).toLowerCase(),idx=store[key].findIndex(t=>t.title.toLowerCase()===title);if(idx<0)return respondOnce(i,{content:"Favorite title not found. Use /favorite list.",flags:MessageFlags.Ephemeral});const [t]=store[key].splice(idx,1);saveState();return respondOnce(i,{content:"Removed **"+t.title+"**.",flags:MessageFlags.Ephemeral});}
    const title=i.options.getString("song")?.toLowerCase(),t=title?store[key].find(x=>x.title.toLowerCase()===title):store[key][store[key].length-1];if(!t)return respondOnce(i,{content:"Favorite not found. Use /favorite list.",flags:MessageFlags.Ephemeral});
    const configured=getCfg(gid).music247Channel,voice=i.member?.voice?.channel,target=configured?await i.guild.channels.fetch(configured).catch(()=>null):voice;if(!target?.isVoiceBased?.())return respondOnce(i,{content:"Join a voice channel first, or enable /247.",flags:MessageFlags.Ephemeral});await i.deferReply({flags:MessageFlags.Ephemeral});let active=musicSessions.get(gid);if(active&&active.voiceChannelId!==target.id)return i.editReply("NOTKING is connected to a different voice channel.");if(!active)active=await createMusicSession(i.guild,target,Boolean(configured));active.textChannel=i.channel;active.queue.push({...t,requesterId:uid});await createMusicPanel(active,t);if(!active.current&&!active.loading)musicPlayNext(gid).catch(e=>console.error("Favorite playback failed:",e));return i.editReply("Queued favorite **"+t.title+"**.");
   }
   
   
   if(n==="nickprotect"){if(!staff(i.member,i.guild.id,i.guild.ownerId))return respondOnce(i,{content:"Staff only.",flags:MessageFlags.Ephemeral});const enabled=i.options.getBoolean("enabled",true),raw=i.options.getString("blocked_words"),old=getCfg(i.guild.id).nicknameProtection||{enabled:false,words:["fuck","shit","bitch","asshole","cunt"]},words=raw===null||!raw.trim()?old.words:raw.split(",").map(x=>x.trim().toLowerCase()).filter(Boolean).slice(0,30);setCfg(i.guild.id,"nicknameProtection",{enabled,words});return respondOnce(i,{content:"Nickname protection "+(enabled?"enabled":"disabled")+". Blocked words: "+(words.length?words.join(", "):"none configured")+". New nicknames containing these terms will be reverted.",flags:MessageFlags.Ephemeral});}
  })();
  return true;
 };
}
module.exports={createOwnerCommandHandler};
