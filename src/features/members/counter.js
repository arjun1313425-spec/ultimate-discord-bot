function createMemberCounter({getCfg}) {
  async function updateMemberCounter(guild){const id=getCfg(guild.id).memberCountChannel;if(!id)return;const channel=await guild.channels.fetch(id).catch(()=>null);if(!channel||!channel.manageable)return;const name=("Members: "+guild.memberCount.toLocaleString()).slice(0,100);if(channel.name!==name)await channel.setName(name,"NOTKING live member counter").catch(e=>console.error("Member counter update failed:",e.message));}
  return {updateMemberCounter};
}
module.exports = { createMemberCounter };
