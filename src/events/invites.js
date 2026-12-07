"use strict";

function registerInviteEvents({client,inviteCache,xpKey,state,saveState,sendLog,EmbedBuilder,PURPLE}) {
 for(const [name,value] of Object.entries({client,inviteCache,xpKey,state,saveState,sendLog,EmbedBuilder})) {
  if(value===undefined||value===null) throw new TypeError(name+" is required");
 }
 client.on("inviteCreate",async invite=>{
  try {
   const cached=inviteCache.get(invite.guild.id)||new Map();
   cached.set(invite.code,invite);
   inviteCache.set(invite.guild.id,cached);
  } catch(error) { console.error("Invite cache update failed:",error); }
 });
 client.on("inviteDelete",async invite=>{
  try { inviteCache.get(invite.guild.id)?.delete(invite.code); }
  catch(error) { console.error("Invite cache deletion failed:",error); }
 });
 client.on("guildMemberAdd",async member=>{
  try {
   const before=inviteCache.get(member.guild.id)||new Map();
   const after=await member.guild.invites.fetch();
   const used=after.find(invite=>(invite.uses||0)>(before.get(invite.code)?.uses||0));
   inviteCache.set(member.guild.id,after);
   if(!used) return;
   const key=xpKey(member.guild.id,used.inviterId);
   state.invites[key]=(state.invites[key]||0)+1;
   saveState();
   await sendLog(member.guild,"audit",new EmbedBuilder().setColor(PURPLE).setTitle("🔗 Invite tracked").setDescription(member.user.tag+" joined using an invite from "+(used.inviter?.tag||"Unknown")+".").setTimestamp());
  } catch(error) { console.error("Invite tracking unavailable:",error); }
 });
 return true;
}

module.exports={registerInviteEvents};
