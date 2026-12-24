"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createExtraCommandHandler}=require("../src/features/commands/extra");

test("members without Manage Server cannot disable live counters",async()=>{
 let reply=null,configWrites=0,channelFetches=0;
 const handler=createExtraCommandHandler({
  PermissionFlagsBits:{ManageGuild:32},ChannelType:{GuildVoice:2},
  getCfg:()=>({serverCounters:["counter-a"]}),
  setCfg:()=>{configWrites++;},replyFlags:()=>64,
  isBotOwner:()=>false
 });
 const interaction={
  guild:{id:"guild",ownerId:"server-owner",channels:{fetch:async()=>{channelFetches++;return {delete:async()=>{}};}}},
  user:{id:"ordinary-member"},
  memberPermissions:{has:()=>false},
  options:{getSubcommand:()=>"disable"},
  reply:async payload=>{reply=payload;}
 };
 await handler(interaction,"counter");
 assert.match(reply.content,/Only the server owner or members with Manage Server/);
 assert.equal(configWrites,0);
 assert.equal(channelFetches,0);
});

test("server owner can disable live counters",async()=>{
 let config=null,deleted=0;
 const handler=createExtraCommandHandler({
  PermissionFlagsBits:{ManageGuild:32},ChannelType:{GuildVoice:2},
  getCfg:()=>({serverCounters:["counter-a"]}),
  setCfg:(guild,key,value)=>{config={guild,key,value};},replyFlags:()=>64,
  isBotOwner:()=>false
 });
 const interaction={
  guild:{id:"guild",ownerId:"server-owner",channels:{fetch:async()=>({delete:async()=>{deleted++;}})}},
  user:{id:"server-owner"},
  memberPermissions:{has:()=>false},
  options:{getSubcommand:()=>"disable"},
  reply:async()=>{}
 };
 await handler(interaction,"counter");
 assert.equal(deleted,1);
 assert.deepEqual(config,{guild:"guild",key:"serverCounters",value:[]});
});

test("server configuration actions reject members without the required permissions",async()=>{
 const cases=[
  {command:"voicerole",action:"disable",message:/Manage Server can change the voice role/},
  {command:"goodbye",action:"disable",message:/Manage Server can change goodbye settings/},
  {command:"clone",action:null,message:/Manage Channels permission to clone/}
 ];
 for(const item of cases){
  let reply=null,sideEffects=0;
  const handler=createExtraCommandHandler({
   PermissionFlagsBits:{ManageGuild:32,ManageChannels:16},
   ChannelType:{GuildVoice:2},
   getCfg:()=>({}),
   setCfg:()=>{sideEffects++;},
   replyFlags:()=>64,
   isBotOwner:()=>false
  });
  const interaction={
   guild:{id:"guild",ownerId:"server-owner"},
   user:{id:"ordinary-member"},
   memberPermissions:{has:()=>false},
   options:{getString:()=>item.action,getRole:()=>null},
   channel:{clone:async()=>{sideEffects++;return {};}}
   ,reply:async payload=>{reply=payload;}
  };
  await handler(interaction,item.command);
  assert.match(reply.content,item.message,item.command);
  assert.equal(sideEffects,0,item.command+" must not perform a configuration action");
 }
});
