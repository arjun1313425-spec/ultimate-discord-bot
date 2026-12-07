"use strict";

function registerMemberLogEvents({client,updateMemberCounter,sendLog,EmbedBuilder}) {
 if(!client||typeof updateMemberCounter!=="function"||typeof sendLog!=="function"||!EmbedBuilder) throw new TypeError("Member log dependencies are required");
 client.on("guildMemberAdd",async member=>{
  try {
   await updateMemberCounter(member.guild);
   await sendLog(member.guild,"audit",new EmbedBuilder().setColor(0x2ECC71).setTitle("📥 Member joined").setAuthor({name:member.user.tag,iconURL:member.user.displayAvatarURL({size:128})}).setDescription("<@"+member.id+"> joined the server.").setThumbnail(member.user.displayAvatarURL({size:256})).setTimestamp());
  } catch(error) { console.error("Member join log failed:",error); }
 });
 client.on("guildMemberRemove",async member=>{
  try {
   await updateMemberCounter(member.guild);
   await sendLog(member.guild,"audit",new EmbedBuilder().setColor(0xE67E22).setAuthor({name:member.user.tag,iconURL:member.user.displayAvatarURL({size:128})}).setTitle("📤 Member left").setDescription("<@"+member.id+"> left the server.").setThumbnail(member.user.displayAvatarURL({size:256})).setTimestamp());
  } catch(error) { console.error("Member leave log failed:",error); }
 });
 return true;
}
module.exports={registerMemberLogEvents};
