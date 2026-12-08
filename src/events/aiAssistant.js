"use strict";
function registerAiAssistantEvents({client,getCfg}){
 const cooldowns=new Map(),busy=new Set();
 client.on("messageCreate",async message=>{
  if(!message.guild||message.author.bot||!message.channel?.isTextBased())return;
  const cfg=getCfg(message.guild.id);
  if(!cfg.aiChannel||message.channel.id!==cfg.aiChannel)return;
  const apiKey=process.env.OPENAI_API_KEY;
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
   const response=await fetch("https://api.openai.com/v1/chat/completions",{
    method:"POST",
    headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},
    body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4o-mini",messages:[{role:"system",content:system},{role:"user",content:(message.author.username+": "+content).slice(0,4000)}],max_tokens:350,temperature:0.7})
   });
   if(!response.ok){const detail=await response.text().catch(()=>"");console.error("AI assistant API error:",response.status,detail.slice(0,500));await message.reply({content:response.status===429?"The AI assistant is busy right now. Please try again shortly.":"The AI assistant is temporarily unavailable.",allowedMentions:{repliedUser:false}}).catch(()=>{});return;}
   const data=await response.json(),answer=String(data.choices?.[0]?.message?.content||"").trim();
   if(answer)await message.reply({content:answer.slice(0,1900),allowedMentions:{parse:[],repliedUser:false}}).catch(e=>console.error("AI assistant reply failed:",e.message));
  }catch(error){console.error("AI assistant request failed:",error.message);await message.reply({content:"I couldn't reach the AI assistant just now. Please try again later.",allowedMentions:{repliedUser:false}}).catch(()=>{});}
  finally{busy.delete(key);}
 });
}
module.exports={registerAiAssistantEvents};
