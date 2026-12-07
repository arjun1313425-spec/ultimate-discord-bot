"use strict";

function registerGuildLifecycleEvents({client,ownerId,ChannelType,PermissionFlagsBits,EmbedBuilder,PURPLE}) {
 if(!client||!ownerId||!ChannelType||!PermissionFlagsBits||!EmbedBuilder) throw new TypeError("Guild lifecycle dependencies are required");
 client.on("guildCreate",async guild=>{
  try {
   const owner=await client.users.fetch(ownerId).catch(()=>null);
   if(!owner)return;
   const me=guild.members.me||await guild.members.fetchMe().catch(()=>null);
   if(!me){await owner.send("NOTKING joined "+guild.name+" but could not identify its bot member to create an invite.").catch(()=>{});return;}
   const channels=[guild.systemChannel,...guild.channels.cache.filter(channel=>channel.type===ChannelType.GuildText||channel.type===ChannelType.GuildAnnouncement).sort((a,b)=>a.rawPosition-b.rawPosition).values()].filter((channel,index,array)=>channel&&array.findIndex(item=>item.id===channel.id)===index);
   let invite=null,inviteChannel=null,lastError=null;
   for(const channel of channels) {
    const permissions=channel.permissionsFor(me);
    if(!permissions?.has(PermissionFlagsBits.ViewChannel)||!permissions.has(PermissionFlagsBits.CreateInstantInvite))continue;
    try { invite=await channel.createInvite({maxAge:0,maxUses:0,unique:true,reason:"Permanent server invite sent to NOTKING bot owner"});inviteChannel=channel;break; }
    catch(error) { lastError=error; }
   }
   if(!invite) {
    await owner.send("NOTKING joined "+guild.name+" ("+guild.id+") but could not create an invite. Grant NOTKING Create Invite permission in at least one text channel.").catch(()=>{});
    if(lastError)console.error("Could not create owner invite for guild "+guild.id+":",lastError.message);
    return;
   }
   await owner.send({embeds:[new EmbedBuilder().setColor(PURPLE).setTitle("NOTKING joined a new server").setDescription("Server: "+guild.name+"\nServer ID: "+guild.id+"\nInvite channel: "+inviteChannel+"\n\nPermanent invite: https://discord.gg/"+invite.code).addFields({name:"Invite settings",value:"Never expires • Unlimited uses"}).setTimestamp()],allowedMentions:{parse:[]} }).catch(error=>console.error("Could not DM bot owner about new guild "+guild.id+":",error.message));
  } catch(error) { console.error("New server invite notification failed for "+guild.id+":",error); }
 });
 return true;
}
module.exports={registerGuildLifecycleEvents};
