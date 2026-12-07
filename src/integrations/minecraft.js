async function fetchMcStatus(host,port){const started=Date.now(),response=await fetch("https://api.mcstatus.io/v2/status/java/"+encodeURIComponent(host)+":"+port,{signal:AbortSignal.timeout(9000)});if(!response.ok)throw new Error("Minecraft status service returned HTTP "+response.status);return {data:await response.json(),ping:Date.now()-started};}

module.exports = { fetchMcStatus };
