"use strict";

function registerWelcomeEvents({client,getCfg,EmbedBuilder,PURPLE,welcomeEmbed}) {
 if(!client||typeof getCfg!=="function"||!EmbedBuilder||typeof welcomeEmbed!=="function") throw new TypeError("Welcome event dependencies are required");
 client.on("guildMemberAdd",async member=>{
  try {
   const cfg=getCfg(member.guild.id),roleId=cfg.autoRole;
   if(roleId) {
    const role=member.guild.roles.cache.get(roleId);
    if(role) await member.roles.add(role,"Automatic role");
   }
   const channel=cfg.welcomeChannel&&member.guild.channels.cache.get(cfg.welcomeChannel);
   if(channel?.isTextBased()&&cfg.welcomeEnabled!==false) {
    const embed=welcomeEmbed(member.guild,member);
    if(embed) await channel.send({embeds:[embed]});
   }
  } catch(error) { console.error("Welcome error:",error); }
 });
 client.on("guildMemberRemove",async member=>{
  try {
   const cfg=getCfg(member.guild.id),channel=cfg.goodbyeChannel&&member.guild.channels.cache.get(cfg.goodbyeChannel);
   if(channel?.isTextBased()) {
    await channel.send({embeds:[new EmbedBuilder().setColor(PURPLE).setTitle("A member has left").setDescription("**"+member.user.username+"** has left **"+member.guild.name+"**.").setThumbnail(member.user.displayAvatarURL()).setTimestamp()]});
   }
  } catch(error) { console.error("Goodbye error:",error); }
 });
 return true;
}

module.exports={registerWelcomeEvents};
