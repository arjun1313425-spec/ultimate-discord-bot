"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const modules={
 owner:"createOwnerCommandHandler",
 music:"createMusicCommandHandler",
 assetCopy:"createAssetCopyCommandHandler",
 serverConfig:"createServerConfigCommandHandler",
 community:"createCommunityCommandHandler",
 moderation:"createModerationCommandHandler",
 communityAdmin:"createCommunityAdminCommandHandler",
 tickets:"createTicketsCommandHandler",
 information:"createInformationCommandHandler",
 moderationAdmin:"createModerationAdminCommandHandler"
};
test("all slash-command modules initialize and ignore unrelated commands",async()=>{
 for(const [file,factoryName] of Object.entries(modules)){
  const loaded=require(path.join(__dirname,"..","src","features","commands",file+".js"));
  assert.equal(typeof loaded[factoryName],"function",file+" factory");
  const handler=loaded[factoryName]({});
  assert.equal(typeof handler,"function",file+" handler");
  assert.equal(await handler({},"__not_a_real_command__"),false,file+" fall-through");
 }
});
test("compound slash command names are included in their module dispatch sets",()=>{
 const expected={owner:["playlist","favorite"],serverConfig:["botavatar"],community:["filters"],tickets:["ticketadd","ticketremove","lock","unlock"],moderationAdmin:["timeout"]};
 for(const [file,names] of Object.entries(expected)){
  const source=fs.readFileSync(path.join(__dirname,"..","src","features","commands",file+".js"),"utf8");
  const match=source.match(/new Set\((\[[^\]]*\])\)/);
  assert.ok(match,file+" command set");
  const registered=JSON.parse(match[1]);
  for(const name of names)assert.ok(registered.includes(name),file+" missing "+name);
 }
});
