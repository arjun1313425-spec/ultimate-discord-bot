function createMemberCounter({getCfg}) {
  async function updateMemberCounter(guild){
    const cfg=getCfg(guild.id);
    const id=cfg.memberCountChannel;
    if(id){
      const channel=await guild.channels.fetch(id).catch(()=>null);
      if(channel?.manageable){const name=("Members: "+guild.memberCount.toLocaleString()).slice(0,100);if(channel.name!==name)await channel.setName(name,"NOTKING live member counter").catch(e=>console.error("Member counter update failed:",e.message));}
    }
    const ids=cfg.serverCounters||[];
    if(ids.length){
      const humans=guild.members.cache.filter(m=>!m.user.bot).size;
      const bots=guild.members.cache.filter(m=>m.user.bot).size;
      const values=["Members: "+guild.memberCount.toLocaleString(),"Humans: "+humans.toLocaleString(),"Bots: "+bots.toLocaleString()];
      for(let i=0;i<Math.min(ids.length,values.length);i++){
        const channel=await guild.channels.fetch(ids[i]).catch(()=>null);
        if(channel?.manageable&&channel.name!==values[i])await channel.setName(values[i],"NOTKING live server statistics").catch(e=>console.error("Server counter update failed:",e.message));
      }
    }
  }
  return {updateMemberCounter};
}
module.exports = { createMemberCounter };
