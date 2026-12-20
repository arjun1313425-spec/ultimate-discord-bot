"use strict";
function createCustomizationHandler(deps){
 const {ActionRowBuilder,BOT_OWNER_ID,ButtonBuilder,ButtonStyle,EmbedBuilder,MessageFlags,ModalBuilder,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,state,saveState,isBotOwner,HELP_CATEGORY_DEFS,HELP_MORE_CATEGORY_DEFS,client,imageData}=deps;
 const owner=i=>Boolean(isBotOwner?.(i.user)||i.user?.id===BOT_OWNER_ID);
 const uniqueByKey=items=>[...new Map(items.map(x=>[x.key,x])).values()];
 const groups=uniqueByKey([...HELP_CATEGORY_DEFS,...HELP_MORE_CATEGORY_DEFS].filter(x=>x.key!=="owner"));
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
 const panelDrafts=new Map();
 const panelChoices=[{key:"help",label:"Help panel"},{key:"tickets",label:"Ticket panel"},{key:"application",label:"Staff application panel"},{key:"mention",label:"Bot mention panel"},{key:"minecraft",label:"Minecraft status panel"}];
 const studioChoices=[{key:"branding",label:"Branding"},{key:"panels",label:"All panels"},{key:"welcome",label:"Welcome"},{key:"goodbye",label:"Goodbye"},{key:"moderation",label:"Moderation"},{key:"announcements",label:"Announcements"},{key:"music",label:"Music"},{key:"tickets",label:"Tickets"},{key:"games",label:"Games"},{key:"leveling",label:"Leveling"}];
 const studioDrafts=new Map();
 const panelDesign=key=>current().panels?.[key]||{};
 const current=()=>{state.globalCustomization ||= {};state.globalEmojis ||= {};return state.globalCustomization;};
 const color=()=>{const raw=String(current().embedColor||"7B2CFF").replace(/^#/,"");return /^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):0x7B2CFF;};
 const panel=(page="home",slot=null,pageNo=0,note="")=>{
  const cfg=current(),rows=[];
  const desc={
   home:"Customize NOTKING globally from Discord. Changes are saved to persistent bot data and apply across all servers where supported.",
   emojis:"Choose a UI slot, then select any custom emoji uploaded to this server. Your choice is stored globally. Help Panel category icons update immediately; common UI slots are ready for use as the bot's shared emoji library.",
   appearance:"Set the global embed colour used by NOTKING's shared embed builder.",
   branding:"Set the global brand mark used by shared NOTKING embeds. Manage the actual bot username, application description and avatar from the Global Bot Profile page.",
   profile:"Change NOTKING’s real Discord username, application description and avatar globally. These changes affect the bot profile across every server, not just the server where this dashboard is opened.",
   panels:"Choose a panel, edit its title, description and colour, preview the changes, then save globally. Reset an individual panel to its built-in design at any time. Changes affect newly generated or refreshed panels; existing messages are not bulk-edited.",
   studio:"Edit global titles, descriptions, colours and images. In Button/category overrides use key=label (for example music:pause=Play). Use emoji:general=🎫 for ticket category icons, field:✦ SUPPORT RESPONSE=Response|Your text for panel fields, layout=compact for music or layout=select for tickets. Use {content}, {message}, {details}, {user}, {level}, {server}, {channel} and {title} placeholders where relevant."
  };
  const embed=new EmbedBuilder().setColor(color()).setTitle("🛠️ NOTKING • OWNER CUSTOMIZATION").setDescription((desc[page]||desc.home)+(note?"\n\n"+note:""));
  if(page==="home"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:emojis").setLabel("Emoji Library").setEmoji("😀").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("customize:page:appearance").setLabel("Appearance").setEmoji("🎨").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("customize:page:branding").setLabel("Branding").setEmoji("👑").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("customize:page:panels").setLabel("Panel Designer").setEmoji("🧩").setStyle(ButtonStyle.Success)));
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:studio").setLabel("Global Customization Studio").setEmoji("🌐").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("customize:page:profile").setLabel("Global Bot Profile").setEmoji("🤖").setStyle(ButtonStyle.Primary)));
   embed.addFields({name:"Global embed colour",value:"#"+String(cfg.embedColor||"7B2CFF").replace(/^#/,"").toUpperCase(),inline:true},{name:"Brand mark",value:state.globalBrandEmoji||"✦",inline:true},{name:"Custom emoji slots",value:String(Object.keys(state.globalEmojis||{}).length),inline:true},{name:"Customized panels",value:String(Object.keys(cfg.panels||{}).filter(k=>cfg.panels[k]&&Object.values(cfg.panels[k]).some(v=>v!==null&&v!=="")).length)+" / "+panelChoices.length,inline:true},{name:"Dashboard access",value:"Owner-only • Changes saved persistently",inline:true});
  }else if(page==="emojis"){
   const mainSlotsAll=uniqueByKey(slots.filter(s=>HELP_CATEGORY_DEFS.some(g=>g.key===s.key&&g.key!=="owner")));
   const moreSlotsAll=uniqueByKey(slots.filter(s=>HELP_MORE_CATEGORY_DEFS.some(g=>g.key===s.key)));
   // Discord string select menus allow at most 25 options. Keep every slot reachable:
   // show the first 25 in their category menus and place any overflow in Common UI.
   const mainSlots=mainSlotsAll.slice(0,25);
   const moreSlots=moreSlotsAll.slice(0,25);
   const visibleSlotKeys=new Set([...mainSlots,...moreSlots].map(s=>s.key));
   const commonSlots=uniqueByKey(slots.filter(s=>!visibleSlotKeys.has(s.key)));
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
     const savedAsset=state.globalEmojiAssets?.[slot];if(savedAsset?.imageData)embed.setThumbnail("attachment://notking-emoji-"+slot+"."+(savedAsset.extension||"png"));else if(savedAsset?.url)embed.setThumbnail(savedAsset.url);
     embed.addFields({name:"Selected slot",value:selected.label,inline:true},{name:"Current emoji",value:state.globalEmojis?.[slot]||selected.fallback,inline:true},{name:"Server emoji library",value:String(emojis.length)+" available • Page "+(p+1)+"/"+total,inline:true});
    }
   }
  }else if(page==="studio"){
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:studio:select").setPlaceholder("Choose a customization category").addOptions(studioChoices.map(x=>({label:x.label,value:x.key,description:"Edit global "+x.label.toLowerCase()})))));
   embed.addFields({name:"Available categories",value:studioChoices.map(x=>"• **"+x.label+"**").join("\n")},{name:"How it works",value:"Choose a category, edit its title, description, colour, image and controls, preview, then Save globally. Use normal Discord text styling. Existing posts remain unchanged."});
  }else if(page==="panels"){
   rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("customize:panel:select").setPlaceholder("Choose a panel to customize").addOptions(panelChoices.map(p=>({label:p.label,value:p.key,description:"Edit global "+p.label.toLowerCase()})))));
   const selected=slot&&panelChoices.find(p=>p.key===slot);
   if(selected){const d=panelDesign(slot),isCustomized=Boolean(d.title||d.description||d.color);embed.addFields({name:"Selected panel",value:selected.label},{name:"Design status",value:isCustomized?"Customized":"Using built-in design",inline:true},{name:"Current title",value:String(d.title||"Built-in title").slice(0,1024)},{name:"Current description",value:String(d.description||"Built-in description").slice(0,1024)},{name:"Current colour",value:"#"+String(d.color||current().embedColor||"7B2CFF").replace(/^#/,"").toUpperCase(),inline:true},{name:"How changes apply",value:"Saved designs apply to newly generated panels and supported refresh actions. Previously posted messages are not automatically edited."});rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:panel:edit:"+slot).setLabel("Edit design").setEmoji("✏️").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("customize:panel:reset:"+slot).setLabel("Reset panel").setEmoji("↩️").setStyle(ButtonStyle.Danger).setDisabled(!isCustomized)));}
  }else if(page==="appearance"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:edit:appearance").setLabel("Edit embed colour").setStyle(ButtonStyle.Primary)));
   embed.addFields({name:"Embed colour",value:"#"+String(cfg.embedColor||"7B2CFF").replace(/^#/,"").toUpperCase(),inline:true});
  }else if(page==="branding"){
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:edit:branding").setLabel("Edit global brand mark").setStyle(ButtonStyle.Primary)));
   embed.addFields({name:"Global brand mark",value:state.globalBrandEmoji||"✦"},{name:"Bot profile",value:"Use the Global Bot Profile page to edit the actual Discord username, application description and avatar across all servers."});
  }else if(page==="profile"){
   const app=client.application,bot=client.user;
   embed.addFields({name:"Current username",value:String(bot?.username||"Unavailable"),inline:true},{name:"Current application description",value:String(app?.description||"No description set").slice(0,1000)},{name:"Current avatar",value:bot?.displayAvatarURL?.({size:256})||"Unavailable"});
   rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:edit:profile").setLabel("Edit Global Bot Profile").setEmoji("✏️").setStyle(ButtonStyle.Primary)));
  }
  if(page==="emojis"&&slot){if(!rows.some(r=>r.components?.some(c=>c.data?.custom_id?.startsWith("customize:pageemoji:"))))rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:home").setLabel("Dashboard Home").setStyle(ButtonStyle.Secondary)));}else if(page!=="home")rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:page:home").setLabel("Dashboard Home").setStyle(ButtonStyle.Secondary)));
  const savedAsset=slot?state.globalEmojiAssets?.[slot]:null;const files=savedAsset?.imageData?[{attachment:Buffer.from(savedAsset.imageData,"base64"),name:"notking-emoji-"+slot+"."+(savedAsset.extension||"png")}]:[];
  return {embeds:[embed],components:rows,...(files.length?{files}:{})};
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
  if(i.isStringSelectMenu()&&customId==="customize:studio:select"){
   const key=i.values[0],choice=studioChoices.find(x=>x.key===key);if(!choice)return i.reply({content:"Unknown customization category.",flags:MessageFlags.Ephemeral});
   const d=current().studio?.[key]||{},modal=new ModalBuilder().setCustomId("customize:studio:modal:"+key).setTitle(("Edit "+choice.label).slice(0,45));
   const title=new TextInputBuilder().setCustomId("title").setLabel("Title (blank = default)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(256);
   const description=new TextInputBuilder().setCustomId("description").setLabel("Description (blank = default)").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(3500);
   const colour=new TextInputBuilder().setCustomId("color").setLabel("Hex colour (leave blank for default)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7);
   const image=new TextInputBuilder().setCustomId("image").setLabel("Logo / image URL (HTTPS, optional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500);const controls=new TextInputBuilder().setCustomId("controls").setLabel("Overrides (key=label; layout=compact)").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(1000);if(d.title)title.setValue(String(d.title));if(d.description)description.setValue(String(d.description));if(d.color)colour.setValue(String(d.color));if(d.image)image.setValue(String(d.image));if(d.buttons)controls.setValue(Object.entries(d.buttons).map(([k,v])=>k+"="+v).join("\n"));
   modal.addComponents(new ActionRowBuilder().addComponents(title),new ActionRowBuilder().addComponents(description),new ActionRowBuilder().addComponents(colour),new ActionRowBuilder().addComponents(image),new ActionRowBuilder().addComponents(controls));return i.showModal(modal);
  }
  if(i.isModalSubmit()&&customId.startsWith("customize:studio:modal:")){
   const key=customId.split(":")[3],choice=studioChoices.find(x=>x.key===key);if(!choice)return i.reply({content:"Unknown category.",flags:MessageFlags.Ephemeral});
   const title=i.fields.getTextInputValue("title").trim(),description=i.fields.getTextInputValue("description").trim(),colorValue=i.fields.getTextInputValue("color").trim().replace(/^#/,""),imageValue=i.fields.getTextInputValue("image").trim(),controlsText=i.fields.getTextInputValue("controls").trim();
   if(colorValue&&!/^[0-9a-f]{6}$/i.test(colorValue))return i.reply({content:"Enter a valid 6-digit hex colour.",flags:MessageFlags.Ephemeral});if(imageValue&&!/^https:\/\//i.test(imageValue))return i.reply({content:"Image URLs must start with https://.",flags:MessageFlags.Ephemeral});const buttons={};for(const line of controlsText.split(/\r?\n/)){if(!line.trim())continue;const pos=line.indexOf("=");if(pos<1)return i.reply({content:"Use one override per line in key=label format.",flags:MessageFlags.Ephemeral});buttons[line.slice(0,pos).trim()]=line.slice(pos+1).trim().slice(0,80);}
   const design={title:title||null,description:description||null,color:colorValue?colorValue.toUpperCase():null,image:imageValue||null,buttons};studioDrafts.set(i.user.id,{key,design});
   const preview=new EmbedBuilder().setColor(parseInt((design.color||current().embedColor||"7B2CFF").replace(/^#/,""),16)||0x7B2CFF).setTitle(design.title||choice.label).setDescription(design.description||"The feature's built-in description will be used.");if(design.image)preview.setThumbnail(design.image);
   return i.reply({content:"**Preview only — nothing saved yet.** Save this category globally or discard the draft.",embeds:[preview],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:studio:save:"+key).setLabel("Save globally").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("customize:studio:discard").setLabel("Discard").setStyle(ButtonStyle.Secondary))],flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&customId==="customize:studio:discard"){studioDrafts.delete(i.user.id);return i.update({content:"Changes discarded.",embeds:[],components:[]});}
  if(i.isButton()&&customId.startsWith("customize:studio:save:")){
   const key=customId.split(":")[3],draft=studioDrafts.get(i.user.id);if(!draft||draft.key!==key)return i.reply({content:"This preview expired. Please reopen the category.",flags:MessageFlags.Ephemeral});
   current().studio||={};current().studio[key]=draft.design;if(key==="branding"){current().logoImage=draft.design.image||null;}studioDrafts.delete(i.user.id);saveState();
   return i.update({content:"Saved globally. Settings are stored for the **"+(studioChoices.find(x=>x.key===key)?.label||key)+"** category. Button labels use keys such as music:pause, ticket:claim, or ticket category keys. Image URLs must use HTTPS. Existing messages remain unchanged.",embeds:[],components:[]});
  }
  if(i.isStringSelectMenu()&&customId==="customize:panel:select"){const key=i.values[0];if(!panelChoices.some(p=>p.key===key))return i.reply({content:"Unknown panel.",flags:MessageFlags.Ephemeral});return i.update(panel("panels",key));}
  if(i.isButton()&&customId.startsWith("customize:panel:reset:")){const key=customId.split(":")[3];if(!panelChoices.some(p=>p.key===key))return i.reply({content:"Unknown panel.",flags:MessageFlags.Ephemeral});if(current().panels)delete current().panels[key];saveState();return i.update(panel("panels",key,0,"Restored the built-in design for this panel."));}
  if(i.isButton()&&customId.startsWith("customize:panel:edit:")){const key=customId.split(":")[3],choice=panelChoices.find(p=>p.key===key);if(!choice)return i.reply({content:"Unknown panel.",flags:MessageFlags.Ephemeral});const d=panelDesign(key),titleInput=new TextInputBuilder().setCustomId("title").setLabel("Panel title").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(256),descriptionInput=new TextInputBuilder().setCustomId("description").setLabel("Panel description").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(3500),colorInput=new TextInputBuilder().setCustomId("color").setLabel("Hex colour (e.g. 7B2CFF)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7);if(d.title)titleInput.setValue(String(d.title));if(d.description)descriptionInput.setValue(String(d.description));colorInput.setValue(String(d.color||current().embedColor||"7B2CFF"));const modal=new ModalBuilder().setCustomId("customize:panel:modal:"+key).setTitle(("Edit "+choice.label).slice(0,45));modal.addComponents(new ActionRowBuilder().addComponents(titleInput),new ActionRowBuilder().addComponents(descriptionInput),new ActionRowBuilder().addComponents(colorInput));return i.showModal(modal);}
  if(i.isModalSubmit()&&customId.startsWith("customize:panel:modal:")){const key=customId.split(":")[3];if(!panelChoices.some(p=>p.key===key))return i.reply({content:"Unknown panel.",flags:MessageFlags.Ephemeral});const title=i.fields.getTextInputValue("title").trim(),description=i.fields.getTextInputValue("description").trim(),colorValue=i.fields.getTextInputValue("color").trim().replace(/^#/,"");if(colorValue&&!/^[0-9a-f]{6}$/i.test(colorValue))return i.reply({content:"Enter a valid 6-digit hex colour.",flags:MessageFlags.Ephemeral});const d={...(panelDesign(key)),title:title||null,description:description||null,color:colorValue?colorValue.toUpperCase():null};if(key==="mention"&&description){d.emojiAssets={};const emojiPattern=/:([a-zA-Z0-9_]{2,32}):/g;for(const match of description.matchAll(emojiPattern)){const name=match[1];if(d.emojiAssets[name])continue;const emoji=i.guild.emojis.cache.find(e=>e.name===name);if(!emoji)continue;const extension=emoji.animated?"gif":"png",url="https://cdn.discordapp.com/emojis/"+emoji.id+"."+extension+"?size=128&quality=lossless";let imageData=null;try{const response=await fetch(url);if(response.ok){const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length<=300000)imageData=bytes.toString("base64");}}catch(error){console.warn("[customize] Could not cache mention emoji "+name+":",error.message);}d.emojiAssets[name]={id:emoji.id,name:emoji.name,animated:Boolean(emoji.animated),extension,imageData};}}panelDrafts.set(i.user.id,{key,design:d});const choice=panelChoices.find(p=>p.key===key);let previewDescription=d.description||"Built-in panel description will be used.";for(const [name,asset] of Object.entries(d.emojiAssets||{})){const emoji=i.guild.emojis.cache.get(asset.id);if(emoji)previewDescription=previewDescription.replaceAll(":"+name+":",emoji.toString());}const preview=new EmbedBuilder().setColor(parseInt((d.color||current().embedColor||"7B2CFF").replace(/^#/,""),16)||0x7B2CFF).setTitle(d.title||choice.label).setDescription(previewDescription);return i.reply({content:"**Preview only — nothing has been saved yet.** Check the panel appearance below, then choose Save globally.",embeds:[preview],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("customize:panel:save:"+key).setLabel("Save globally").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("customize:panel:discard").setLabel("Discard").setStyle(ButtonStyle.Secondary))],flags:MessageFlags.Ephemeral});}
  if(i.isButton()&&customId==="customize:panel:discard"){panelDrafts.delete(i.user.id);return i.update({content:"Panel changes discarded.",embeds:[],components:[]});}
  if(i.isButton()&&customId.startsWith("customize:panel:save:")){const key=customId.split(":")[3],draft=panelDrafts.get(i.user.id);if(!draft||draft.key!==key)return i.reply({content:"This preview expired. Reopen the Panel Designer and try again.",flags:MessageFlags.Ephemeral});current().panels||={};current().panels[key]=draft.design;panelDrafts.delete(i.user.id);saveState();return i.update({content:"Saved globally. Newly generated "+(panelChoices.find(p=>p.key===key)?.label||"panel")+" messages will use this design. Existing posted messages were left unchanged.",embeds:[],components:[]});}
  if(i.isStringSelectMenu()&&(customId==="customize:slot:main"||customId==="customize:slot:more"||customId==="customize:slot:common")){
   const slot=i.values[0];if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   return i.update(panel("emojis",slot,0));
  }
  if(i.isStringSelectMenu()&&customId.startsWith("customize:emoji:")){
   const [, ,slot,pageText]=customId.split(":");if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   const picked=i.values[0];
   if(picked==="__default__"){delete state.globalEmojis[slot];if(state.globalEmojiAssets)delete state.globalEmojiAssets[slot];}
   else{const emoji=i.guild.emojis.cache.get(picked);if(!emoji)return i.reply({content:"That emoji is no longer available. Reopen the dashboard and choose another.",flags:MessageFlags.Ephemeral});state.globalEmojis[slot]=emoji.toString();state.globalEmojiAssets ||= {};const extension=emoji.animated?"gif":"png",url="https://cdn.discordapp.com/emojis/"+emoji.id+"."+extension+"?size=128&quality=lossless";let imageData=null;try{const response=await fetch(url);if(response.ok){const bytes=Buffer.from(await response.arrayBuffer());if(bytes.length<=300000)imageData=bytes.toString("base64");}}catch(error){console.warn("[customize] Could not cache emoji image:",error.message);}state.globalEmojiAssets[slot]={id:emoji.id,name:emoji.name,animated:Boolean(emoji.animated),url,imageData,extension};}
   saveState();return i.update(panel("emojis",slot,Number(pageText)||0,"Saved globally."));
  }
  if(i.isButton()&&customId.startsWith("customize:pageemoji:")){
   const [, ,slot,pageText]=customId.split(":");if(!slots.some(s=>s.key===slot))return i.reply({content:"Unknown emoji slot.",flags:MessageFlags.Ephemeral});
   return i.update(panel("emojis",slot,Number(pageText)||0));
  }
  if(i.isButton()&&customId==="customize:edit:appearance"){
   const cfg=current(),modal=new ModalBuilder().setCustomId("customize:modal:appearance").setTitle("Global Appearance");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Embed colour (hex, e.g. 7B2CFF)").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(7).setValue(String(cfg.embedColor||"7B2CFF"))));
   return i.showModal(modal);
  }
  if(i.isButton()&&customId==="customize:edit:branding"){
   const modal=new ModalBuilder().setCustomId("customize:modal:branding").setTitle("Global Brand Mark");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Unicode or custom emoji").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(80).setValue(String(state.globalBrandEmoji||"✦"))));
   return i.showModal(modal);
  }
  if(i.isModalSubmit()&&customId==="customize:modal:appearance"){
   const colorValue=i.fields.getTextInputValue("color").trim().replace(/^#/,"");
   if(!/^[0-9a-f]{6}$/i.test(colorValue))return i.reply({content:"Enter a valid 6-digit hex colour, such as 7B2CFF.",flags:MessageFlags.Ephemeral});
   current().embedColor=colorValue.toUpperCase();delete current().footerText;saveState();
   return i.reply({...panel("appearance",null,0,"Global appearance saved. New shared embeds will use these settings."),flags:MessageFlags.Ephemeral});
  }
  if(i.isModalSubmit()&&customId==="customize:modal:branding"){
   const emoji=i.fields.getTextInputValue("emoji").trim();if(!emoji)return i.reply({content:"Enter an emoji or use ✦.",flags:MessageFlags.Ephemeral});
   state.globalBrandEmoji=emoji;saveState();return i.reply({...panel("branding",null,0,"Global brand mark saved."),flags:MessageFlags.Ephemeral});
  }
  if(i.isButton()&&customId==="customize:edit:profile"){
   const modal=new ModalBuilder().setCustomId("customize:modal:profile").setTitle("Global Bot Profile");
   modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("username").setLabel("Bot username (blank = unchanged)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(32).setValue(String(client.user?.username||""))),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description").setLabel("Application description (blank = unchanged)").setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(400).setValue(String(client.application?.description||""))),new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("avatar_url").setLabel("New avatar HTTPS image URL (optional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500)));
   return i.showModal(modal);
  }
  if(i.isModalSubmit()&&customId==="customize:modal:profile"){
   const username=i.fields.getTextInputValue("username").trim(),description=i.fields.getTextInputValue("description").trim(),avatarUrl=i.fields.getTextInputValue("avatar_url").trim();
   if(!username&&!description&&!avatarUrl)return i.reply({content:"Enter at least one profile change. Leave fields blank to keep their current values.",flags:MessageFlags.Ephemeral});
   if(username&&(username.length<2||username.length>32))return i.reply({content:"The bot username must be 2–32 characters.",flags:MessageFlags.Ephemeral});
   if(avatarUrl&&!avatarUrl.toLowerCase().startsWith("https://"))return i.reply({content:"The avatar URL must start with https://.",flags:MessageFlags.Ephemeral});
   await i.deferReply({flags:MessageFlags.Ephemeral});const changed=[],failed=[];
   if(username)try{await client.user.setUsername(username);changed.push("username");}catch(error){failed.push("username: "+String(error.message||error).slice(0,180));}
   if(description)try{await client.application.edit({description});changed.push("application description");}catch(error){failed.push("description: "+String(error.message||error).slice(0,180));}
   if(avatarUrl)try{const image=await imageData(avatarUrl);if(!image)throw new Error("Could not load the image URL.");await client.user.setAvatar(image);changed.push("avatar");}catch(error){failed.push("avatar: "+String(error.message||error).slice(0,180));}
   const result=[changed.length?"Updated globally: "+changed.join(", ")+".":"No profile fields were updated.",failed.length?"\nCould not update: "+failed.join(" | "):"", "\nThese are global Discord bot profile changes and apply across all servers."].join("");
   return i.editReply({...panel("profile",null,0,result)});
  }
  return false;
 };
}
module.exports={createCustomizationHandler};
