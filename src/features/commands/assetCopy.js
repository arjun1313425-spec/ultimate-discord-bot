"use strict";
function createAssetCopyCommandHandler(deps){
 const {MessageFlags,PermissionFlagsBits,client,isBotOwner,stealPanelPayload,stealPanels}=deps;
 const commandNames=new Set(["steal"]);
 const safeName=value=>String(value||"").toLowerCase().replace(/[^a-z0-9_]/g,"_").replace(/^_+|_+$/g,"").slice(0,32);
 const allowedHosts=new Set(["cdn.discordapp.com","media.discordapp.net","images-ext-1.discordapp.net","discord.com","discordapp.com"]);
 function parseInput(raw){
  const value=String(raw||"").trim();
  const markup=value.match(/^<a?:([A-Za-z0-9_]{2,32}):(\d{15,22})>$/);
  if(markup)return {id:markup[2],name:markup[1]};
  if(/^\d{15,22}$/.test(value))return {id:value,name:null};
  let url;try{url=new URL(value);}catch{return null;}
  if(url.protocol!=="https:"||!allowedHosts.has(url.hostname.toLowerCase())||url.username||url.password)return null;
  const match=url.pathname.match(/\/emojis?\/(\d{15,22})(?:\.(gif|png|webp))?$/i);
  if(!match)return null;
  return {id:match[1],name:null,url:url.toString()};
 }
 async function fetchEmojiAsset(parsed){
  const urls=parsed.url?[parsed.url]:["https://cdn.discordapp.com/emojis/"+parsed.id+".gif?size=1024&quality=lossless","https://cdn.discordapp.com/emojis/"+parsed.id+".png?size=1024&quality=lossless"];
  let lastError="The emoji image could not be found or accessed.";
  for(const url of urls){
   try{
    const response=await fetch(url,{signal:AbortSignal.timeout(12000),headers:{"User-Agent":"NOTKING Discord Bot"}});
    if(!response.ok){lastError="Discord's CDN returned HTTP "+response.status+".";continue;}
    const type=(response.headers.get("content-type")||"").toLowerCase();
    if(!type.startsWith("image/")){lastError="The supplied link did not return an image.";continue;}
    const bytes=Buffer.from(await response.arrayBuffer());
    if(!bytes.length||bytes.length>256*1024){lastError="The emoji image is empty or larger than Discord's 256 KB upload limit.";continue;}
    const ext=type.includes("gif")?"gif":type.includes("webp")?"webp":"png";
    return {bytes,ext};
   }catch(e){lastError=e.name==="TimeoutError"?"The image download timed out.":e.message||lastError;}
  }
  throw new Error(lastError);
 }
 return async function handleAssetCopyCommand(i,n){
  if(!commandNames.has(n))return false;
  if(n==="steal"){
   const raw=i.options.getString("emoji");
   const requestedName=i.options.getString("name");
   if(raw){
    await i.deferReply({flags:MessageFlags.Ephemeral});
    const parsed=parseInput(raw);
    if(!parsed)return i.editReply("Enter a custom emoji like `<:name:ID>`, its 17–20 digit ID, or a direct Discord CDN emoji image URL. A name by itself cannot be looked up in a server NOTKING cannot access.");
    const guild=i.guild;
    if(!guild)return i.editReply("Run this command inside the server where you want the emoji added.");
    const member=await guild.members.fetch(i.user.id).catch(()=>null);
    if(!isBotOwner?.(i.user)&&(!member||!member.permissions.has(PermissionFlagsBits.ManageGuild)))return i.editReply("You need **Manage Server** permission to add an emoji with this command.");
    const me=await guild.members.fetchMe().catch(()=>null);
    if(!me?.permissions.has(PermissionFlagsBits.ManageGuildExpressions))return i.editReply("NOTKING needs **Manage Expressions** permission in this server.");
    try{
     const asset=await fetchEmojiAsset(parsed);
     const name=safeName(requestedName||parsed.name||("emoji_"+parsed.id.slice(-8)));
     if(name.length<2)return i.editReply("That emoji name is invalid. Use 2–32 letters, numbers or underscores.");
     if(guild.emojis.cache.some(e=>e.name===name))return i.editReply("This server already has an emoji named `"+name+"`. Choose another name with the **name** option.");
     const created=await guild.emojis.create({attachment:asset.bytes,name,reason:"Emoji copied with /steal by "+i.user.tag});
     return i.editReply("Added "+created.toString()+" as **"+name+"** to **"+guild.name+"**.");
    }catch(e){console.error("Direct emoji steal failed:",e);return i.editReply("I couldn't add that emoji: "+String(e.message||"Discord rejected the upload")+" Check the emoji ID/URL, server emoji slots and bot permissions.");}
   }
   const source=i.guild;
   if(!source)return i.reply({content:"Run /steal inside a server to open the existing asset copier.",flags:MessageFlags.Ephemeral});
   await i.deferReply({flags:MessageFlags.Ephemeral});
   try{
    const emojis=await source.emojis.fetch(),stickers=await source.stickers.fetch();
    const destinations=[...client.guilds.cache.values()].slice(0,25).map(g=>({id:g.id,name:g.name}));
    const entry={sourceId:source.id,sourceName:source.name,emojis:[...emojis.values()].map(e=>({id:e.id,name:e.name,animated:e.animated,url:e.imageURL({extension:e.animated?"gif":"png",size:1024})})),stickers:[...stickers.values()].map(st=>({id:st.id,name:st.name,format:st.format?.toString?.()||"sticker",url:st.url,tags:st.tags})),destinations,destinationId:null,selectedEmojis:[],selectedStickers:[],emojiPage:0,stickerPage:0};
    if(!entry.emojis.length&&!entry.stickers.length)return i.editReply("This server has no custom emojis or stickers available to copy.");
    if(!destinations.length)return i.editReply("NOTKING is not installed in any destination server.");
    const msg=await i.editReply(stealPanelPayload(entry));
    stealPanels.set(msg.id,entry);
   }catch(e){console.error("Steal panel creation failed:",e);return i.editReply("I couldn't load this server's emojis and stickers. Check NOTKING's View Channels and expression access, then try again.");}
  }
  return true;
 };
}
module.exports={createAssetCopyCommandHandler};
