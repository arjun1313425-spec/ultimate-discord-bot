"use strict";
const HISTORY_LIMIT=10080;
const HOUR=60*60*1000;
function createMinecraftActivity({EmbedBuilder,fetchMcStatus,mcStatusText,state,saveState}){
 state.mcActivity ||= {};
 function chartUrl(history){
  const now=Date.now(),buckets=[],labels=[];
  // Keep the graph chronological: oldest hour on the left, current hour on the right.
  for(let index=0;index<24;index++){
   const start=now-(24-index)*HOUR,end=start+HOUR;
   const values=history.filter(point=>Number.isFinite(point.at)&&point.at>=start&&point.at<end&&Number.isFinite(point.online)).map(point=>point.online);
   buckets.push(values.length?Math.round(values.reduce((sum,value)=>sum+value,0)/values.length):null);
   labels.push(index===0?"-24h":index===23?"Now":"-"+(24-index)+"h");
  }
  const config={
   type:"bar",
   data:{labels,datasets:[{
    label:"Average players online",
    data:buckets,
    backgroundColor:"rgba(155,92,255,0.78)",
    hoverBackgroundColor:"#C084FC",
    borderColor:"#9B5CFF",
    borderWidth:1,
    borderRadius:5,
    borderSkipped:false,
    barPercentage:0.78,
    categoryPercentage:0.84
   }]},
   options:{
    responsive:true,
    plugins:{
     legend:{display:false},
     title:{display:true,text:"Minecraft Player Activity • Last 24 Hours",color:"#F3F4F6",font:{size:16}},
     tooltip:{callbacks:{label:context=>context.parsed.y===null?"No sample recorded":context.parsed.y+" average players"}}
    },
    scales:{
     x:{ticks:{color:"#B8B8CE",maxTicksLimit:8},grid:{display:false}},
     y:{beginAtZero:true,grace:"5%",ticks:{precision:0,color:"#B8B8CE"},grid:{color:"rgba(130,130,160,0.18)"},title:{display:true,text:"Average players online",color:"#B8B8CE"}}
    },
    layout:{padding:12}
   }
  };
  return "https://quickchart.io/chart?width=1000&height=480&devicePixelRatio=2&format=png&backgroundColor=%23171824&c="+encodeURIComponent(JSON.stringify(config));
 }
 function dashboard(entry,history,status){
  const cutoff=Date.now()-HOUR,recent=history.filter(point=>point.at>=cutoff&&Number.isFinite(point.online));
  const firstRecent=recent[0],change=status.playersOnline-(firstRecent?.online??status.playersOnline);
  const uptime=history.length>1?Math.round(history.filter(point=>point.onlineStatus).length/history.length*100):null;
  return {embeds:[new EmbedBuilder().setColor(status.online?0x8B5CF6:0xE05252).setTitle("📊 Minecraft Real-Time Activity").setDescription((status.online?"🟢 **SERVER ONLINE**":"🔴 **SERVER OFFLINE**")+"\n**"+entry.host+(entry.port===25565?"":":"+entry.port)+"**").addFields({name:"👥 Players Online",value:"**"+status.playersOnline+" / "+(status.playersMax||"—")+"**",inline:true},{name:"📈 Last Hour",value:(change>0?"▲ +":change<0?"▼ ":"• ")+change+" players",inline:true},{name:"🕒 Samples Saved",value:history.length.toLocaleString(),inline:true},{name:"📡 Response",value:status.ping+" ms",inline:true},{name:"📊 Recorded Availability",value:uptime===null?"Collecting data…":uptime+"% (since monitoring began)",inline:true},{name:"🔄 Updated",value:"<t:"+Math.floor(Date.now()/1000)+":R>",inline:true}).setImage(chartUrl(history)).setFooter({text:"NOTKING • Live Minecraft Activity • Samples every minute"}).setTimestamp()],allowedMentions:{parse:[]}};
 }
 async function setup(guild,channel,host,port){
  const result=await fetchMcStatus(host,port),status=mcStatusText(result),now=Date.now(),entry={guildId:guild.id,channelId:channel.id,host,port,messageId:null,createdAt:now,history:[{at:now,online:status.playersOnline,onlineStatus:status.online}]};
  const message=await channel.send(dashboard(entry,entry.history,status));entry.messageId=message.id;state.mcActivity[guild.id]=entry;saveState();return entry;
 }
 async function poll(client){
  for(const [guildId,entry] of Object.entries(state.mcActivity||{})){try{
   const result=await fetchMcStatus(entry.host,entry.port),status=mcStatusText(result),now=Date.now();
   entry.history=Array.isArray(entry.history)?entry.history:[];
   entry.history.push({at:now,online:status.playersOnline,onlineStatus:status.online});
   if(entry.history.length>HISTORY_LIMIT)entry.history.splice(0,entry.history.length-HISTORY_LIMIT);
   const channel=await client.channels.fetch(entry.channelId).catch(()=>null);
   if(!channel?.isTextBased())continue;
   const message=await channel.messages.fetch(entry.messageId).catch(()=>null);
   if(!message){delete state.mcActivity[guildId];saveState();continue;}
   await message.edit(dashboard(entry,entry.history,status));saveState();
  }catch(error){const message=String(error?.message||error);if(!/timeout|aborted/i.test(message))console.error("[mcactivity] Poll failed for "+guildId+":",message);}}
 }
 return {setup,poll,dashboard,chartUrl};
}
module.exports={createMinecraftActivity};
