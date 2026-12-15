"use strict";

function createWelcomeFeature({getCfg,EmbedBuilder,state}) {
  function welcomeEmbed(guild,member=null){
    const cfg=getCfg(guild.id),welcome=state?.globalCustomization?.studio?.welcome||state?.globalCustomization?.studio?.embeds?.welcome||{};
    const user=member?.user||null;
    const avatar=user?.displayAvatarURL?.({extension:"png",size:256})||null;
    const fill=value=>String(value||"")
      .replaceAll("{user}",member?"<@"+member.id+">":"@NewMember")
      .replaceAll("{username}",user?.username||"New Member")
      .replaceAll("{tag}",user?.tag||user?.username||"New Member")
      .replaceAll("{server}",guild.name)
      .replaceAll("{count}",String(guild.memberCount||0));
    const color=String(welcome.color||cfg.welcomeColor||"").replace(/^#/,"");
    const embed=new EmbedBuilder()
      .setColor(/^[0-9a-fA-F]{6}$/.test(color)?parseInt(color,16):0x5865F2)
      .setAuthor({
        name:user?"A new member has arrived":"Welcome preview",
        ...(avatar?{iconURL:avatar}:{})
      })
       .setTitle(fill(welcome.title||cfg.welcomeTitle||"Welcome to {server}!").slice(0,256))
       .setDescription(fill(welcome.description||cfg.welcomeMessage||"Welcome {user}! You are member **#{count}**. We're glad you're here.").slice(0,4000))
      .setTimestamp();
    if(avatar)embed.setThumbnail(avatar);
    const banner=welcome.image&&/^https:\/\//i.test(welcome.image)?welcome.image:cfg.welcomeImage;if(banner&&/^https:\/\//i.test(banner)){if(cfg.welcomeImageMode==="thumbnail")embed.setThumbnail(banner);else embed.setImage(banner);}
    const logo=state?.globalCustomization?.logoImage;if(cfg.welcomeFooter)embed.setFooter({text:fill(cfg.welcomeFooter).slice(0,2048),...(logo?{iconURL:logo}:guild.iconURL?{iconURL:guild.iconURL()}:{})});
    else embed.setFooter({text:"Member #"+String(guild.memberCount||0)+" • "+guild.name,...(logo?{iconURL:logo}:guild.iconURL?{iconURL:guild.iconURL()}:{})});
    return embed;
  }
  return {welcomeEmbed};
}

module.exports = { createWelcomeFeature };
