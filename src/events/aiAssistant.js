"use strict";
function registerAiAssistantEvents({client,getCfg}){
 const cooldowns=new Map(),busy=new Set();
 client.on("messageCreate",async message=>{
  if(!message.guild||message.author.bot||!message.channel?.isTextBased())return;
  const cfg=getCfg(message.guild.id);
  if(!cfg.aiChannel||message.channel.id!==cfg.aiChannel)return;
  const apiKey=process.env.GEMINI_API_KEY;
  if(!apiKey)return;
  const key=message.guild.id+":"+message.author.id,now=Date.now();
  if(busy.has(key)||(cooldowns.get(key)||0)>now)return;
  const content=String(message.content||"").trim();
  if(!content||content.length<2)return;
  busy.add(key);cooldowns.set(key,now+8000);
  try{
   await message.channel.sendTyping().catch(()=>{});
   const system=[
    "You are the helpful Discord server assistant for "+message.guild.name+".",
    "Answer clearly, politely, and concisely. Use plain text suitable for Discord.",
    "Do not claim to perform moderation, change server settings, or access private data.",
    "If asked about server rules or facts not provided, say you do not know and suggest asking staff.",
    "Server FAQ/context: "+String(cfg.aiFaq||"No server FAQ has been configured.").slice(0,3000),
    "Personality: "+String(cfg.aiPersonality||"Friendly, welcoming, and helpful.").slice(0,300)
   ].join("\n");
   const model=process.env.GEMINI_MODEL||"gemini-3.8-flash";
   const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(apiKey),{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[{role:"user",parts:[{text:(message.author.username+": "+content).slice(0,4000)}]}],generationConfig:{maxOutputTokens:350,temperature:0.7}})
   });
   if(!response.ok){const detail=await response.text().catch(()=>"");console.error("Gemini AI assistant API error:",response.status,detail.slice(0,500));await message.reply({content:response.status===429?"The free AI limit has been reached for now. Please try again later.":"The AI assistant is temporarily unavailable. Please check its API key and model settings.",allowedMentions:{repliedUser:false}}).catch(()=>{});return;}
   const data=await response.json(),answer=String(data.candidates?.[0]?.content?.parts?.map(part=>part.text||"").join("\n")||"").trim();
   if(answer)await message.reply({content:answer.slice(0,1900),allowedMentions:{parse:[],repliedUser:false}}).catch(e=>console.error("AI assistant reply failed:",e.message));
   else await message.reply({content:"I couldn't generate a reply just now. Please try again.",allowedMentions:{repliedUser:false}}).catch(()=>{});
  }catch(error){console.error("Gemini AI assistant request failed:",error.message);await message.reply({content:"I couldn't reach the AI assistant just now. Please try again later.",allowedMentions:{repliedUser:false}}).catch(()=>{});}
  finally{busy.delete(key);}
 });
}
module.exports={registerAiAssistantEvents};
