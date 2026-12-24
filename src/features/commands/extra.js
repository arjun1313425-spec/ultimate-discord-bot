"use strict";
function createExtraCommandHandler(d){
 const {EmbedBuilder,PermissionFlagsBits,ChannelType,getCfg,setCfg,state,saveState,replyFlags,giveawayFeature}=d;
 const hasPremium=cfg=>Boolean(cfg?.premium?.active&&(cfg.premium.expiresAt==null||cfg.premium.expiresAt>Date.now()));
 const canConfigure=i=>Boolean(i?.user?.id&&(i.user.id===i.guild?.ownerId||i.user.id===d.BOT_OWNER_ID));
 const durationDays={"1w":7,"3w":21,"1mon":30,"3mon":90,"6mon":180,"1yea":365,"3yea":1095,"lifetime":null};
 const extendExpiry=(current,days)=>days===null?null:Math.max(Date.now(),Number(current)||0)+days*86400000;
 return async function handleExtra(i,n){
  const cfg=getCfg(i.guild.id),reply=(content,extra={})=>i.reply({content,...extra,flags:replyFlags(i.guild.id)});
  if(n==="premium"){
   const sub=i.options.getSubcommand?.(false)||"plans";
   if(["add","remove","status"].includes(sub)){
    if(!d.isBotOwner?.(i.user))return reply("🔒 Only the NOTKING bot owner can manage server Premium.");
    const current=getCfg(i.guild.id).premium||{};
    if(sub==="remove"){setCfg(i.guild.id,"premium",{active:false,expiresAt:Date.now(),removedAt:Date.now(),removedBy:i.user.id});return reply("Premium has been removed from this server.");}
    if(sub==="status")return reply(current.active&&(current.expiresAt==null||current.expiresAt>Date.now())?"💎 Premium is active"+(current.expiresAt?" until <t:"+Math.floor(current.expiresAt/1000)+":F>.":" for lifetime."):"Premium is inactive or expired.");
    const code=i.options.getString("duration",true),days=durationDays[code];if(!Object.prototype.hasOwnProperty.call(durationDays,code))return reply("Invalid duration.");
    const expiresAt=current.active&&current.expiresAt==null?null:extendExpiry(current.expiresAt,days),premium={active:true,duration:code,activatedAt:current.active?(current.activatedAt||Date.now()):Date.now(),expiresAt,grantedBy:i.user.id,grantedAt:Date.now()};setCfg(i.guild.id,"premium",premium);
    return reply(days===null?"💎 Lifetime Premium activated for this server.":"💎 Added "+days+" days of Premium. Expires <t:"+Math.floor(expiresAt/1000)+":F>.");
   }
   const premiumPrices="**💎 NOTKING Premium (USD)**\n• 1 Week — $0.31\n• 3 Weeks — $0.75\n• 1 Month — $1.07\n• 3 Months — $2.69\n• 6 Months — $4.31\n• 1 Year — $7.55\n• 3 Years — $12.95\n• Lifetime — $21.60";
   const noPrefixPrices="**⚡ No-Prefix (USD)**\n• 1 Week — $0.21\n• 3 Weeks — $0.53\n• 1 Month — $0.64\n• 3 Months — $1.61\n• 6 Months — $2.69\n• 1 Year — $4.85\n• 3 Years — $8.09\n• Lifetime — $14.03";
   const e=new EmbedBuilder().setColor(0x7B2CFF).setTitle("💎 NOTKING Plans & Pricing").setTimestamp().setDescription("**Premium includes**\n• AI Assistant with editable Q&A FAQ and live web search\n• 24/7 music voice-channel connection\n• Server-specific bot name, description, avatar and banner\n• Custom server Brand Emoji\n\n"+premiumPrices+"\n\n"+noPrefixPrices+"\n\n**Payment**\nOpen a ticket in the [NOTKING Support Server](https://discord.gg/59JzufZ9uy). Our team will share payment details and activate Premium or No-Prefix after payment is confirmed.\n\nPrices are approximate USD conversions and may change with exchange rates. No payments are processed by this bot.");
   return i.reply({embeds:[e],flags:replyFlags(i.guild.id)});
  }
  if(n==="noprefix"){
   const sub=i.options.getSubcommand?.(false)||"plans";
   if(sub==="plans"){const e=new EmbedBuilder().setColor(0x7B2CFF).setTitle("⚡ NOTKING No-Prefix").setTimestamp().setDescription("Run supported NOTKING text commands by typing the command name directly, without `!` or `/`.\n\n**No-Prefix pricing (USD)**\n• 1 Week — $0.21\n• 3 Weeks — $0.53\n• 1 Month — $0.64\n• 3 Months — $1.61\n• 6 Months — $2.69\n• 1 Year — $4.85\n• 3 Years — $8.09\n• Lifetime — $14.03\n\n**Payment**\nOpen a ticket in the [NOTKING Support Server](https://discord.gg/59JzufZ9uy). Our team will share payment details and activate No-Prefix after payment is confirmed.\n\nPrices are approximate USD conversions and may change with exchange rates.");return i.reply({embeds:[e],flags:replyFlags(i.guild.id)});}
   if(!d.isBotOwner?.(i.user))return reply("🔒 Only the NOTKING bot owner can activate or remove No-Prefix.");
   const target=i.options.getUser("user",true),code=i.options.getString("duration",false),key=target.id;state.noPrefix ||= {};
   if(sub==="remove"){delete state.noPrefix[key];saveState();return reply("No-Prefix access removed for "+target+".");}
   const days=durationDays[code];if(!Object.prototype.hasOwnProperty.call(durationDays,code))return reply("Choose a valid duration: 1w, 3w, 1mon, 3mon, 6mon, 1yea, 3yea or lifetime.");
   const previous=state.noPrefix[key]||{},expiresAt=previous.active&&previous.expiresAt==null?null:extendExpiry(previous.expiresAt,days);state.noPrefix[key]={active:true,activatedAt:previous.active?(previous.activatedAt||Date.now()):Date.now(),expiresAt,grantedBy:i.user.id,grantedAt:Date.now()};saveState();return reply(days===null?"⚡ Lifetime No-Prefix activated for "+target+".":"⚡ No-Prefix activated for "+target+" for "+days+" days. Expires <t:"+Math.floor(expiresAt/1000)+":F>.");
  }
  if(n==="redeem"){
   if(!d.isBotOwner?.(i.user))return reply("🔒 Only the bot owner can grant premium.");
   const code=i.options.getString("key").trim().toLowerCase();
   const durations={ "1mon":30, "2mon":60, "5mon":150, "1yea":365, "5yea":1825, "lifetime":null };
   if(!Object.prototype.hasOwnProperty.call(durations,code))return reply("Invalid duration. Use: `1mon`, `2mon`, `5mon`, `1yea`, `5yea`, or `lifetime`.");
   const now=Date.now(),days=durations[code],previous=cfg.premium||{};
   const baseExpiry=previous.active&&previous.expiresAt&&previous.expiresAt>now?previous.expiresAt:now;
   const expiresAt=days===null?null:baseExpiry+days*24*60*60*1000;
   const premium={active:true,duration:code,activatedAt:previous.active?(previous.activatedAt||now):now,expiresAt,grantedBy:i.user.id,grantedAt:now};
   setCfg(i.guild.id,"premium",premium);
   return reply(days===null?"💎 Lifetime premium activated for this server.":"💎 Premium activated for "+days+" days ("+code+"). Expires <t:"+Math.floor(expiresAt/1000)+":F>.");
  }
  if(n==="botcustomize"){
   if(!hasPremium(cfg))return reply("💎 This feature requires active NOTKING Premium for this server. Ask the bot owner to activate it with /premium add.");
   if(!canConfigure(i))return reply("🔒 Only the server owner or NOTKING bot owner can customize this server profile.");
   const name=i.options.getString("name"),description=i.options.getString("description"),avatarUrl=i.options.getString("avatar_url"),bannerUrl=i.options.getString("banner_url");
   if(name===null&&description===null&&avatarUrl===null&&bannerUrl===null)return reply("Provide at least one field: name, description, avatar_url or banner_url.");
   try{
    const changes={};
    if(name!==null)changes.nick=name.toLowerCase()==="none"?null:name;
    if(description!==null)changes.bio=description.toLowerCase()==="none"?null:description;
    if(avatarUrl!==null)changes.avatar=avatarUrl.toLowerCase()==="none"?null:await d.imageData(avatarUrl);
    if(bannerUrl!==null)changes.banner=bannerUrl.toLowerCase()==="none"?null:await d.imageData(bannerUrl);
    await i.guild.members.editMe(changes);
    return reply("💎 Updated this server's bot profile. Other servers and the global bot profile are unchanged.");
   }catch(e){console.error("Premium bot customization failed:",e);return reply("Could not update the server profile. Check the HTTPS image URLs and Discord's server profile eligibility/permissions.");}
  }
  if(n==="brandemoji"){
   if(!hasPremium(cfg))return reply("💎 Brand Emoji requires active NOTKING Premium for this server. Ask the bot owner to activate it with /premium add.");
   if(!canConfigure(i))return reply("🔒 Only the server owner or NOTKING bot owner can change the Brand Emoji.");
   const emoji=i.options.getString("emoji",true).trim();
   if(!emoji)return reply("Enter a Unicode or custom server emoji.");
   setCfg(i.guild.id,"brandEmoji",emoji);
   return reply("💎 Server brand emoji updated to "+emoji+".");
  }
  if(n==="voicerole"){
   const action=i.options.getString("action"),role=i.options.getRole("role");
   if(action!=="status"&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 Only the server owner or members with Manage Server can change the voice role.");
   if(action==="disable"){setCfg(i.guild.id,"voiceRole",null);return reply("Voice role disabled.");}
   if(action==="status")return reply(cfg.voiceRole?"Voice role: <@&"+cfg.voiceRole+">":"No voice role configured.");
   if(!role||role.managed||role.position>=i.guild.members.me.roles.highest.position)return reply("Choose a normal role below my highest role.");
   setCfg(i.guild.id,"voiceRole",role.id);return reply("Voice role set to <@&"+role.id+">. It will be assigned on voice join and removed on leave.");
  }
  if(n==="counter"){
   const action=i.options.getSubcommand();
   if(action!=="status"&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 Only the server owner or members with Manage Server can create or disable live counters.");
   if(action==="status")return reply((cfg.serverCounters||[]).length?"Live counters:\n"+cfg.serverCounters.map((id,index)=>["Total members","Human members","Bot members"][index]+": <#"+id+">").join("\n"):"No counters configured.");
   if(action==="disable"){for(const id of cfg.serverCounters||[]){const ch=await i.guild.channels.fetch(id).catch(()=>null);if(ch)await ch.delete().catch(()=>{});}setCfg(i.guild.id,"serverCounters",[]);return reply("Counters disabled.");}
   const existing=(cfg.serverCounters||[]).filter(Boolean);
   if(existing.length===3){
    const channels=await Promise.all(existing.map(id=>i.guild.channels.fetch(id).catch(()=>null)));
    if(channels.every(Boolean))return reply("Live counters are already configured: "+channels.map(channel=>channel.toString()).join(", ")+". Use /counter status to view them or /counter disable to remove them.");
   }
   const me=i.guild.members.me;
   if(!me?.permissions.has(PermissionFlagsBits.ManageChannels))return reply("I need the Manage Channels permission to create live counter channels. Grant it and try setup again.");
   await i.deferReply({flags:replyFlags(i.guild.id)});
   const created=[];
   try{
    const memberCache=await i.guild.members.fetch().catch(()=>i.guild.members.cache);
    const initialValues=[
     "Members: "+i.guild.memberCount.toLocaleString(),
     "Humans: "+memberCache.filter(member=>!member.user.bot).size.toLocaleString(),
     "Bots: "+memberCache.filter(member=>member.user.bot).size.toLocaleString()
    ];
    for(const name of initialValues){
     const ch=await i.guild.channels.create({name,type:ChannelType.GuildVoice,permissionOverwrites:[{id:i.guild.id,deny:[PermissionFlagsBits.Connect]}],reason:"NOTKING live server counters"});
     created.push(ch.id);
    }
    setCfg(i.guild.id,"serverCounters",created);
    await d.updateMemberCounter(i.guild);
    return i.editReply("Created live counters:\n• Total members: <#"+created[0]+">\n• Human members: <#"+created[1]+">\n• Bot members: <#"+created[2]+">");
   }catch(error){
    console.error("[counter] Setup failed in guild "+i.guild.id+":",error);
    await Promise.all(created.map(async id=>{const channel=await i.guild.channels.fetch(id).catch(()=>null);if(channel)await channel.delete("Rollback incomplete NOTKING counter setup").catch(()=>{});}));
    const reason=String(error?.message||"Unknown Discord API error").slice(0,240).split(String.fromCharCode(96)).join("");
    return i.editReply("Could not create the counter channels. Check that NOTKING has Manage Channels permission and that the server has room for three more channels. Discord reported: "+reason);
   }
  }
  if(n==="prefix"){
   if(!hasPremium(cfg))return reply("💎 Changing the server prefix requires active NOTKING Premium. Ask the NOTKING team to activate it.");
   if(!canConfigure(i))return reply("🔒 Only the server owner or NOTKING bot owner can change this server prefix.");
   const value=i.options.getString("value");if(/[\\s\x60]/.test(value))return reply("Prefix cannot contain spaces or backticks.");
   setCfg(i.guild.id,"prefix",value);return reply("Prefix changed to "+value+".");
  }
  if(n==="clone"){
   if(!i.memberPermissions?.has(PermissionFlagsBits.ManageChannels)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 You need Manage Channels permission to clone a channel.");
   const source=i.options.getChannel("channel")||i.channel;if(!source?.guild||source.type===ChannelType.GuildCategory)return reply("Choose a channel, not a category.");
   const clone=await source.clone({name:(source.name+"-copy").slice(0,100),reason:"Cloned by "+i.user.tag});if(source.parent)await clone.setParent(source.parent,{lockPermissions:true}).catch(()=>{});return reply("Cloned channel: "+clone);
  }
  if(n==="goodbye"){
   const action=i.options.getString("action");
   if(action!=="status"&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 Only the server owner or members with Manage Server can change goodbye settings.");if(action==="status")return reply(cfg.goodbyeChannel?"Goodbye channel: <#"+cfg.goodbyeChannel+">":"Goodbye messages are disabled.");
   if(action==="disable"){setCfg(i.guild.id,"goodbyeChannel",null);return reply("Goodbye messages disabled.");}
   if(!i.channel?.isTextBased())return reply("Run this in a text channel.");setCfg(i.guild.id,"goodbyeChannel",i.channel.id);return reply("Goodbye messages will be sent here.");
  }
  if(n==="giveaway"){
   if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 You need Manage Server permission to start a giveaway.");
   if(!i.channel?.isTextBased()||!i.channel.send)return reply("Start giveaways in a text channel.");
   const prize=i.options.getString("prize",true).trim(),minutes=i.options.getInteger("minutes",true),winners=i.options.getInteger("winners")||1,description=i.options.getString("description")||"",image=i.options.getString("image_url");
   if(image){try{const url=new URL(image);if(url.protocol!=="https:")throw new Error("https only");}catch{return reply("The image URL must be a valid HTTPS link.");}}
   await i.deferReply({flags:replyFlags(i.guild.id)});
   try{
    const message=await giveawayFeature.createGiveaway({guild:i.guild,channel:i.channel,host:i.user,prize,minutes,winners,description,image});
    return i.editReply("🎉 Giveaway published: "+message.url+"\nIt ends <t:"+Math.floor((Date.now()+minutes*60000)/1000)+":R>.");
   }catch(error){console.error("[giveaway] Creation failed:",error);return i.editReply("Could not create the giveaway. Check that NOTKING can send messages and embed links in this channel.");}
  }
  if(n==="giveaway-dashboard"){
   if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)&&i.user.id!==i.guild.ownerId&&!d.isBotOwner?.(i.user))return reply("🔒 You need Manage Server permission to open the giveaway dashboard.");
   return i.reply({...giveawayFeature.dashboardPayload(i.guild.id,0),flags:replyFlags(i.guild.id)});
  }
  if(n==="giveawaylist"){
   const active=Object.entries(state.giveaways||{}).filter(([,g])=>g.guildId===i.guild.id&&!g.ended);
   if(!active.length)return reply("No active giveaways.");
   return reply("🎉 **Active giveaways**\n"+active.map(([id,g])=>"<#"+g.channelId+"> • **"+String(g.prize||"Giveaway").slice(0,100)+"** • https://discord.com/channels/"+i.guild.id+"/"+g.channelId+"/"+id).join("\n"));
  }
  return false;
 };
}
module.exports={createExtraCommandHandler};