function createModerationLogger({client,sendLog,EmbedBuilder,PURPLE,state}) {
  async function recordMod(guildId,action,detail,actor="NOTKING"){const guild=client.guilds.cache.get(guildId);if(!guild)return false;const d=state?.globalCustomization?.studio?.moderation||{},raw=String(d.color||"").replace(/^#/,""),title=String(d.title||"📋 "+action).replaceAll("{action}",action).slice(0,256),description=String(d.description||"{detail}").replaceAll("{action}",action).replaceAll("{detail}",String(detail||"")).slice(0,3500),embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setTitle(title).setDescription(description).addFields({name:"Performed by",value:String(actor||"NOTKING").slice(0,256)}).setTimestamp(),logo=state?.globalCustomization?.logoImage;if(logo&&/^https:\/\//i.test(logo))embed.setThumbnail(logo);return sendLog(guild,"audit",embed);}
  return {recordMod};
}
module.exports = { createModerationLogger };
