"use strict";
function createGiveawayFeature({state,saveState,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,recordMod}) {
  state.giveaways ||= {};
  const entrantsOf = entry => Array.isArray(entry.entrants) ? entry.entrants : [];
  const endingGiveaways = new Set();
  function components(id,ended=false) {
    return [
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("giveaway:enter:"+id).setLabel("Enter Giveaway").setEmoji("🎉").setStyle(ButtonStyle.Success).setDisabled(ended),
        new ButtonBuilder().setCustomId("giveaway:leave:"+id).setLabel("Leave").setStyle(ButtonStyle.Secondary).setDisabled(ended)
      ),
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("giveaway:reroll:"+id).setLabel("Reroll Winner").setEmoji("🔄").setStyle(ButtonStyle.Primary).setDisabled(!ended),
        new ButtonBuilder().setCustomId("giveaway:end:"+id).setLabel("End Early").setStyle(ButtonStyle.Danger).setDisabled(ended)
      )
    ];
  }
  function buildEmbed(entry) {
    const count=entrantsOf(entry).length;
    const endAt=Math.floor((entry.ended?(entry.endedAt||Date.now()):entry.ends)/1000);
    const prize=String(entry.prize||"Mystery prize").slice(0,240);
    const details=String(entry.description||"").trim().slice(0,1800);
    const embed=new EmbedBuilder()
      .setColor(entry.ended?0x64748B:0x7C3AED)
      .setAuthor({name:entry.ended?"GIVEAWAY • FINISHED":"NOTKING GIVEAWAY",iconURL:undefined})
      .setTitle((entry.ended?"🏁 ":"🎉 ")+prize)
      .setDescription(
        (entry.ended
          ?"**This giveaway has ended.** Thanks to everyone who took part!"
          :"**A prize is up for grabs!** React with 🎉 below to enter the community giveaway.")+
        (details?"\n\n"+details:"")+
        (entry.ended?"":"\n\n━━━━━━━━━━━━━━━━━━━━\n🎟️ **How to enter**\nReact with **🎉** below to enter. Remove your reaction to withdraw before the draw.")
      )
      .addFields(
        {name:"🏆 WINNERS",value:"**"+String(entry.winners||1)+"**",inline:true},
        {name:"👥 ENTRIES",value:"**"+String(count)+"**",inline:true},
        {name:entry.ended?"🏁 ENDED":"⏳ ENDS",value:"<t:"+endAt+":R>",inline:true},
        {name:"👑 HOST",value:"<@"+entry.hostId+">",inline:true}
      )
      .setFooter({text:entry.ended?"Giveaway complete • NOTKING":"Good luck everyone • NOTKING"})
      .setTimestamp(entry.createdAt?new Date(entry.createdAt):new Date());
    if(entry.image&&/^https:\/\//i.test(entry.image))embed.setImage(entry.image);
    if(entry.ended)embed.addFields({
      name:"🎊 WINNER"+((entry.winnerIds?.length||0)===1?"":"S"),
      value:entry.winnerIds?.length?entry.winnerIds.map(id=>"<@"+id+">").join(", "):"No valid entries this time.",
      inline:false
    });
    return embed;
  }
  async function refresh(entry,id,guild) {
    const channel=await guild.channels.fetch(entry.channelId).catch(()=>null);
    const message=channel?.isTextBased()?await channel.messages.fetch(id).catch(()=>null):null;
    if(!message)return null;
    await message.edit({embeds:[buildEmbed(entry)],components:components(id,entry.ended)});
    return {channel,message};
  }
  async function createGiveaway({guild,channel,host,prize,minutes,winners,description,image}) {
    const entry={guildId:guild.id,channelId:channel.id,hostId:host.id,prize,description:description||"",image:image||null,winners:winners||1,createdAt:Date.now(),ends:Date.now()+minutes*60000,entrants:[],ended:false,winnerIds:[]};
    const message=await channel.send({embeds:[buildEmbed(entry)]});
    state.giveaways[message.id]=entry;
    saveState();
    await message.react("🎉");
    await message.edit({components:components(message.id,false)});
    return message;
  }
  async function drawWinners(entry,count) {
    const pool=[...new Set(entrantsOf(entry))],winners=[];
    while(pool.length&&winners.length<count)winners.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    return winners;
  }
  async function endGiveaway(messageId,guild) {
    const entry=state.giveaways[messageId];
    if(!entry||entry.ended||endingGiveaways.has(messageId))return false;
    endingGiveaways.add(messageId);
    try {
      const result=await refresh(entry,messageId,guild);
      // Keep the giveaway pending if Discord cannot currently fetch its message.
      // The recovery scheduler will retry instead of silently ending without a draw.
      if(!result)return false;
      entry.ended=true;entry.endedAt=Date.now();entry.winnerIds=await drawWinners(entry,entry.winners||1);saveState();
      await result.message.edit({embeds:[buildEmbed(entry)],components:components(messageId,true)});
      // Winners are displayed on the original giveaway message; do not post a second message.
      recordMod(entry.guildId,"Giveaway ended",entry.prize);
      return true;
    } finally {
      endingGiveaways.delete(messageId);
    }
  }
  async function processDueGiveaways(resolveGuild) {
    let endedCount=0;
    for(const [id,entry] of Object.entries(state.giveaways||{})) {
      if(entry.ended||Number(entry.ends)>Date.now())continue;
      const guild=await resolveGuild(entry.guildId);
      if(!guild)continue;
      if(await endGiveaway(id,guild))endedCount++;
    }
    return endedCount;
  }
  async function rerollGiveaway(messageId,guild) {
    const entry=state.giveaways[messageId];if(!entry||!entry.ended)return {ok:false,reason:"This giveaway has not ended or could not be found."};
    const previous=entry.winnerIds||[];
    const pool=entrantsOf(entry).filter(id=>!previous.includes(id));
    if(!pool.length)return {ok:false,reason:"There are no additional eligible entrants to reroll."};
    const winner=pool[Math.floor(Math.random()*pool.length)],updated=previous.slice();if(updated.length)updated[0]=winner;else updated.push(winner);entry.winnerIds=updated;saveState();
    const channel=await guild.channels.fetch(entry.channelId).catch(()=>null);
    if(channel?.isTextBased())await channel.send({content:"🔄 New giveaway winner for **"+entry.prize+"**: <@"+winner+">!",allowedMentions:{users:[winner]}});
    await refresh(entry,messageId,guild);
    return {ok:true,winner};
  }
  async function handleReaction(reaction,user,added=true) {
    if(user?.bot)return false;
    try {
      if(reaction.partial)reaction=await reaction.fetch();
      if(reaction.emoji?.name!=="🎉"||!reaction.message?.guildId)return false;
      const id=reaction.message.id,entry=state.giveaways[id];
      if(!entry||entry.guildId!==reaction.message.guildId||entry.ended||Number(entry.ends)<=Date.now())return false;
      const list=entrantsOf(entry),at=list.indexOf(user.id);
      if(added&&at<0)list.push(user.id);
      if(!added&&at>=0)list.splice(at,1);
      entry.entrants=list;saveState();
      await reaction.message.edit({embeds:[buildEmbed(entry)]}).catch(()=>{});
      return true;
    } catch(error) { console.error("[giveaway] Reaction entry update failed:",error);return false; }
  }
  async function handleButton(i) {
    if(!i.isButton()||!i.customId.startsWith("giveaway:"))return false;
    const [,action,id]=i.customId.split(":");
    const entry=state.giveaways[id];
    if(!entry||entry.guildId!==i.guildId)return i.reply({content:"This giveaway could not be found.",ephemeral:true});
    if(action==="enter"||action==="leave") {
      if(entry.ended||entry.ends<=Date.now())return i.reply({content:"🏁 This giveaway has ended. Check the post for the winner(s).",ephemeral:true});
      if(action==="enter"&&i.user.bot)return i.reply({content:"Bots cannot enter giveaways.",ephemeral:true});
      const list=entrantsOf(entry),at=list.indexOf(i.user.id);
      if(action==="enter"&&at<0)list.push(i.user.id);
      if(action==="leave"&&at>=0)list.splice(at,1);
      entry.entrants=list;saveState();
      const channel=await i.guild.channels.fetch(entry.channelId).catch(()=>null),message=channel?.isTextBased()?await channel.messages.fetch(id).catch(()=>null):null;
      if(message)await message.edit({embeds:[buildEmbed(entry)],components:components(id,false)}).catch(()=>{});
      return i.reply({content:action==="enter"?(at<0?"🎉 You're entered! Good luck.":"You're already entered."):(at>=0?"Your entry has been removed.":"You weren't entered."),ephemeral:true});
    }
    if(action==="end"||action==="reroll") {
      const allowed=i.user.id===entry.hostId||i.memberPermissions?.has?.("ManageGuild")||i.memberPermissions?.has?.("Administrator");
      if(!allowed)return i.reply({content:"Only the giveaway host or a server manager can use this control.",ephemeral:true});
      if(action==="end") {
        if(entry.ended)return i.reply({content:"This giveaway has already ended.",ephemeral:true});
        await i.deferReply({ephemeral:true});
        await endGiveaway(id,i.guild);
        return i.editReply("Giveaway ended and winner(s) selected.");
      }
      await i.deferReply({ephemeral:true});
      const result=await rerollGiveaway(id,i.guild);
      return i.editReply(result.ok?"New winner selected: <@"+result.winner+">":"❌ "+result.reason);
    }
    return i.reply({content:"Unknown giveaway action.",ephemeral:true});
  }
  function dashboardPayload(guildId,page=0) {
    const all=Object.entries(state.giveaways||{}).filter(([,g])=>g.guildId===guildId).sort((a,b)=>(b[1].createdAt||0)-(a[1].createdAt||0));
    const active=all.filter(([,g])=>!g.ended&&g.ends>Date.now()).length,ended=all.length-active,totalPages=Math.max(1,Math.ceil(all.length/4));
    page=Math.max(0,Math.min(totalPages-1,Number(page)||0));
    const items=all.slice(page*4,page*4+4);
    const embed=new EmbedBuilder().setColor(0x8B5CF6).setTitle("🎉 NOTKING • GIVEAWAY DASHBOARD").setDescription("Manage every giveaway in this server from one place. Refresh the dashboard, end a giveaway early, or reroll a finished giveaway.")
      .addFields({name:"🟢 Active",value:String(active),inline:true},{name:"🏁 Ended",value:String(ended),inline:true},{name:"🎁 Total",value:String(all.length),inline:true})
      .setTimestamp();
    const rows=[];
    if(!items.length)embed.addFields({name:"No giveaways yet",value:"Start one with **/giveaway**. It will appear here automatically."});
    for(const [id,g] of items){
      const isActive=!g.ended&&g.ends>Date.now(),count=entrantsOf(g).length,link="https://discord.com/channels/"+guildId+"/"+g.channelId+"/"+id;
      embed.addFields({name:(isActive?"🟢 ":"🏁 ")+String(g.prize||"Giveaway").slice(0,230),value:"**Status:** "+(isActive?"Ends <t:"+Math.floor(g.ends/1000)+":R>":"Ended")+"\n**Entries:** "+count+" • **Winners:** "+(g.winners||1)+"\n**Channel:** <#"+g.channelId+"> • [Open giveaway]("+link+")"});
      if(isActive)rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("giveawaydash:end:"+id+":"+page).setLabel("End: "+String(g.prize||"Giveaway").slice(0,45)).setStyle(ButtonStyle.Danger)));
      else if(g.ended)rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("giveawaydash:reroll:"+id+":"+page).setLabel("Reroll: "+String(g.prize||"Giveaway").slice(0,45)).setStyle(ButtonStyle.Secondary)));
    }
    rows.push(new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("giveawaydash:prev:"+page).setLabel("◀ Previous").setStyle(ButtonStyle.Secondary).setDisabled(page===0),
      new ButtonBuilder().setCustomId("giveawaydash:refresh:"+page).setLabel("Refresh").setEmoji("🔄").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("giveawaydash:next:"+page).setLabel("Next ▶").setStyle(ButtonStyle.Secondary).setDisabled(page>=totalPages-1)
    ));
    return {embeds:[embed],components:rows};
  }
  async function handleDashboardButton(i) {
    if(!i.isButton()||!i.customId.startsWith("giveawaydash:"))return false;
    const parts=i.customId.split(":"),action=parts[1],target=parts[2],page=Number(parts[3]??parts[2])||0;
    const allowed=i.user.id===i.guild?.ownerId||i.memberPermissions?.has?.("ManageGuild")||i.memberPermissions?.has?.("Administrator");
    if(!allowed)return i.reply({content:"🔒 You need Manage Server permission to manage giveaways.",ephemeral:true});
    if(action==="page"||action==="refresh")return i.update(dashboardPayload(i.guildId,Number(target)||0));
    if(action==="prev"||action==="next")return i.update(dashboardPayload(i.guildId,Math.max(0,Number(target)||0)+(action==="prev"?-1:1)));
    await i.deferUpdate();
    if(action==="end"){const entry=state.giveaways[target];if(entry&&entry.guildId===i.guildId&&!entry.ended)await endGiveaway(target,i.guild);}
    else if(action==="reroll"){const entry=state.giveaways[target];if(entry?.guildId===i.guildId&&entry.ended)await rerollGiveaway(target,i.guild);}
    return i.editReply(dashboardPayload(i.guildId,page));
  }
  return {createGiveaway,endGiveaway,rerollGiveaway,handleButton,handleReaction,dashboardPayload,handleDashboardButton,processDueGiveaways};
}
module.exports = { createGiveawayFeature };
