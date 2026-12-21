"use strict";
function createModerationLogger({client,sendLog,EmbedBuilder,PURPLE,state,saveState}) {
  async function recordMod(guildId,action,detail,actor="NOTKING",caseIdOverride=null){
    const guild=client.guilds.cache.get(guildId);
    if(!guild)return false;
    state.modCases ||= {};
    const caseId=String(caseIdOverride||(Date.now().toString(36)+Math.random().toString(36).slice(2,5))).toUpperCase();
    const record={id:caseId,guildId,action:String(action||"Moderation action").slice(0,100),detail:String(detail||"").slice(0,1500),actor:String(actor||"NOTKING").slice(0,100),at:Date.now()};
    const history=state.modCases[guildId]||(state.modCases[guildId]=[]);
    history.push(record);
    if(history.length>1000)history.splice(0,history.length-1000);
    saveState?.();
    const d=state?.globalCustomization?.studio?.moderation||{},raw=String(d.color||"").replace(/^#/,""),title=String(d.title||"📋 "+action).replaceAll("{action}",action).slice(0,256),description=String(d.description||"{detail}").replaceAll("{action}",action).replaceAll("{detail}",String(detail||""));
    const logDescription=(d.description&&!d.description.includes("{detail}")?description+"\n\n"+String(detail||""):description).slice(0,3500);
    const embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setAuthor({name:"NOTKING • MODERATION"}).setTitle(title).setDescription(logDescription).addFields({name:"Case ID",value:caseId,inline:true},{name:"Performed by",value:String(actor||"NOTKING").slice(0,256),inline:true}).setTimestamp();
    const logo=state?.globalCustomization?.logoImage;
    if(d.image&&/^https:\/\//i.test(d.image))embed.setImage(d.image);else if(logo&&/^https:\/\//i.test(logo))embed.setThumbnail(logo);
    return sendLog(guild,"audit",embed);
  }
  return {recordMod};
}
module.exports = { createModerationLogger };
