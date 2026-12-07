"use strict";
function createFeatureRunner({replyFlags=()=>0,logger=console}={}){
 return async function runFeature(name,handler,...args){
  try{return await handler(...args);}
  catch(error){
   logger.error("Isolated feature failed ("+name+"):",error);
   const interaction=args[0];
   if(interaction?.isRepliable?.()){
    const payload={content:"That feature encountered an error. Other bot features are still running.",flags:replyFlags(interaction.guild?.id)};
    if(interaction.deferred)await interaction.editReply(payload).catch(()=>{});
    else if(interaction.replied)await interaction.followUp(payload).catch(()=>{});
    else await interaction.reply(payload).catch(()=>{});
   }
   return true;
  }
 };
}
function createIsolatedClient(client,{logger=console}={}){
 const wrap=(event,listener,once)=>{
  if(typeof listener!=="function")return once?client.once(event,listener):client.on(event,listener);
  const safeListener=function(...args){
   try{
    const result=listener.apply(this,args);
    if(result&&typeof result.then==="function")result.catch(error=>logger.error("Discord event failed ("+event+"):",error));
    return result;
   }catch(error){
    logger.error("Discord event failed ("+event+"):",error);
    return undefined;
   }
  };
  return once?client.once(event,safeListener):client.on(event,safeListener);
 };
 return new Proxy(client,{get(target,key){
  if(key==="on")return (event,listener)=>wrap(event,listener,false);
  if(key==="once")return (event,listener)=>wrap(event,listener,true);
  const value=Reflect.get(target,key,target);
  return typeof value==="function"?value.bind(target):value;
 }});
}
module.exports={createFeatureRunner,createIsolatedClient};
