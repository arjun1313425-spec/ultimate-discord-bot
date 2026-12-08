"use strict";

function registerVoiceEvents({client,sendLog,EmbedBuilder,getCfg}) {
 if(!client||typeof sendLog!=="function"||!EmbedBuilder) throw new TypeError("Voice event dependencies are required");
 client.on("voiceStateUpdate",async(oldState,newState)=>{
  try {
   const member=newState.member||oldState.member;
   const guild=newState.guild||oldState.guild;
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
    title="🎙️ Voice state updated";
    detail=member.user.tag+": "+changes.join(", ")+(after?" in <#"+after.id+">":"")+".";
   }
   await sendLog(guild,"voice",new EmbedBuilder().setColor(0x5865F2).setTitle(title).setDescription(detail).setTimestamp());
  } catch(error) { console.error("Voice activity log error:",error); }
 });
 return true;
}
module.exports={registerVoiceEvents};
