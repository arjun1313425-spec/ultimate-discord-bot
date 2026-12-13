"use strict";

function registerWelcomeEvents({client,getCfg,EmbedBuilder,PURPLE,welcomeEmbed,state}) {
 if(!client||typeof getCfg!=="function"||!EmbedBuilder||typeof welcomeEmbed!=="function") throw new TypeError("Welcome event dependencies are required");
 client.on("guildMemberAdd",async member=>{
  try {
   const cfg=getCfg(member.guild.id);
   const roleId=member.user.bot?(cfg.autoRoleBot||null):(cfg.autoRoleHuman||cfg.autoRole||null);
   if(roleId) {
    const role=member.guild.roles.cache.get(roleId),me=member.guild.members.me;
    if(role&&me?.permissions.has("ManageRoles")&&role.position<me.roles.highest.position)await member.roles.add(role,member.user.bot?"Automatic bot role":"Automatic human role");
    else console.warn("Automatic role skipped in "+member.guild.name+": role missing or NOTKING lacks role hierarchy/Manage Roles access.");
   }
   const channel=cfg.welcomeChannel&&member.guild.channels.cache.get(cfg.welcomeChannel);
   if(channel?.isTextBased()&&cfg.welcomeEnabled!==false) {
    const embed=welcomeEmbed(member.guild,member);
    if(embed) await channel.send({content:"<@"+member.id+">",embeds:[embed],allowedMentions:{users:[member.id],parse:[]}});
   }
  } catch(error) { console.error("Welcome error:",error); }
 });
 client.on("guildMemberRemove",async member=>{
  try {
   const cfg=getCfg(member.guild.id),channel=cfg.goodbyeChannel&&member.guild.channels.cache.get(cfg.goodbyeChannel);
   if(channel?.isTextBased()) {
    const d=state?.globalCustomization?.studio?.goodbye||state?.globalCustomization?.studio?.embeds?.goodbye||{};const raw=String(d.color||"").replace(/^#/,"");const title=String(d.title||"A member has left").slice(0,256);const description=String(d.description||"**{username}** has left **{server}**.").replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).slice(0,4000),embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setTitle(title).setDescription(description).setThumbnail(member.user.displayAvatarURL()).setFooter({text:"NOTKING • "+member.guild.name,...(state?.globalCustomization?.logoImage?{iconURL:state.globalCustomization.logoImage}:{})}).setTimestamp();if(d.image&&/^https:\/\//i.test(d.image))embed.setImage(d.image);await channel.send({embeds:[embed]});
   }
  } catch(error) { console.error("Goodbye error:",error); }
 });
 return true;
}

module.exports={registerWelcomeEvents};
