"use strict";
const HOUR=60*60*1000;
const HISTORY_WINDOW=5*24*HOUR;
const HISTORY_LIMIT=5*24*60;
function createMinecraftActivity({EmbedBuilder,fetchMcStatus,mcStatusText,state,saveState}){
 state.mcActivity ||= {};
 async function chartUrl(history){
  const now=Date.now(),windowStart=now-HISTORY_WINDOW;
  const samples=history.filter(point=>Number.isFinite(point.at)&&point.at>=windowStart&&point.at<=now&&Number.isFinite(point.online)).sort((a,b)=>a.at-b.at);
  const values=samples.map(point=>({x:Number(((point.at-windowStart)/HOUR).toFixed(3)),y:point.online}));
  const valid=samples.map(point=>point.online),peak=valid.length?Math.max(...valid):0;
  const config={
   type:"bar",
   data:{datasets:[{
    label:"Players online",data:values,
    parsing:{xAxisKey:"x",yAxisKey:"y"},
    backgroundColor:"rgba(99,102,241,0.88)",
    hoverBackgroundColor:"#A5B4FC",
    borderColor:"#6366F1",
    borderWidth:0,borderRadius:0,barThickness:2
   }]},
   options:{
    responsive:true,
    plugins:{
     legend:{display:false},
     title:{display:true,text:"PLAYER ACTIVITY  /  ROLLING LAST 5 DAYS",color:"#F8FAFC",font:{size:18,weight:"bold"},padding:{top:14,bottom:22}},
     subtitle:{display:true,text:"One-minute samples • "+valid.length+" samples • Peak "+peak+" • Rolling 5-day window",color:"#A5B4FC",font:{size:12},padding:{bottom:10}},
     tooltip:{backgroundColor:"#111827",titleColor:"#E9D5FF",bodyColor:"#F8FAFC",borderColor:"#8B5CF6",borderWidth:1,displayColors:false}
    },
    scales:{
     x:{type:"linear",min:0,max:120,ticks:{stepSize:12,color:"#C4B5FD",font:{size:11}},grid:{display:false},border:{display:false},title:{display:true,text:"TIME  /  HOURS ACROSS THE LAST 5 DAYS",color:"#94A3B8",font:{size:10,weight:"bold"}}},
     y:{beginAtZero:true,grace:"12%",ticks:{precision:0,color:"#CBD5E1",font:{size:11}},grid:{color:"rgba(148,163,184,0.13)"},border:{display:false},title:{display:true,text:"PLAYERS",color:"#94A3B8",font:{size:10,weight:"bold"}}}
    },
    layout:{padding:{left:12,right:18,bottom:12}}
   }
  };
  const response=await fetch("https://quickchart.io/chart/create",{
   method:"POST",
   headers:{"content-type":"application/json"},
   body:JSON.stringify({width:1200,height:560,devicePixelRatio:2,format:"png",version:"4",chart:config}),
   signal:AbortSignal.timeout(15000)
  });
  if(!response.ok)throw new Error("QuickChart returned HTTP "+response.status);
  const result=await response.json();
  if(!result.success||typeof result.url!=="string")throw new Error("QuickChart did not return a chart URL");
  return result.url;
 }
 function dashboard(entry,history,status){
  const now=Date.now();
  const embed=new EmbedBuilder()
   .setColor(0x6366F1)
   .setDescription("📊 **"+String(entry.name||"Minecraft Server").replace(/[*_~`|]/g,"").slice(0,80)+" Real-time Activity Monitoring Network:**")
   .setImage(entry.chartUrl||"https://quickchart.io/chart?width=1200&height=560&c="+encodeURIComponent(JSON.stringify({type:"bar",data:{labels:["Waiting for samples"],datasets:[{data:[0]}]}})));
  return {embeds:[embed],allowedMentions:{parse:[]}};
 }
 async function setup(guild,channel,host,port,name){
  const result=await fetchMcStatus(host,port),status=mcStatusText(result),now=Date.now();
  const entry={guildId:guild.id,channelId:channel.id,host,port,name:String(name||host).trim(),messageId:null,createdAt:now,history:[{at:now,online:status.playersOnline,onlineStatus:status.online}]};
  try{entry.chartUrl=await chartUrl(entry.history);entry.lastChartAt=now;}catch(chartError){console.error("[mcactivity] Initial chart creation failed:",chartError?.message||chartError);}
  const message=await channel.send(dashboard(entry,entry.history,status));
  entry.messageId=message.id;state.mcActivity[guild.id]=entry;saveState();return entry;
 }
 async function poll(client){
  for(const [guildId,entry] of Object.entries(state.mcActivity||{})){try{
   const result=await fetchMcStatus(entry.host,entry.port),status=mcStatusText(result),now=Date.now();
   entry.history=Array.isArray(entry.history)?entry.history:[];
   entry.history.push({at:now,online:status.playersOnline,onlineStatus:status.online});
   const cutoff=now-HISTORY_WINDOW;
   entry.history=entry.history.filter(point=>Number.isFinite(point.at)&&point.at>=cutoff&&point.at<=now);
   if(entry.history.length>HISTORY_LIMIT)entry.history.splice(0,entry.history.length-HISTORY_LIMIT);
   const channel=await client.channels.fetch(entry.channelId).catch(()=>null);
   if(!channel?.isTextBased())continue;
   const message=await channel.messages.fetch(entry.messageId).catch(()=>null);
   if(!message){delete state.mcActivity[guildId];saveState();continue;}
   if(!entry.chartUrl||now-(Number(entry.lastChartAt)||0)>=5*60*1000){try{entry.chartUrl=await chartUrl(entry.history);entry.lastChartAt=now;}catch(chartError){console.error("[mcactivity] Chart refresh failed:",chartError?.message||chartError);}}
   await message.edit(dashboard(entry,entry.history,status));saveState();
  }catch(error){const message=String(error?.message||error);if(!/timeout|aborted/i.test(message))console.error("[mcactivity] Poll failed for "+guildId+":",message);}}
 }
 return {setup,poll,dashboard,chartUrl};
}
module.exports={createMinecraftActivity};
