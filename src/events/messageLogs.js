"use strict";

function registerMessageLogEvents({client,snipeCache,sendLog,EmbedBuilder}) {
 if(!client||!snipeCache||typeof sendLog!=="function"||!EmbedBuilder) throw new TypeError("Message log event dependencies are required");
 client.on("messageDelete",async partial=>{
  try {
   const message=partial.partial?await partial.fetch().catch(()=>partial):partial;
   if(!message.guild||message.author?.bot)return;
   const entry={author:message.author?.tag||"Unknown user",avatar:message.author?.displayAvatarURL?.({size:128}),content:message.content||"",createdAt:message.createdTimestamp||Date.now(),deletedAt:Date.now(),attachments:[...(message.attachments?.values?.()||[])].map(attachment=>attachment.url)};
   const list=snipeCache.get(message.channelId)||[];
   list.unshift(entry);
   if(list.length>5)list.length=5;
   snipeCache.set(message.channelId,list);
   const body=message.content||"[Message content unavailable]";
   await sendLog(message.guild,"deleted",new EmbedBuilder().setColor(0xE74C3C).setTitle("🗑️ Message deleted").addFields({name:"Author",value:message.author?message.author.tag+" ("+message.author.id+")":"Unknown"},{name:"Channel",value:"<#"+message.channelId+">"},{name:"Content",value:body.slice(0,1000)||"[Empty]"}).setTimestamp());
  } catch(error) { console.error("Delete log error:",error); }
 });
 client.on("messageUpdate",async(oldPartial,newPartial)=>{
  try {
   const oldMessage=oldPartial.partial?await oldPartial.fetch().catch(()=>oldPartial):oldPartial;
   const newMessage=newPartial.partial?await newPartial.fetch().catch(()=>newPartial):newPartial;
   if(!newMessage.guild||newMessage.author?.bot||oldMessage.content===newMessage.content)return;
   await sendLog(newMessage.guild,"edited",new EmbedBuilder().setColor(0xF1C40F).setTitle("✏️ Message edited").addFields({name:"Author",value:newMessage.author?.tag||"Unknown"},{name:"Channel",value:"<#"+newMessage.channelId+">"},{name:"Before",value:(oldMessage.content||"[Unavailable]").slice(0,900)},{name:"After",value:(newMessage.content||"[Empty]").slice(0,900)}).setTimestamp());
  } catch(error) { console.error("Edit log error:",error); }
 });
 return true;
}

module.exports={registerMessageLogEvents};
