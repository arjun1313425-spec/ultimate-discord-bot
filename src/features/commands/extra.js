"use strict";
function createExtraCommandHandler(d){
 const {EmbedBuilder,PermissionFlagsBits,ChannelType,MessageFlags,getCfg,setCfg,state,saveState,replyFlags}=d;
 const hasPremium=cfg=>Boolean(cfg?.premium?.active&&(cfg.premium.expiresAt==null||cfg.premium.expiresAt>Date.now()));
 return async function handleExtra(i,n){
  const cfg=getCfg(i.guild.id),reply=(content,extra={})=>i.reply({content,...extra,flags:replyFlags(i.guild.id)});
  if(n==="premium"){
   const e=new EmbedBuilder().setColor(0x9B59B6).setTitle("💎 NOTKING Premium").setDescription("Unlock exclusive features for your server with active NOTKING Premium.\n\n**Premium features**\n• AI Assistant with server FAQ and live web search\n• 24/7 music voice-channel connection\n• Server-specific bot name, description, avatar and banner customization\n• Custom server Brand Emoji\n\n**Activation**\nAsk the NOTKING bot owner about Premium access. The owner activates it for your server with `/redeem`.\n\nThis bot does not process payments.");
   return i.reply({embeds:[e],flags:MessageFlags.Ephemeral});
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
   if(!hasPremium(cfg))return reply("💎 This feature requires active NOTKING Premium for this server. Ask the bot owner to activate it with /redeem.");
   if(!d.staff?.(i.member,i.guild.id,i.guild.ownerId))return reply("Only the server owner, administrators or configured staff can customize this server profile.");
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
   if(!hasPremium(cfg))return reply("💎 Brand Emoji requires active NOTKING Premium for this server. Ask the bot owner to activate it with /redeem.");
   if(!d.staff?.(i.member,i.guild.id,i.guild.ownerId))return reply("Only the server owner, administrators or configured staff can change the brand emoji.");
   const emoji=i.options.getString("emoji",true).trim();
   if(!emoji)return reply("Enter a Unicode or custom server emoji.");
   setCfg(i.guild.id,"brandEmoji",emoji);
   return reply("💎 Server brand emoji updated to "+emoji+".");
  }
  if(n==="voicerole"){
   const action=i.options.getString("action"),role=i.options.getRole("role");
   if(action==="disable"){setCfg(i.guild.id,"voiceRole",null);return reply("Voice role disabled.");}
   if(action==="status")return reply(cfg.voiceRole?"Voice role: <@&"+cfg.voiceRole+">":"No voice role configured.");
   if(!role||role.managed||role.position>=i.guild.members.me.roles.highest.position)return reply("Choose a normal role below my highest role.");
   setCfg(i.guild.id,"voiceRole",role.id);return reply("Voice role set to <@&"+role.id+">. It will be assigned on voice join and removed on leave.");
  }
  if(n==="counter"){
   const action=i.options.getSubcommand();
   if(action==="status")return reply((cfg.serverCounters||[]).length?"Counters: "+cfg.serverCounters.map(x=>"<#"+x+">").join(", "):"No counters configured.");
   if(action==="disable"){for(const id of cfg.serverCounters||[]){const ch=await i.guild.channels.fetch(id).catch(()=>null);if(ch)await ch.delete().catch(()=>{});}setCfg(i.guild.id,"serverCounters",[]);return reply("Counters disabled.");}
   await i.deferReply({flags:MessageFlags.Ephemeral});const created=[];
   for(const label of ["Members","Humans","Bots"]){const ch=await i.guild.channels.create({name:label+": "+i.guild.memberCount,type:ChannelType.GuildVoice,permissionOverwrites:[{id:i.guild.id,deny:[PermissionFlagsBits.Connect]}],reason:"NOTKING live server counters"});created.push(ch.id);}
   setCfg(i.guild.id,"serverCounters",created);return i.editReply("Created counters: "+created.map(x=>"<#"+x+">").join(", "));
  }
  if(n==="prefix"){
   const value=i.options.getString("value");if(/[\\s\x60]/.test(value))return reply("Prefix cannot contain spaces or backticks.");
   setCfg(i.guild.id,"prefix",value);return reply("Prefix changed to "+value+".");
  }
  if(n==="clone"){
   const source=i.options.getChannel("channel")||i.channel;if(!source?.guild||source.type===ChannelType.GuildCategory)return reply("Choose a channel, not a category.");
   const clone=await source.clone({name:(source.name+"-copy").slice(0,100),reason:"Cloned by "+i.user.tag});if(source.parent)await clone.setParent(source.parent,{lockPermissions:true}).catch(()=>{});return reply("Cloned channel: "+clone);
  }
  if(n==="goodbye"){
   const action=i.options.getString("action");if(action==="status")return reply(cfg.goodbyeChannel?"Goodbye channel: <#"+cfg.goodbyeChannel+">":"Goodbye messages are disabled.");
   if(action==="disable"){setCfg(i.guild.id,"goodbyeChannel",null);return reply("Goodbye messages disabled.");}
   if(!i.channel?.isTextBased())return reply("Run this in a text channel.");setCfg(i.guild.id,"goodbyeChannel",i.channel.id);return reply("Goodbye messages will be sent here.");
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