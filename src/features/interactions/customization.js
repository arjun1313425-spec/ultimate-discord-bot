"use strict";
function createCustomizationHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,ButtonBuilder,ButtonStyle,EmbedBuilder,MessageFlags,ModalBuilder,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,state,saveState,isBotOwner,HELP_CATEGORY_DEFS,HELP_MORE_CATEGORY_DEFS}=deps;
 const owner=i=>Boolean(isBotOwner?.(i.user)||i.user?.id===BOT_OWNER_ID);
 const groups=[...HELP_CATEGORY_DEFS,...HELP_MORE_CATEGORY_DEFS].filter(x=>x.key!=="owner");
 const slots=[
  ...groups.map(x=>({key:x.key,label:"Help • "+x.label,fallback:x.emoji})),
  {key:"brand",label:"Brand mark",fallback:"✦"},
  {key:"success",label:"Success",fallback:"✅"},
  {key:"error",label:"Error",fallback:"❌"},
  {key:"warning",label:"Warning",fallback:"⚠️"},
  {key:"info",label:"Information",fallback:"ℹ️"},
  {key:"loading",label:"Loading",fallback:"⏳"},
  {key:"welcome",label:"Welcome",fallback:"👋"},
  {key:"goodbye",label:"Goodbye",fallback:"🚪"},
  {key:"ticket",label:"Tickets",fallback:"🎫"},
  {key:"moderation",label:"Moderation",fallback:"🛡️"},
  {key:"music",label:"Music",fallback:"🎵"},
  {key:"games",label:"Games",fallback:"🎮"},
  {key:"premium",label:"Premium",fallback:"💎"},
  {key:"security",label:"Security",fallback:"🔐"},
  {key:"settings",label:"Settings",fallback:"⚙️"}
 ];
 let activeGuild=null;
 const current=()=>{state.globalCustomization ||= {};state.globalEmojis ||= {};return state.globalCustomization;};
 const color=()=>{const raw=String(current().embedColor||"7B2CFF").replace(/^#/,"");return /^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):0x7B2CFF;};
 const panel=(page="home",slot=null,pageNo=0,note="")=>{
  const cfg=current(),rows=[];
  const desc={
   home:"Customize NOTKING globally from Discord. Changes are saved to persistent bot data and apply across all servers where supported.",
   emojis:"Choose a UI slot, then select any custom emoji uploaded to this server. Your choice is stored globally. Help Panel category icons update immediately; common UI slots are ready for use as the bot's shared emoji library.",
   appearance:"Set the global embed colour and footer label used by NOTKING's shared embed builder.",
   branding:"Set the global brand mark used by shared NOTKING embeds. Bot username and avatar can still be changed with /botname and /botavatar."
  };
  const embed=new EmbedBuilder().setColor(color()).setTitle("🛠️ NOTKING • OWNER CUSTOMIZATION").setDescription((desc[page]||desc.home)+(note?"\n\n"+note:""));
  if(page==="home"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:emojis").setLabel("Emoji Library").setEmoji("😀").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("customize:page:appearance").setLabel("Appearance").setEmoji("🎨").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("customize:page:branding").setLabel("Branding").setEmoji("👑").setStyle(ButtonStyle.Secondary)));
   embed.addFields({name:"Global embed colour",value:"#"+String(cfg.embedColor||"7B2CFF").replace(/^#/,"").toUpperCase(),inline:true},{name:"Brand mark",value:state.globalBrandEmoji||"✦",inline:true},{name:"Custom emoji slots",value:String(Object.keys(state.globalEmojis||{}).length),inline:true});
  }else if(page==="emojis"){
   const mainSlotsAll=slots.filter(s=>HELP_CATEGORY_DEFS.some(g=>g.key===s.key&&g.key!=="owner"));
   const moreSlotsAll=slots.filter(s=>HELP_MORE_CATEGORY_DEFS.some(g=>g.key===s.key));
   // Discord string select menus allow at most 25 options. Keep every slot reachable:
   // show the first 25 in their category menus and place any overflow in Common UI.
   const mainSlots=mainSlotsAll.slice(0,25);
   const moreSlots=moreSlotsAll.slice(0,25);
   const visibleSlotKeys=new Set([...mainSlots,...moreSlots].map(s=>s.key));
   const commonSlots=slots.filter(s=>!visibleSlotKeys.has(s.key));
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:slot:main").setPlaceholder("Choose a main Help Panel category icon").addOptions(mainSlots.map(s=>({label:s.label.slice(0,100),value:s.key,description:"Current: "+String(state.globalEmojis?.[s.key]||s.fallback).slice(0,80),default:s.key===slot})))));
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:slot:more").setPlaceholder("Choose a More category icon").addOptions(moreSlots.map(s=>({label:s.label.slice(0,100),value:s.key,description:"Current: "+String(state.globalEmojis?.[s.key]||s.fallback).slice(0,80),default:s.key===slot})))));
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:slot:common").setPlaceholder("Choose a common bot UI emoji").addOptions(commonSlots.map(s=>({label:s.label.slice(0,100),value:s.key,description:"Current: "+String(state.globalEmojis?.[s.key]||s.fallback).slice(0,80),default:s.key===slot})))));
   if(slot){
    const selected=slots.find(s=>s.key===slot);
    if(selected){
     const emojis=activeGuild?[...activeGuild.emojis.cache.values()].sort((a,b)=>a.name.localeCompare(b.name)):[];
     const pageSize=24,total=Math.max(1,Math.ceil(emojis.length/pageSize)),p=Math.max(0,Math.min(total-1,pageNo));
     const options=emojis.slice(p*pageSize,(p+1)*pageSize).map(e=>({label:(e.animated?"GIF • ":"")+e.name.slice(0,80),value:e.id,emoji:{id:e.id,name:e.name,animated:Boolean(e.animated)},default:state.globalEmojis?.[slot]===e.toString()}));
     options.push({label:"Restore default",value:"__default__",description:"Use the built-in emoji for this slot.",default:!state.globalEmojis?.[slot]});
     rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:emoji:"+slot+":"+p).setPlaceholder("Select an emoji").addOptions(options)));
     if(total>1)rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:pageemoji:"+slot+":"+Math.max(0,p-1)).setLabel("Previous").setStyle(ButtonStyle.Secondary).setDisabled(p===0),new ButtonBuilder().setCustomId("customize:pageemoji:"+slot+":"+Math.min(total-1,p+1)).setLabel("Next").setStyle(ButtonStyle.Secondary).setDisabled(p===total-1),new ButtonBuilder().setCustomId("customize:page:emojis").setLabel("Back").setStyle(ButtonStyle.Secondary)));
     embed.addFields({name:"Selected slot",value:selected.label,inline:true},{name:"Current emoji",value:state.globalEmojis?.[slot]||selected.fallback,inline:true},{name:"Server emoji library",value:String(emojis.length)+" available • Page "+(p+1)+"/"+total,inline:true});
    }
   }
  }else if(page==="appearance"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:edit:appearance").setLabel("Edit embed colour & footer").setStyle(ButtonStyle.Primary)));
   embed.addFields({name:"Embed colour",value:"#"+String(cfg.embedColor||"7B2CFF").replace(/^#/,"").toUpperCase(),inline:true},{name:"Footer label",value:cfg.footerText||"NOTKING • Premium Server Suite",inline:true});
  }else if(page==="branding"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:edit:branding").setLabel("Edit global brand mark").setStyle(ButtonStyle.Primary)));
   embed.addFields({name:"Global brand mark",value:state.globalBrandEmoji||"✦"},{name:"Bot username / avatar",value:"Use /botname and /botavatar. These change the actual global Discord bot profile."});
  }
  if(page==="emojis"&&slot){if(!rows.some(r=>r.components?.some(c=>c.data?.custom_id?.startsWith("customize:pageemoji:"))))rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:home").setLabel("Dashboard Home").setStyle(ButtonStyle.Secondary)));}else if(page!=="home")rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:home").setLabel("Dashboard Home").setStyle(ButtonStyle.Secondary)));
  return {embeds:[embed],components:rows};
 };
 return async function handleCustomization(i){
  const customId=String(i.customId||"");
  if(i.isChatInputCommand?.()&&i.commandName==="customize"){
   if(!owner(i))return i.reply({content:"🔒 Only the NOTKING bot owner can open this dashboard.",flags:MessageFlags.Ephemeral});
   if(!i.guild)return i.reply({content:"Run /customize in a server where NOTKING can access your custom emojis.",flags:MessageFlags.Ephemeral});
   activeGuild=i.guild;current();
   return i.reply({...panel("home"),flags:MessageFlags.Ephemeral});
  }
  if(!customId.startsWith("customize:"))return false;
  if(!owner(i))return i.reply({content:"🔒 Only the NOTKING bot owner can change global bot customization.",flags:MessageFlags.Ephemeral});
  if(!i.guild)return i.reply({content:"Use this dashboard in a server where NOTKING can access your custom emojis.",flags:MessageFlags.Ephemeral});
  activeGuild=i.guild;current();
  if(i.isButton()&&customId.startsWith("customize:page:"))return i.update(panel(customId.split(":")[2]||"home"));
  if(i.isStringSelectMenu()&&(customId==="customize:slot:main"||customId==="customize:slot:more"||customId==="customize:slot:common")){
   const slot=i.values[0];if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   return i.update(panel("emojis",slot,0));
  }
  if(i.isStringSelectMenu()&&customId.startsWith("customize:emoji:")){
   const [, ,slot,pageText]=customId.split(":");if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   const picked=i.values[0];
   if(picked==="__default__")delete state.globalEmojis[slot];
   else{const emoji=i.guild.emojis.cache.get(picked);if(!emoji)return i.reply({content:"That emoji is no longer available. Reopen the dashboard and choose another.",flags:MessageFlags.Ephemeral});state.globalEmojis[slot]=emoji.toString();}
   saveState();return i.update(panel("emojis",slot,Number(pageText)||0,"Saved globally."));
  }
  if(i.isButton()&&customId.startsWith("customize:pageemoji:")){
   const [, ,slot,pageText]=customId.split(":");if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   return i.update(panel("emojis",slot,Number(pageText)||0));
  }
  if(i.isButton()&&customId==="customize:edit:appearance"){
   const cfg=current(),modal=new ModalBuilder().setCustomId("customize:modal:appearance").setTitle("Global Appearance");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Embed colour (hex, e.g. 7B2CFF)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(7).setValue(String(cfg.embedColor||"7B2CFF"))),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("footer").setLabel("Global embed footer text").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(100).setValue(String(cfg.footerText||"NOTKING • Premium Server Suite"))));
   return i.showModal(modal);
  }
  if(i.isButton()&&customId==="customize:edit:branding"){
   const modal=new ModalBuilder().setCustomId("customize:modal:branding").setTitle("Global Brand Mark");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Unicode or custom emoji").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(80).setValue(String(state.globalBrandEmoji||"✦"))));
   return i.showModal(modal);
  }
  if(i.isModalSubmit()&&customId==="customize:modal:appearance"){
   const colorValue=i.fields.getTextInputValue("color").trim().replace(/^#/,""),footer=i.fields.getTextInputValue("footer").trim();
   if(!/^[0-9a-f]{6}$/i.test(colorValue))return i.reply({content:"Enter a valid 6-digit hex colour, such as 7B2CFF.",flags:MessageFlags.Ephemeral});
   if(!footer)return i.reply({content:"Footer text cannot be empty.",flags:MessageFlags.Ephemeral});
   current().embedColor=colorValue.toUpperCase();current().footerText=footer.slice(0,100);saveState();
   return i.reply({...panel("appearance",null,0,"Global appearance saved. New shared embeds will use these settings."),flags:MessageFlags.Ephemeral});
  }
  if(i.isModalSubmit()&&customId==="customize:modal:branding"){
   const emoji=i.fields.getTextInputValue("emoji").trim();if(!emoji)return i.reply({content:"Enter an emoji or use ✦.",flags:MessageFlags.Ephemeral});
   state.globalBrandEmoji=emoji;saveState();return i.reply({...panel("branding",null,0,"Global brand mark saved."),flags:MessageFlags.Ephemeral});
  }
  return false;
 };
}
module.exports={createCustomizationHandler};
