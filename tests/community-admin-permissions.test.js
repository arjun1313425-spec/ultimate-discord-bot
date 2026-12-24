"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createCommunityAdminCommandHandler}=require("../src/features/commands/communityAdmin");

test("counter setup and disable require configured staff permissions",async()=>{
 for(const subcommand of ["setup","disable"]){
  let reply=null,writes=0;
  const handler=createCommunityAdminCommandHandler({
   state:{},staff:()=>false,getCfg:()=>({serverCounters:[]}),MessageFlags:{Ephemeral:64},
   setCfg:()=>{writes++;},saveState:()=>{writes++;},replyFlags:()=>64
  });
  const interaction={
   guild:{id:"guild",ownerId:"owner"},
   user:{id:"member"},
   options:{getSubcommand:()=>subcommand},
   reply:async payload=>{reply=payload;}
  };
  await handler(interaction,"counter");
  assert.match(reply.content,/Only the server owner, administrators, configured staff/);
  assert.equal(writes,0);
 }
});

test("counter status remains available without management permissions",async()=>{
 let reply=null;
 const handler=createCommunityAdminCommandHandler({
  state:{},staff:()=>false,getCfg:()=>({serverCounters:[]}),replyFlags:()=>64
 });
 await handler({
  guild:{id:"guild",ownerId:"owner"},user:{id:"member"},
  options:{getSubcommand:()=>"status"},
  reply:async payload=>{reply=payload;}
 },"counter");
 assert.match(reply.content,/No counters configured/);
});
