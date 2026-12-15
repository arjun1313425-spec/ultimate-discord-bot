"use strict";

const PRIMARY_TIMEOUT_MS=8000;
const FALLBACK_TIMEOUT_MS=8000;

async function readJson(response,provider){
 if(!response.ok){
  const detail=(await response.text().catch(()=>"")).slice(0,160);
  throw new Error(provider+" returned HTTP "+response.status+(detail?": "+detail:""));
 }
 return response.json();
}

async function fetchMcStatus(host,port){
 const address=String(host||"").trim()+":"+Number(port||25565);
 if(!/^[a-zA-Z0-9.-]+:\d{1,5}$/.test(address))throw new Error("Invalid Minecraft server address.");
 const started=Date.now();
 let primaryError;
 try{
  const url="https://api.mcstatus.io/v2/status/java/"+encodeURIComponent(address)+"?query=false&timeout=7";
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(PRIMARY_TIMEOUT_MS)});
  const data=await readJson(response,"mcstatus.io");
  return {data,ping:Date.now()-started,provider:"mcstatus.io"};
 }catch(error){
  primaryError=error;
  console.warn("[minecraft] Primary status provider failed; trying backup:",String(error?.message||error).slice(0,180));
 }
 try{
  const url="https://api.mcsrvstat.us/3/"+encodeURIComponent(address);
  const response=await fetch(url,{
   headers:{Accept:"application/json","User-Agent":"NOTKING-Discord-Bot/1.0 (Minecraft status checks)"},
   signal:AbortSignal.timeout(FALLBACK_TIMEOUT_MS)
  });
  const raw=await readJson(response,"mcsrvstat.us");
  const version=typeof raw.version==="string"?raw.version:(raw.version?.name||raw.version?.name_clean||"Unknown");
  const data={
   online:Boolean(raw.online),
   players:{online:Number(raw.players?.online)||0,max:Number(raw.players?.max)||0},
   version:{name:version},
   software:typeof raw.software==="string"?raw.software:"Unknown",
   motd:raw.motd||{}
  };
  return {data,ping:Date.now()-started,provider:"mcsrvstat.us"};
 }catch(fallbackError){
  throw new Error("Minecraft status providers unavailable. mcstatus.io: "+String(primaryError?.message||primaryError).slice(0,100)+"; mcsrvstat.us: "+String(fallbackError?.message||fallbackError).slice(0,100));
 }
}

module.exports={fetchMcStatus};
