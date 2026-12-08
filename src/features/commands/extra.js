"use strict";
function createExtraCommandHandler(d){
 const {EmbedBuilder,PermissionFlagsBits,ChannelType,MessageFlags,getCfg,setCfg,state,saveState,replyFlags}=d;
 return async function handleExtra(i,n){
  const cfg=getCfg(i.guild.id),reply=(content,extra={})=>i.reply({content,...extra,flags:replyFlags(i.guild.id)});
  if(n==="premium"){
   const e=new EmbedBuilder().setColor(0x9B59B6).setTitle("💎 NOTKING Premium").setDescription("Premium pricing and availability are being finalized. Contact the NOTKING team for current details.\n\n**Planned perks**\n• Premium server customization\n• Expanded automation options\n• Priority support\n\nThis bot does not process payments.");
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
   const name=i.options.getString("name"),description=i.options.getString("description");
   if(!name&&!description)return reply("Provide a name or description.");
   if(name)await i.guild.members.me.setNickname(name,"Server bot customization");
   if(description!==null)setCfg(i.guild.id,"botDescription",description);
   return reply("Bot customization saved for this server.");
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