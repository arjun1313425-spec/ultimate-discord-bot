"use strict";
const dns=require("node:dns/promises");
const net=require("node:net");

function privateAddress(address){
 const version=net.isIP(address);
 if(version===4){
  const [a,b]=address.split(".").map(Number);
  return a===0||a===10||a===127||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===0||b===168))||(a===198&&(b===18||b===19||b===51))||(a===203&&b===0)||(a>=224);
 }
 if(version===6){
  const ip=address.toLowerCase().split("%")[0];
  if(ip.startsWith("::ffff:"))return privateAddress(ip.slice(7));
  return ip==="::"||ip==="::1"||ip.startsWith("fc")||ip.startsWith("fd")||/^fe[89ab]/.test(ip)||ip.startsWith("ff")||ip.startsWith("2001:db8:");
 }
 return true;
}

async function imageData(rawUrl){
 let url;
 try{url=new URL(String(rawUrl||""));}catch{throw new Error("Enter a valid HTTPS image URL.");}
 if(url.protocol!=="https:"||url.username||url.password||(url.port&&url.port!=="443"))throw new Error("Use a public HTTPS image URL on the standard secure port.");
 const hostname=url.hostname.replace(/^\[|\]$/g,"").toLowerCase();
 if(hostname==="localhost"||hostname.endsWith(".localhost")||hostname.endsWith(".local")||hostname.endsWith(".internal"))throw new Error("Private network image hosts are not allowed.");
 const addresses=net.isIP(hostname)?[{address:hostname}]:await dns.lookup(hostname,{all:true,verbatim:true}).catch(()=>[]);
 if(!addresses.length||addresses.some(entry=>privateAddress(entry.address)))throw new Error("Image URLs must resolve only to public internet addresses.");
 const response=await fetch(url.toString(),{signal:AbortSignal.timeout(15000),redirect:"error"});
 if(!response.ok)throw new Error("Could not download that image URL.");
 const type=(response.headers.get("content-type")||"").split(";")[0].toLowerCase();
 if(!["image/png","image/jpeg","image/webp","image/gif"].includes(type))throw new Error("Image must be PNG, JPG, WEBP or GIF.");
 const data=Buffer.from(await response.arrayBuffer());
 if(data.length>8*1024*1024)throw new Error("Image must be smaller than 8 MB.");
 return "data:"+type+";base64,"+data.toString("base64");
}

module.exports={imageData};
