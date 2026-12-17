"use strict";
function createMemberCounter({getCfg}) {
 async function updateMemberCounter(guild) {
  const cfg=getCfg(guild.id),raw=cfg.serverCounters||[];
  const configured=raw.map((item,index)=>typeof item==="string"?{type:["members","humans","bots"][index]||"members",channelId:item}:item).filter(Boolean);
  if(cfg.memberCountChannel&&!configured.some(item=>item.type==="members"))configured.push({type:"members",channelId:cfg.memberCountChannel});
  if(!configured.length)return;
  let members=guild.members.cache;
  try{members=await guild.members.fetch();}catch(error){console.error("Could not fetch all members for live counters in "+guild.id+":",error.message);}
  const humans=members.filter(member=>!member.user.bot).size;
  const bots=members.filter(member=>member.user.bot).size;
  const values={members:"👥・members-"+guild.memberCount,humans:"🧑・humans-"+humans,bots:"🤖・bots-"+bots,goal:item=>"🎯・goal-"+guild.memberCount+"-of-"+(Number(item.goal)||100)};
  for(const item of configured){
   if(!item||typeof item!=="object"||!item.channelId)continue;
   const channel=await guild.channels.fetch(item.channelId).catch(()=>null);
   if(!channel?.manageable)continue;
   const name=item.type==="goal"?values.goal(item):values[item.type];
   if(name&&channel.name!==name)await channel.setName(name,"NOTKING live server statistics").catch(error=>console.error("Server counter update failed:",error.message));
  }
 }
 return {updateMemberCounter};
}
module.exports={createMemberCounter};
