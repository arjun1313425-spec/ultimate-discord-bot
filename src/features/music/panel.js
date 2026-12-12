function createMusicPanelRenderer({musicDuration,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,PURPLE,state}) {
  function musicPanelPayload(session,trackOverride=null){
 const track=trackOverride||session.current,paused=Boolean(session.player?.paused),design=state?.globalCustomization?.studio?.music||{};
 const embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(String(design.color||"").replace(/^#/,""))?parseInt(String(design.color).replace(/^#/,""),16):PURPLE).setTitle(design.title||"🎵 NOTKING • MUSIC PLAYER").setDescription(design.description|| (track?"**["+track.title+"]("+track.url+")**\nRequested by <@"+track.requesterId+">\nDuration: **"+musicDuration(track.duration)+"**\nLoop: **"+(session.loopMode||"off")+"**":"Nothing is playing right now. Add songs with /play."))
 .setFooter({text:"NOTKING Music • Use the buttons to control playback"});
 if(track?.thumbnail)embed.setThumbnail(track.thumbnail);
 const rows=[
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("music:pause").setLabel(paused?"Resume":"Pause").setEmoji(paused?"▶️":"⏸️").setStyle(ButtonStyle.Primary).setDisabled(!track),new ButtonBuilder().setCustomId("music:skip").setLabel("Skip").setEmoji("⏭️").setStyle(ButtonStyle.Secondary).setDisabled(!track)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("music:stop").setLabel("Stop").setEmoji("⏹️").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("music:loop").setLabel("Loop: "+(session.loopMode||"off")).setEmoji("🔁").setStyle(ButtonStyle.Secondary)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("music:back").setLabel("10 sec").setEmoji("⏪").setStyle(ButtonStyle.Secondary).setDisabled(!track),new ButtonBuilder().setCustomId("music:previous").setLabel("Previous").setEmoji("⏮️").setStyle(ButtonStyle.Secondary).setDisabled(!track),new ButtonBuilder().setCustomId("music:forward").setLabel("10 sec").setEmoji("⏩").setStyle(ButtonStyle.Secondary).setDisabled(!track)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("music:replay").setLabel("Replay").setEmoji("🔄").setStyle(ButtonStyle.Secondary).setDisabled(!track),new ButtonBuilder().setCustomId("music:queue").setLabel("Queue").setEmoji("📜").setStyle(ButtonStyle.Success)),
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("music:filter").setLabel("Filter").setEmoji("🎚️").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("music:volume").setLabel("Volume").setEmoji("🔊").setStyle(ButtonStyle.Primary))
 ];
 return {embeds:[embed],components:rows};
}
  return {musicPanelPayload};
}
module.exports = { createMusicPanelRenderer };
