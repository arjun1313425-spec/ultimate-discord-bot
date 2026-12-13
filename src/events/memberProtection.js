"use strict";

function registerMemberProtectionEvents({client,getCfg,state,saveState,sendLog,premiumEmbed,recordMod,EmbedBuilder}) {
 if(!client||typeof getCfg!=="function"||!state||typeof saveState!=="function"||typeof sendLog!=="function"||typeof premiumEmbed!=="function"||typeof recordMod!=="function"||!EmbedBuilder) throw new TypeError("Member protection dependencies are required");
 client.on("guildMemberAdd",async member=>{
  try {
   const cfg=getCfg(member.guild.id);
   // Trusted companion AI voice bot: exempt it from automated join protections.
   if(member.id==="1581679038567686268")return;
   if(cfg.guard?.raid) {
    const key="raid_"+member.guild.id,now=Date.now(),windowMs=(cfg.raidWindowSeconds||20)*1000;
    const hits=(state[key]||[]).filter(timestamp=>now-timestamp<windowMs);
    hits.push(now);state[key]=hits;
    const threshold=cfg.raidThreshold||8,duration=(cfg.raidLockdownMinutes||10)*60000;
    if(hits.length>=threshold&&(!state.raidLocks[member.guild.id]||state.raidLocks[member.guild.id].expiresAt<Date.now())) {
     state.raidLocks[member.guild.id]={previous:member.guild.verificationLevel,expiresAt:Date.now()+duration};
     saveState();
     await member.guild.setVerificationLevel(3,"NOTKING anti-raid: join flood").catch(error=>console.error("Anti-raid lockdown failed:",error));
     await sendLog(member.guild,"audit",premiumEmbed(member.guild.id,"🚨 ANTI-RAID LOCKDOWN","Detected "+hits.length+" joins within "+(cfg.raidWindowSeconds||20)+" seconds. Verification raised to High for "+(cfg.raidLockdownMinutes||10)+" minutes."));
     recordMod(member.guild.id,"Anti-raid lockdown","Join flood detected; verification raised to High");
    }
   }
   if(cfg.minAccountAgeDays>0) {
    const age=(Date.now()-member.user.createdTimestamp)/86400000;
    if(age<cfg.minAccountAgeDays) {
     await member.send("You were removed from "+member.guild.name+" because your Discord account is newer than the server's minimum account age.").catch(()=>{});
     await member.kick("Anti-new-account protection: account younger than "+cfg.minAccountAgeDays+" days").catch(()=>{});
     await sendLog(member.guild,"all",new EmbedBuilder().setColor(0xE74C3C).setTitle("🛡️ New-account protection").setDescription("Removed "+member.user.tag+" (account age: "+Math.floor(age)+" days).").setTimestamp());
    }
   }
  } catch(error) { console.error("Member protection error:",error); }
 });
 client.on("guildMemberUpdate",async(oldMember,newMember)=>{
  try {
   const cfg=getCfg(newMember.guild.id);
   const protection=cfg.nicknameProtection||{enabled:Boolean(cfg.guard?.nickname),words:["fuck","shit","bitch","asshole","cunt"]};
   if(protection.enabled&&oldMember.nickname!==newMember.nickname&&newMember.nickname&&protection.words?.some(word=>word&&newMember.nickname.toLowerCase().includes(word))) {
    if(newMember.manageable)await newMember.setNickname(oldMember.nickname||null,"NOTKING nickname protection").catch(error=>console.error("Nickname restore failed:",error));
    recordMod(newMember.guild.id,"Nickname protection",newMember.user.tag+" attempted a blocked nickname","NOTKING");
    await sendLog(newMember.guild,"all",premiumEmbed(newMember.guild.id,"🛡️ NICKNAME PROTECTION","Restored "+newMember.user+"’s previous nickname because it contained a blocked term."));
   }
  } catch(error) { console.error("Member update protection failed:",error); }
 });
 return true;
}
module.exports={registerMemberProtectionEvents};
