"use strict";
function createEmojiManagerHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,ButtonBuilder,ButtonStyle,EmbedBuilder,MessageFlags,StringSelectMenuBuilder,state,saveState,isBotOwner,HELP_CATEGORY_DEFS,HELP_MORE_CATEGORY_DEFS}=deps;
 const categories=[...HELP_CATEGORY_DEFS,...HELP_MORE_CATEGORY_DEFS];
 const ownerOnly=i=>Boolean(isBotOwner?.(i.user)||i.user?.id===BOT_OWNER_ID);
 const menuEmoji=e=>({id:e.id,name:e.name,animated:Boolean(e.animated)});
 function panel(guild,category=null,page=0,note=""){
  const rows=[],groups=[HELP_CATEGORY_DEFS,HELP_MORE_CATEGORY_DEFS];
  for(let k=0;k<groups.length;k++){
   const list=groups[k].filter(x=>x.key!=="owner"||true);
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("emoji-manager:category:"+k).setPlaceholder(k===0?"Choose a main Help category":"Choose a More category").addOptions(list.map(x=>({label:x.label,value:x.key,default:x.key===category})))));
  }
  const selected=categories.find(x=>x.key===category);
  const desc=["Select a Help Panel category, then choose one of the custom emojis from this server.","Your selection is saved globally and changes the Help Panel in every server."];
  if(note)desc.push(note);
  if(selected){
   const emojis=[...guild.emojis.cache.values()].sort((a,b)=>a.name.localeCompare(b.name));
   const pageSize=24,total=Math.max(1,Math.ceil(emojis.length/pageSize)),current=Math.max(0,Math.min(total-1,page));
   const opts=emojis.slice(current*pageSize,(current+1)*pageSize).map(e=>({label:(e.animated?"GIF • ":"")+e.name.slice(0,85),value:e.id,emoji:menuEmoji(e),default:state.helpEmojis?.[category]===e.toString()}));
   opts.push({label:"Use default emoji",value:"__default__",description:"Restore the built-in Help Panel emoji.",default:!state.helpEmojis?.[category]});
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("emoji-manager:pick:"+category+":"+current).setPlaceholder("Choose a custom emoji").addOptions(opts)));
   if(total>1)rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("emoji-manager:page:"+category+":"+Math.max(0,current-1)).setLabel("Previous").setStyle(ButtonStyle.Secondary).setDisabled(current===0),new ButtonBuilder().setCustomId("emoji-manager:page:"+category+":"+Math.min(total-1,current+1)).setLabel("Next").setStyle(ButtonStyle.Secondary).setDisabled(current===total-1)));
   desc.push("**Selected:** "+(state.helpEmojis?.[category]||selected.emoji));
   desc.push("**Available emojis:** "+emojis.length+" • **Page:** "+(current+1)+"/"+total);
  }
  return {embeds:[new EmbedBuilder().setColor(0x7B2CFF).setTitle("🎨 NOTKING Global Emoji Manager").setDescription(desc.join("\n\n"))],components:rows};
 }
 return async function handleEmojiManager(i){
  if(i.isChatInputCommand()&&i.commandName==="emoji-manager"){
   if(!ownerOnly(i))return i.reply({content:"Only the NOTKING bot owner can change global Help Panel emojis.",flags:MessageFlags.Ephemeral});
   if(!i.guild)return i.reply({content:"Open this panel inside the server where your custom emojis are uploaded.",flags:MessageFlags.Ephemeral});
   state.helpEmojis ||= {};
   return i.reply({...panel(i.guild),flags:MessageFlags.Ephemeral});
  }
  if(!String(i.customId||"").startsWith("emoji-manager:"))return false;
  if(!ownerOnly(i))return i.reply({content:"Only the NOTKING bot owner can change global Help Panel emojis.",flags:MessageFlags.Ephemeral});
  if(!i.guild)return i.reply({content:"Use this panel inside a server with the source emojis.",flags:MessageFlags.Ephemeral});
  state.helpEmojis ||= {};
  if(i.isStringSelectMenu()&&i.customId.startsWith("emoji-manager:category:")){
   const key=i.values[0];if(!categories.some(x=>x.key===key))return i.reply({content:"Unknown Help category.",flags:MessageFlags.Ephemeral});
   return i.update(panel(i.guild,key,0));
  }
  if(i.isStringSelectMenu()&&i.customId.startsWith("emoji-manager:pick:")){
   const [, ,category,pageText]=i.customId.split(":");if(!categories.some(x=>x.key===category))return i.reply({content:"Unknown Help category.",flags:MessageFlags.Ephemeral});
   const selected=i.values[0];
   if(selected==="__default__")delete state.helpEmojis[category];
   else{const emoji=i.guild.emojis.cache.get(selected);if(!emoji)return i.reply({content:"That emoji is no longer available in this server. Reopen the manager and choose another.",flags:MessageFlags.Ephemeral});state.helpEmojis[category]=emoji.toString();}
   saveState();return i.update(panel(i.guild,category,Number(pageText)||0,"Saved globally. The Help Panel will now use this emoji."));
  }
  if(i.isButton()&&i.customId.startsWith("emoji-manager:page:")){
   const [, ,category,pageText]=i.customId.split(":");if(!categories.some(x=>x.key===category))return i.reply({content:"Unknown Help category.",flags:MessageFlags.Ephemeral});
   return i.update(panel(i.guild,category,Number(pageText)||0));
  }
  return false;
 };
}
module.exports={createEmojiManagerHandler};
