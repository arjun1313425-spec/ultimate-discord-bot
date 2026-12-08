"use strict";

function createWelcomeFeature({getCfg,EmbedBuilder}) {
  function welcomeEmbed(guild,member=null){
    const cfg=getCfg(guild.id);
    const user=member?.user||null;
    const avatar=user?.displayAvatarURL?.({extension:"png",size:256})||null;
    const fill=value=>String(value||"")
      .replaceAll("{user}",member?member.toString():"@NewMember")
      .replaceAll("{username}",user?.username||"New Member")
      .replaceAll("{tag}",user?.tag||user?.username||"New Member")
      .replaceAll("{server}",guild.name)
      .replaceAll("{count}",String(guild.memberCount||0));
    const color=String(cfg.welcomeColor||"").replace(/^#/,"");
    const embed=new EmbedBuilder()
      .setColor(/^[0-9a-fA-F]{6}$/.test(color)?parseInt(color,16):0x5865F2)
      .setAuthor({
        name:user?"A new member has arrived":"Welcome preview",
        ...(avatar?{iconURL:avatar}:{})
      })
      .setTitle(fill(cfg.welcomeTitle||"Welcome to {server}!").slice(0,256))
      .setDescription(fill(cfg.welcomeMessage||"Welcome {user}! You are member **#{count}**. We're glad you're here.").slice(0,4000))
      .setTimestamp();
    if(avatar)embed.setThumbnail(avatar);
    if(cfg.welcomeImage)embed.setImage(cfg.welcomeImage);
    if(cfg.welcomeFooter)embed.setFooter({text:fill(cfg.welcomeFooter).slice(0,2048),...(guild.iconURL?{iconURL:guild.iconURL()}:{})});
    else embed.setFooter({text:"Member #"+String(guild.memberCount||0)+" • "+guild.name,...(guild.iconURL?{iconURL:guild.iconURL()}:{})});
    embed.addFields({
      name:"🌐 Official NOTKING Community",
      value:"[Join our official Discord server](https://discord.gg/59JzufZ9uy)"
    });
    return embed;
  }
  return {welcomeEmbed};
}

module.exports = { createWelcomeFeature };
