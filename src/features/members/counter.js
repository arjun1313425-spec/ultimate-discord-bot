"use strict";

function createMemberCounter({getCfg}) {
  async function updateMemberCounter(guild) {
    const ids = getCfg(guild.id).serverCounters || [];
    if (!ids.length) return;
    let members = guild.members.cache;
    try {
      members = await guild.members.fetch();
    } catch (error) {
      console.error("Could not fetch all members for live counters in " + guild.id + ":", error.message);
    }
    const humans = members.filter(member => !member.user.bot).size;
    const bots = members.filter(member => member.user.bot).size;
    const values = [
      "Members: " + guild.memberCount.toLocaleString(),
      "Humans: " + humans.toLocaleString(),
      "Bots: " + bots.toLocaleString()
    ];
    for (let i = 0; i < Math.min(ids.length, values.length); i++) {
      const channel = await guild.channels.fetch(ids[i]).catch(() => null);
      if (channel?.manageable && channel.name !== values[i]) {
        await channel.setName(values[i], "NOTKING live server statistics").catch(error =>
          console.error("Server counter update failed:", error.message)
        );
      }
    }
  }
  return {updateMemberCounter};
}
module.exports = {createMemberCounter};
