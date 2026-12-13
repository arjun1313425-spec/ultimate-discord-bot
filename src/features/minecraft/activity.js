"use strict";
const HOUR=60*60*1000;
const HISTORY_WINDOW=24*HOUR;
const HISTORY_LIMIT=24*60;
function createMinecraftActivity({EmbedBuilder,fetchMcStatus,mcStatusText,state,saveState}){
 state.mcActivity ||= {};
 function chartUrl(history,createdAt){
  const now=Date.now(),start=Math.max(Number(createdAt)||now,now-HISTORY_WINDOW);
  const samples=history.filter(point=>Number.isFinite(point.at)&&point.at>=start&&point.at<=now&&Number.isFinite(point.online)).sort((a,b)=>a.at-b.at);
  const labels=samples.map(point=>new Date(point.at).toLocaleTimeString("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:true}));
  const values=samples.map(point=>point.online);
  const valid=values.filter(Number.isFinite),peak=valid.length?Math.max(...valid):0;
  const config={
   type:"bar",
   data:{labels,datasets:[{
    label:"Players online",data:values,
    backgroundColor:"rgba(99,102,241,0.88)",
    hoverBackgroundColor:"#A5B4FC",
    borderColor:"#6366F1",
    borderWidth:0,borderRadius:1,borderSkipped:false,barPercentage:0.68,categoryPercentage:0.9,
    maxBarThickness:5
   }]},
   options:{
    responsive:true,
    plugins:{
     legend:{display:false},
     title:{display:true,text:"PLAYER ACTIVITY  /  PANEL START TO NOW",color:"#F8FAFC",font:{size:18,weight:"bold"},padding:{top:14,bottom:22}},
     subtitle:{display:true,text:"One-minute samples • "+valid.length+" samples • Peak "+peak+" • IST",color:"#A5B4FC",font:{size:12},padding:{bottom:10}},
     tooltip:{backgroundColor:"#111827",titleColor:"#E9D5FF",bodyColor:"#F8FAFC",borderColor:"#8B5CF6",borderWidth:1,displayColors:false,callbacks:{label:context=>context.parsed.y===null?"No sample recorded":context.parsed.y+" players online"}}
    },
    scales:{
     x:{ticks:{color:"#C4B5FD",maxTicksLimit:9,autoSkip:true,maxRotation:0,font:{size:11}},grid:{display:false},border:{display:false}},
     y:{beginAtZero:true,grace:"12%",ticks:{precision:0,color:"#CBD5E1",font:{size:11}},grid:{color:"rgba(148,163,184,0.13)"},border:{display:false},title:{display:true,text:"PLAYERS",color:"#94A3B8",font:{size:10,weight:"bold"}}}
    },
    layout:{padding:{left:12,right:18,bottom:12}}
   }
  };
  return "https://quickchart.io/chart?width=1200&height=560&devicePixelRatio=2&format=png&backgroundColor=%230B1020&c="+encodeURIComponent(JSON.stringify(config));
 }
 function dashboard(entry,history,status){
  const now=Date.now(),cutoff=now-HOUR;
  const recent=history.filter(point=>Number.isFinite(point.at)&&point.at>=cutoff&&Number.isFinite(point.online));
  const firstRecent=recent[0],change=firstRecent?status.playersOnline-firstRecent.online:0;
  const changeText=!firstRecent?"Collecting baseline":change>0?"▲  "+change+" players":change<0?"▼  "+Math.abs(change)+" players":"●  No change";
  const changeColor=change>0?"🟢":change<0?"🔴":"⚪";
  const valid=history.filter(point=>Number.isFinite(point.online));
  const peak=valid.length?Math.max(...valid.map(point=>point.online)):status.playersOnline;
  const average=valid.length?Math.round(valid.reduce((sum,point)=>sum+point.online,0)/valid.length):status.playersOnline;
  const onlineSamples=history.filter(point=>point.onlineStatus===true).length;
  const uptime=history.length>1?Math.round(onlineSamples/history.length*100):null;
  const oldest=history.find(point=>Number.isFinite(point.at));
  const monitoring=oldest?Math.max(1,Math.floor((now-oldest.at)/3600000))+"h monitored":"Starting";
  const address=entry.host+(entry.port===25565?"":":"+entry.port);
  const embed=new EmbedBuilder()
   .setColor(status.online?0x22C55E:0xEF4444)
   .setAuthor({name:"NOTKING  /  MINECRAFT ANALYTICS",iconURL:"https://api.mcstatus.io/v2/icon/"+encodeURIComponent(address)})
   .setTitle(status.online?"🟢  Server is Online":"🔴  Server is Offline")
   .setDescription("**"+address+"**\n"+(status.online?"The server is responding and accepting status checks.":"The server did not respond to the latest status check.")+"\n\n**LIVE PLAYER COUNT**\n**"+status.playersOnline+" / "+(status.playersMax||"—")+"**")
   .addFields(
    {name:"📈  PLAYER CHANGE",value:changeColor+" "+changeText,inline:true},
    {name:"⚡  PING",value:status.online?status.ping+" ms":"—",inline:true},
    {name:"🏆  PEAK PLAYERS",value:String(peak),inline:true},
    {name:"📊  AVERAGE PLAYERS",value:String(average),inline:true},
    {name:"🟩  RECORDED UPTIME",value:uptime===null?"Collecting data":uptime+"%",inline:true},
    {name:"🕒  MONITORING",value:monitoring,inline:true}
   )
   .setImage(chartUrl(history,entry.createdAt))
   .setFooter({text:"NOTKING • Minecraft Activity • Updated"})
   .setTimestamp(new Date(now));
  return {embeds:[embed],allowedMentions:{parse:[]}};
 }
 async function setup(guild,channel,host,port){
  const result=await fetchMcStatus(host,port),status=mcStatusText(result),now=Date.now();
  const entry={guildId:guild.id,channelId:channel.id,host,port,messageId:null,createdAt:now,history:[{at:now,online:status.playersOnline,onlineStatus:status.online}]};
  const message=await channel.send(dashboard(entry,entry.history,status));
  entry.messageId=message.id;state.mcActivity[guild.id]=entry;saveState();return entry;
 }
 async function poll(client){
  for(const [guildId,entry] of Object.entries(state.mcActivity||{})){try{
   const result=await fetchMcStatus(entry.host,entry.port),status=mcStatusText(result),now=Date.now();
   entry.history=Array.isArray(entry.history)?entry.history:[];
   entry.history.push({at:now,online:status.playersOnline,onlineStatus:status.online});
   const cutoff=now-HISTORY_WINDOW;
   entry.history=entry.history.filter(point=>Number.isFinite(point.at)&&point.at>=cutoff);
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
