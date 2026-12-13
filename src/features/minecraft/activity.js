"use strict";
const HISTORY_LIMIT=10080;
function createMinecraftActivity({EmbedBuilder,fetchMcStatus,mcStatusText,state,saveState}){
 state.mcActivity ||= {};
 function chartUrl(history){
  const now=Date.now(),buckets=[];
  for(let i=23;i>=0;i--){const end=now-i*3600000,start=end-3600000,values=history.filter(p=>p.at>=start&&p.at<end).map(p=>p.online);buckets.push(values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):null);}
  const latest=history[history.length-1];if(latest)buckets[23]=latest.online;
  const labels=buckets.map((_,i)=>i===23?"Now":i===0?"-24h":"-"+(23-i)+"h");
  const config={type:"line",data:{labels,datasets:[{label:"Players online",data:buckets,fill:true,spanGaps:true,borderColor:"#9B5CFF",backgroundColor:"rgba(124,58,237,0.18)",borderWidth:3,pointRadius:2,pointBackgroundColor:"#C084FC",tension:0.32}]},options:{plugins:{legend:{display:false},title:{display:true,text:"Minecraft Player Activity • Last 24 Hours",color:"#F3F4F6",font:{size:16}}},scales:{x:{ticks:{color:"#B8B8CE",maxTicksLimit:8},grid:{color:"rgba(130,130,160,0.12)"}},y:{beginAtZero:true,ticks:{precision:0,color:"#B8B8CE"},grid:{color:"rgba(130,130,160,0.18)"},title:{display:true,text:"Players online",color:"#B8B8CE"}}},layout:{padding:12},backgroundColor:"#171824"}};
  return "https://quickchart.io/chart?width=1000&height=480&devicePixelRatio=2&format=png&backgroundColor=%23171824&c="+encodeURIComponent(JSON.stringify(config));
 }
 function dashboard(entry,history,status){
  const recent=history.filter(p=>p.at>Date.now()-3600000),change=status.playersOnline-(recent[0]?.online??status.playersOnline),uptime=history.length>1?Math.round(history.filter(p=>p.onlineStatus).length/history.length*100):null;
  return {embeds:[new EmbedBuilder().setColor(status.online?0x8B5CF6:0xE05252).setTitle("📊 Minecraft Real-Time Activity").setDescription((status.online?"🟢 **SERVER ONLINE**":"🔴 **SERVER OFFLINE**")+"\n**"+entry.host+(entry.port===25565?"":":"+entry.port)+"**").addFields({name:"👥 Players Online",value:"**"+status.playersOnline+" / "+(status.playersMax||"—")+"**",inline:true},{name:"📈 Last Hour",value:(change>0?"▲ +":change<0?"▼ ":"• ")+change+" players",inline:true},{name:"🕒 Samples Saved",value:history.length.toLocaleString(),inline:true},{name:"📡 Response",value:status.ping+" ms",inline:true},{name:"📊 Recorded Availability",value:uptime===null?"Collecting data…":uptime+"% (since monitoring began)",inline:true},{name:"🔄 Updated",value:"<t:"+Math.floor(Date.now()/1000)+":R>",inline:true}).setImage(chartUrl(history)).setFooter({text:"NOTKING • Live Minecraft Activity • Samples every minute"}).setTimestamp()],allowedMentions:{parse:[]}};
 }
 async function setup(guild,channel,host,port){
  const result=await fetchMcStatus(host,port),status=mcStatusText(result),now=Date.now(),entry={guildId:guild.id,channelId:channel.id,host,port,messageId:null,createdAt:now,history:[{at:now,online:status.playersOnline,onlineStatus:status.online}]};
  const message=await channel.send(dashboard(entry,entry.history,status));entry.messageId=message.id;state.mcActivity[guild.id]=entry;saveState();return entry;
 }
 async function poll(client){
  for(const [guildId,entry] of Object.entries(state.mcActivity||{})){try{const result=await fetchMcStatus(entry.host,entry.port),status=mcStatusText(result),now=Date.now();entry.history ||= [];entry.history.push({at:now,online:status.playersOnline,onlineStatus:status.online});if(entry.history.length>HISTORY_LIMIT)entry.history.splice(0,entry.history.length-HISTORY_LIMIT);const channel=await client.channels.fetch(entry.channelId).catch(()=>null);if(!channel?.isTextBased())continue;const message=await channel.messages.fetch(entry.messageId).catch(()=>null);if(!message){delete state.mcActivity[guildId];saveState();continue;}await message.edit(dashboard(entry,entry.history,status));saveState();}catch(error){const message=String(error?.message||error);if(!/timeout|aborted/i.test(message))console.error("[mcactivity] Poll failed for "+guildId+":",message);}}
 }
 return {setup,poll,dashboard,chartUrl};
}
module.exports={createMinecraftActivity};
