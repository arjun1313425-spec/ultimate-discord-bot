function createModerationLogger({client,sendLog,EmbedBuilder,PURPLE}) {
  async function recordMod(guildId,action,detail,actor="NOTKING"){const guild=client.guilds.cache.get(guildId);if(!guild)return false;return sendLog(guild,"audit",new EmbedBuilder().setColor(PURPLE).setTitle("📋 "+action).setDescription(String(detail||"").slice(0,3500)).addFields({name:"Performed by",value:String(actor||"NOTKING").slice(0,256)}).setTimestamp());}
  return {recordMod};
}
module.exports = { createModerationLogger };
