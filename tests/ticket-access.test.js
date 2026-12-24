"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createTicketsCommandHandler}=require("../src/features/commands/tickets");

function setup({application=true,selected=false,admin=false}={}){
 const edits=[];
 let replyPayload=null;
 const state={tickets:application?{"ticket-channel":{type:"application-discussion",owner:"applicant",accessRoles:["selected-role"]}}:{"ticket-channel":{type:"support",owner:"applicant"}}};
 const handler=createTicketsCommandHandler({
  state,
  ticketOwner:()=> "applicant",
  staff:()=>true,
  PermissionFlagsBits:{Administrator:8},
  replyFlags:()=>64
 });
 const i={
  channel:{id:"ticket-channel",permissionOverwrites:{edit:async(...args)=>edits.push(args)}},
  guild:{id:"guild",ownerId:"server-owner"},
  user:{id:"staff-user",tag:"staff"},
  member:{roles:{cache:{has:id=>selected&&id==="selected-role"}}},
  memberPermissions:{has:flag=>admin&&flag===8},
  options:{getUser:()=>({id:"new-member",toString:()=>"@new-member"})},
  reply:async payload=>{replyPayload=payload;return undefined;}
 };
 return {handler,i,edits,state,get replyPayload(){return replyPayload;}};
}

test("global staff cannot add members to an application discussion without a selected access role",async()=>{
 const ctx=setup({application:true,selected:false,admin:false});
 await ctx.handler(ctx.i,"ticketadd");
 assert.match(ctx.replyPayload.content,/controlled by the selected application roles/);
 assert.equal(ctx.edits.length,0);
});

test("selected application access roles cannot add outside members to an application discussion",async()=>{
 const ctx=setup({application:true,selected:true});
 await ctx.handler(ctx.i,"ticketadd");
 assert.match(ctx.replyPayload.content,/controlled by the selected application roles/);
 assert.equal(ctx.edits.length,0);
});

test("configured staff can still manage ordinary support tickets",async()=>{
 const ctx=setup({application:false});
 await ctx.handler(ctx.i,"ticketadd");
 assert.match(ctx.replyPayload.content,/Added/);
 assert.equal(ctx.edits.length,1);
});
