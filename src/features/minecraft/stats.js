"use strict";
const SAMPLE_INTERVAL=55*1000;
const HISTORY_WINDOW=30*24*60*60*1000;
function createMinecraftStatsTracker({fetchMcStatus,mcStatusText,state,saveState}){
 state.mcServerMonitors ||= {};
 state.mcServerStats ||= {};
 function keyFor(host,port){return String(host).trim().toLowerCase()+":"+(Number(port)||25565);}
 function setup(guildId,host,port){
  const key=keyFor(host,port),entry=state.mcServerMonitors[key]||{host:String(host).trim(),port:Number(port)||25565,guildIds:[],createdAt:Date.now()};
  entry.guildIds=Array.isArray(entry.guildIds)?entry.guildIds:[];
  if(!entry.guildIds.includes(guildId))entry.guildIds.push(guildId);
  state.mcServerMonitors[key]=entry;saveState();return {key,entry};
 }
 function disable(guildId,host,port){
  const key=keyFor(host,port),entry=state.mcServerMonitors[key];
  if(!entry)return false;
  entry.guildIds=(entry.guildIds||[]).filter(id=>id!==guildId);
  if(!entry.guildIds.length)delete state.mcServerMonitors[key];
  saveState();return true;
 }
 function list(guildId){return Object.entries(state.mcServerMonitors).filter(([,entry])=>(entry.guildIds||[]).includes(guildId)).map(([key,entry])=>({key,...entry}));}
 async function poll(){
  for(const [key,entry] of Object.entries(state.mcServerMonitors||{})){
   try{
    const result=await fetchMcStatus(entry.host,entry.port),status=mcStatusText(result),now=Date.now();
    const history=state.mcServerStats[key]||{samples:[],onlineSince:null,peakPlayers:0};
    history.samples=Array.isArray(history.samples)?history.samples:[];
    const last=history.samples[history.samples.length-1];
    if(!last||now-last.at>=SAMPLE_INTERVAL)history.samples.push({at:now,players:status.online?Math.max(0,status.playersOnline):0});
    const cutoff=now-HISTORY_WINDOW;
    history.samples=history.samples.filter(sample=>Number.isFinite(sample.at)&&sample.at>=cutoff&&sample.at<=now&&Number.isFinite(sample.players));
    if(status.online){
     if(!history.onlineSince||!last||now-last.at>90*1000)history.onlineSince=now;
     history.peakPlayers=Math.max(Number(history.peakPlayers)||0,Math.max(0,status.playersOnline));
    }else history.onlineSince=null;
    history.lastChecked=now;state.mcServerStats[key]=history;saveState();
   }catch(error){
    const message=String(error?.message||error);
    if(!/timeout|aborted/i.test(message))console.error("[mcstats] Poll failed for "+key+":",message);
   }
  }
 }
 return {setup,disable,list,poll,keyFor};
}
module.exports={createMinecraftStatsTracker};
