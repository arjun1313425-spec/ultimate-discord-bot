"use strict";

function registerVoiceEvents({client,sendLog,EmbedBuilder,getCfg,state,saveState,PURPLE=0x8B5CF6}) {
 if(!client||typeof sendLog!=="function"||!EmbedBuilder) throw new TypeError("Voice event dependencies are required");
 const joinedAt=new Map(),awardInterval=5*60*1000;
 const keyOf=(guildId,userId)=>guildId+":"+userId;
 const levelFor=xp=>Math.floor(0.1*Math.sqrt(xp));
 async function awardVoiceXp(guild,member,channel) {
  const key=keyOf(guild.id,member.id),now=Date.now(),entry=state.xp[key]||(state.xp[key]={xp:0,level:0,last:0});
  if(now-(entry.voiceLastAward||0)<awardInterval)return;
  entry.xp=(Number(entry.xp)||0)+Math.floor(Math.random()*5)+8;
  entry.voiceLastAward=now;
  const nextLevel=levelFor(entry.xp),previousLevel=Number(entry.level)||0;
  if(nextLevel>previousLevel){
   entry.level=nextLevel;
   const cfg=getCfg?.(guild.id)||{},target=cfg.levelChannel?guild.channels.cache.get(cfg.levelChannel):channel;
   if(target?.isTextBased()){
    const design=state?.globalCustomization?.studio?.leveling||{},raw=String(design.color||"").replace(/^#/,"");
    const title=String(design.title||"🎉 LEVEL UP!").slice(0,256);
    const description=String(design.description||cfg.levelMessage||"Congratulations {user}! You reached level **{level}**!").replaceAll("{user}",member.toString()).replaceAll("{level}",String(nextLevel)).replaceAll("{server}",guild.name).slice(0,4000);
    const embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setTitle(title).setDescription(description).setTimestamp();
    if(design.image&&/^https:\/\//i.test(design.image))embed.setImage(design.image);
    await target.send({embeds:[embed]}).catch(error=>console.error("Voice level-up announcement failed:",error.message));
   }
  }
  saveState?.();
 }
 client.on("voiceStateUpdate",async(oldState,newState)=>{
  try {
   const member=newState.member||oldState.member,guild=newState.guild||oldState.guild;
   if(!guild||!member||member.user?.bot)return;
   const configuredRoleId=getCfg?.(guild.id)?.voiceRole;
   if(configuredRoleId&&oldState.channelId!==newState.channelId){
    const role=guild.roles.cache.get(configuredRoleId);
    if(role&&role.position<guild.members.me.roles.highest.position){
     if(newState.channelId&&!member.roles.cache.has(role.id))await member.roles.add(role,"Automatic voice role").catch(e=>console.error("Voice role add failed:",e.message));
     else if(!newState.channelId&&member.roles.cache.has(role.id))await member.roles.remove(role,"Member left voice").catch(e=>console.error("Voice role remove failed:",e.message));
    }
   }
   const before=oldState.channel,after=newState.channel;
   if(!after)joinedAt.delete(keyOf(guild.id,member.id));
   else if(!before||before.id!==after.id)joinedAt.set(keyOf(guild.id,member.id),Date.now());
   let title="",detail="";
   if(!before&&after){title="🔊 Member joined voice";detail=member.user.tag+" joined <#"+after.id+">.";}
   else if(before&&!after){title="🔇 Member left voice";detail=member.user.tag+" left <#"+before.id+">.";}
   else if(before&&after&&before.id!==after.id){title="🔀 Member moved voice channels";detail=member.user.tag+" moved from <#"+before.id+"> to <#"+after.id+">.";}
   else {
    const changes=[];
    if(oldState.serverMute!==newState.serverMute)changes.push(newState.serverMute?"Server muted":"Server unmuted");
    if(oldState.serverDeaf!==newState.serverDeaf)changes.push(newState.serverDeaf?"Server deafened":"Server undeafened");
    if(oldState.selfMute!==newState.selfMute)changes.push(newState.selfMute?"Self-muted":"Self-unmuted");
    if(oldState.selfDeaf!==newState.selfDeaf)changes.push(newState.selfDeaf?"Self-deafened":"Self-undeafened");
    if(oldState.streaming!==newState.streaming)changes.push(newState.streaming?"Started streaming":"Stopped streaming");
    if(oldState.selfVideo!==newState.selfVideo)changes.push(newState.selfVideo?"Camera enabled":"Camera disabled");
    if(!changes.length)return;
    title="🎙️ Voice state updated";detail=member.user.tag+": "+changes.join(", ")+(after?" in <#"+after.id+">":"")+".";
   }
   await sendLog(guild,"voice",new EmbedBuilder().setColor(0x5865F2).setTitle(title).setDescription(detail).setTimestamp());
  } catch(error) { console.error("Voice activity log error:",error); }
 });
 const timer=setInterval(async()=>{
  for(const guild of client.guilds.cache.values()){
   for(const voiceState of guild.voiceStates.cache.values()){
    const member=voiceState.member,channel=voiceState.channel;
    if(!member||member.user?.bot||!channel||channel.id===guild.afkChannelId||voiceState.serverDeaf||voiceState.selfDeaf)continue;
    const key=keyOf(guild.id,member.id),joined=joinedAt.get(key);
    if(!joined){joinedAt.set(key,Date.now());continue;}
    if(Date.now()-joined<awardInterval)continue;
    joinedAt.set(key,Date.now());
    try{await awardVoiceXp(guild,member,channel);}catch(error){console.error("Voice XP award failed:",error.message);}
   }
  }
 },30000);
 timer.unref?.();
 return true;
}
module.exports={registerVoiceEvents};
