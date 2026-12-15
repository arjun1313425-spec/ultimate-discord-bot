"use strict";

const {Readable}=require("node:stream");
const prism=require("prism-media");
const {
 joinVoiceChannel,entersState,VoiceConnectionStatus,
 createAudioPlayer,createAudioResource,AudioPlayerStatus,StreamType,
 EndBehaviorType
}=require("@discordjs/voice");

function pcm48StereoTo16kMono(input){
 const samples=input.length>>1,frames=Math.floor(samples/2),out=[];
 for(let frame=0;frame<frames;frame+=3){
  const left=input.readInt16LE(frame*4),right=input.readInt16LE(frame*4+2);
  out.push((left+right)>>1);
 }
 const buffer=Buffer.alloc(out.length*2);
 out.forEach((sample,index)=>buffer.writeInt16LE(sample,index*2));
 return buffer;
}
function pcm24MonoTo48Stereo(input){
 const count=input.length>>1,out=Buffer.alloc(count*12);
 for(let i=0;i<count;i++){
  const sample=input.readInt16LE(i*2),offset=i*12;
  for(let repeat=0;repeat<3;repeat++){out.writeInt16LE(sample,offset+repeat*4);out.writeInt16LE(sample,offset+repeat*4+2);}
 }
 return out;
}
function createVoiceAi({client}){
 const sessions=new Map(),queues=new Map(),busy=new Set();
 const keyFor=guildId=>guildId;
 const apiKey=()=>process.env.GEMINI_API_KEY;
 const endpoint=model=>"https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent?key="+encodeURIComponent(apiKey());
 async function gemini(contents,config={}){
  const response=await fetch(endpoint(config.model||process.env.GEMINI_VOICE_MODEL||"gemini-2.5-flash"),{
   method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({contents,generationConfig:config.generationConfig||{temperature:0.65,maxOutputTokens:180}})
  });
  if(!response.ok)throw new Error("Gemini API returned HTTP "+response.status+": "+(await response.text()).slice(0,240));
  return response.json();
 }
 async function speak(session,text){
  if(!text||session.closed)return;
  const model=process.env.GEMINI_TTS_MODEL||"gemini-3.8-flash-tts";
  const response=await fetch("https://generativelanguage.googleapis.com/v1beta/interactions",{
   method:"POST",
   headers:{"Content-Type":"application/json","x-goog-api-key":apiKey()},
   body:JSON.stringify({
    model,
    input:[{type:"user_input",content:[{
     type:"text",
     text:text.slice(0,700),
     annotations:[{type:"speech_metadata",style:"Warm, friendly, relaxed conversational voice. Natural mid-range pitch, smooth phrasing, gentle emphasis, and comfortable pauses. Clear and pleasantly expressive."}]
    }]}],
    response_format:{type:"audio"},
    generation_config:{speech_config:[{voice:process.env.GEMINI_TTS_VOICE||"Kore"}]}
   })
  });
  if(!response.ok)throw new Error("Gemini speech generation returned HTTP "+response.status+": "+(await response.text()).slice(0,240));
  const data=await response.json();
  const audioData=data.output_audio?.data||data.steps
   ?.filter(step=>step.type==="model_output")
   .flatMap(step=>step.content||[])
   .find(part=>part.type==="audio"&&part.data)?.data;
  if(!audioData)throw new Error("Gemini Interactions API did not return speech audio.");
  const generated=Buffer.from(audioData,"base64");
  let pcm=generated;
  if(generated.subarray(0,4).toString("ascii")==="RIFF"){
   const dataTag=generated.indexOf("data");
   if(dataTag>=0&&dataTag+8<=generated.length)pcm=generated.subarray(dataTag+8,Math.min(generated.length,dataTag+8+generated.readUInt32LE(dataTag+4)));
  }
  if(pcm.length<2)throw new Error("Gemini returned an empty speech audio payload.");
  const audio=pcm24MonoTo48Stereo(pcm);
  const resource=createAudioResource(Readable.from([audio]),{inputType:StreamType.Raw});
  session.player.play(resource);
  await new Promise(resolve=>{
   const timeout=setTimeout(done,30000);
   function done(){clearTimeout(timeout);session.player.off(AudioPlayerStatus.Idle,done);resolve();}
   session.player.once(AudioPlayerStatus.Idle,done);
  });
 }
 async function answerAudio(session,userId,pcm){
  if(session.closed||busy.has(session.guildId)||!apiKey())return;
  busy.add(session.guildId);
  try{
   const audio=pcm48StereoTo16kMono(pcm);
   if(audio.length<12000)return;
   const transcribe=await gemini([{role:"user",parts:[
    {text:"Transcribe the spoken words in this Discord voice message verbatim. Return only the words you can clearly hear. If there is no intelligible speech, return an empty response."},
    {inlineData:{mimeType:"audio/pcm;rate=16000",data:audio.toString("base64")}}
   ]}],{model:process.env.GEMINI_VOICE_MODEL||"gemini-2.5-flash",generationConfig:{temperature:0.7,maxOutputTokens:140}});
   const text=String(transcribe.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join(" ")||"").trim();
   if(!text||session.closed)return;
   const member=await session.guild.members.fetch(userId).catch(()=>null);
   const label=member?.displayName||"Someone";
   console.log("[voiceai] "+label+": "+text.slice(0,240));
   const history=session.history.slice(-8);
   const reply=await gemini([{role:"user",parts:[{text:
    "You are NOTKING, a friendly AI participant in a live Discord voice chat. Speak naturally, warmly and concisely. You may respond to anyone. Do not constantly greet people. Do not interrupt; the previous person has finished speaking. Keep replies under 2 sentences. Never claim to be human. Recent conversation:\n"+
    history.join("\n")+"\n"+label+": "+text+"\nNOTKING:"
   }]}],{model:process.env.GEMINI_VOICE_MODEL||"gemini-2.5-flash",generationConfig:{temperature:0.75,maxOutputTokens:120}});
   const answer=String(reply.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join(" ")||"").trim();
   if(!answer||session.closed)return;
   session.history.push(label+": "+text,"NOTKING: "+answer);
   session.history=session.history.slice(-12);
   await speak(session,answer);
  }catch(error){console.error("[voiceai] Conversation error:",error.message);}
  finally{busy.delete(session.guildId);}
 }
 function listen(session,userId){
  if(session.closed||userId===client.user?.id||busy.has(session.guildId))return;
  session.listening ||= new Set();
  if(session.listening.has(userId))return;
  session.listening.add(userId);
  const receiver=session.connection.receiver;
  const opus=receiver.subscribe(userId,{end:{behavior:EndBehaviorType.AfterSilence,duration:850}});
  const decoder=new prism.opus.Decoder({rate:48000,channels:2,frameSize:960});
  const chunks=[];let total=0,finished=false;
  const finish=()=>{
   if(finished)return;finished=true;
   session.listening.delete(userId);
   opus.unpipe(decoder);
   const pcm=Buffer.concat(chunks,total);
   if(pcm.length&&pcm.length<=48000*4*10)answerAudio(session,userId,pcm);
   if(!opus.destroyed)opus.destroy();
   if(!decoder.destroyed)decoder.destroy();
  };
  opus.on("error",()=>{});decoder.on("error",()=>{});
  opus.pipe(decoder);
  decoder.on("data",chunk=>{
   if(total>=48000*4*10){opus.destroy();decoder.destroy();return;}
   chunks.push(chunk);total+=chunk.length;
  });
  decoder.once("end",finish);opus.once("close",finish);
  setTimeout(()=>{if(!finished){opus.destroy();decoder.destroy();finish();}},11000).unref?.();
 }
 async function join(guild,channel){
  if(!apiKey())throw new Error("GEMINI_API_KEY is missing from FadeHost environment variables.");
  if(!channel?.isVoiceBased?.())throw new Error("Choose a regular Discord voice channel.");
  const me=guild.members.me;
  const permissions=channel.permissionsFor(me);
  if(!permissions?.has(["Connect","Speak"]))throw new Error("NOTKING needs Connect and Speak permissions in that voice channel.");
  await leave(guild.id);
  const connection=joinVoiceChannel({channelId:channel.id,guildId:guild.id,adapterCreator:guild.voiceAdapterCreator,selfDeaf:false,selfMute:false});
  await entersState(connection,VoiceConnectionStatus.Ready,20000);
  const player=createAudioPlayer();
  connection.subscribe(player);
  const session={guildId:guild.id,guild,channel,connection,player,history:[],closed:false};
  sessions.set(guild.id,session);
  receiverListener(session);
  connection.on(VoiceConnectionStatus.Disconnected,()=>{if(sessions.get(guild.id)===session){console.warn("[voiceai] Voice connection disconnected in "+guild.id);leave(guild.id);}});
  return session;
 }
 function receiverListener(session){
  session.connection.receiver.speaking.on("start",userId=>listen(session,userId));
 }
 async function leave(guildId){
  const session=sessions.get(guildId);if(!session)return false;
  session.closed=true;sessions.delete(guildId);
  try{session.player.stop(true);session.connection.destroy();}catch{}
  return true;
 }
 function status(guildId){const session=sessions.get(guildId);return session?{active:true,channelId:session.channel.id}:{active:false};}
 return {join,leave,status};
}
module.exports={createVoiceAi,pcm48StereoTo16kMono,pcm24MonoTo48Stereo};
