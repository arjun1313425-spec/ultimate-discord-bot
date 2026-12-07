"use strict";

function createPollSuggestionHandler(deps) {
 const {EmbedBuilder,MessageFlags,recordMod,saveState,staff,state}=deps;
 return async function handlePollSuggestionInteraction(i) {
 if(i.customId.startsWith("poll:")){const [,id,indexText]=i.customId.split(":"),p=state["poll_"+id];if(!p)return i.reply({content:"This poll is no longer available.",flags:MessageFlags.Ephemeral});const index=Number(indexText);if(!p.options[index])return i.reply({content:"Invalid poll option.",flags:MessageFlags.Ephemeral});p.votes ||= {};p.votes[i.user.id]=index;saveState();const counts=p.options.map((_,k)=>Object.values(p.votes).filter(v=>v===k).length);const embed=EmbedBuilder.from(i.message.embeds[0]).setDescription(p.options.map((x,k)=>"**"+(k+1)+". "+x+"** — "+counts[k]+" votes").join("\n")).setFooter({text:Object.keys(p.votes).length+" voters • Votes can be changed"});await i.message.edit({embeds:[embed]});return i.reply({content:"Vote recorded. You can change it by selecting another option.",flags:MessageFlags.Ephemeral});}
 if(i.customId.startsWith("suggest:")){const [,action,id]=i.customId.split(":"),p=state["suggest_"+id];if(!p)return i.reply({content:"This suggestion is no longer available.",flags:MessageFlags.Ephemeral});if(action==="up"||action==="down"){const own=action==="up"?"up":"down",other=action==="up"?"down":"up";p[own]=[...(p[own]||[]).filter(x=>x!==i.user.id),i.user.id];p[other]=(p[other]||[]).filter(x=>x!==i.user.id);saveState();const e=EmbedBuilder.from(i.message.embeds[0]);e.setFields({name:"SUBMITTED BY",value:"<@"+p.authorId+">"},{name:"STATUS",value:p.status},{name:"VOTES",value:"👍 "+p.up.length+" • 👎 "+p.down.length});await i.message.edit({embeds:[e]});return i.reply({content:"Your vote was saved.",flags:MessageFlags.Ephemeral});}if(!staff(i.member,i.guild.id,i.guild.ownerId))return i.reply({content:"Only server staff can accept or reject suggestions.",flags:MessageFlags.Ephemeral});p.status=action==="accept"?"✅ Accepted":"❌ Rejected";saveState();const e=EmbedBuilder.from(i.message.embeds[0]);e.setFields({name:"SUBMITTED BY",value:"<@"+p.authorId+">"},{name:"STATUS",value:p.status},{name:"VOTES",value:"👍 "+p.up.length+" • 👎 "+p.down.length});await i.message.edit({embeds:[e],components:[]});recordMod(i.guild.id,"Suggestion decision",p.status+" • "+p.idea,i.user.tag);return i.reply({content:"Suggestion marked "+p.status+".",flags:MessageFlags.Ephemeral});}

 return false;
 };
}

module.exports={createPollSuggestionHandler};
