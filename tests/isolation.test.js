"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {EventEmitter}=require("node:events");
const {loadFeatureModule,createFeatureRunner,createIsolatedClient}=require("../src/core/isolation");

test("feature runner catches errors and allows later features to run",async()=>{
 const errors=[],replies=[];
 const run=createFeatureRunner({replyFlags:()=>64,logger:{error:(...x)=>errors.push(x)}});
 const interaction={guild:{id:"g"},isRepliable:()=>true,deferred:false,replied:false,reply:async x=>replies.push(x)};
 const failed=await run("broken",async()=>{throw new Error("test failure");},interaction);
 let laterRan=false;
 const passed=await run("healthy",async()=>{laterRan=true;return true;},interaction);
 assert.equal(failed,true);
 assert.equal(passed,true);
 assert.equal(laterRan,true);
 assert.equal(errors.length,1);
 assert.equal(replies.length,1);
 assert.equal(replies[0].flags,64);
});

test("feature runner edits a deferred interaction after failure",async()=>{
 let edited=null;
 const run=createFeatureRunner({replyFlags:()=>0,logger:{error:()=>{}}});
 const interaction={deferred:true,replied:false,isRepliable:()=>true,editReply:async value=>{edited=value;}};
 await run("deferred",async()=>{throw new Error("boom");},interaction);
 assert.match(edited.content,/Other bot features are still running/);
});

test("isolated client catches rejected async listeners and keeps other listeners active",async()=>{
 const client=new EventEmitter(),errors=[];
 const safe=createIsolatedClient(client,{logger:{error:(...x)=>errors.push(x)}});
 let healthy=0;
 safe.on("sample",async()=>{throw new Error("listener failure");});
 safe.on("sample",()=>{healthy++;});
 client.emit("sample");
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(healthy,1);
 assert.equal(errors.length,1);
});

test("isolated client catches synchronous listener errors",()=>{
 const client=new EventEmitter(),errors=[];
 const safe=createIsolatedClient(client,{logger:{error:(...x)=>errors.push(x)}});
 let healthy=0;
 safe.on("sample",()=>{throw new Error("sync failure");});
 safe.on("sample",()=>{healthy++;});
 client.emit("sample");
 assert.equal(healthy,1);
 assert.equal(errors.length,1);
});

test("broken feature modules fall back without breaking module startup",()=>{
 const errors=[];
 const fallback={createFeature:()=>()=>false};
 const loaded=loadFeatureModule("broken",()=>{throw new Error("bad module");},fallback,{error:(...x)=>errors.push(x)});
 assert.equal(loaded.createFeature, fallback.createFeature);
 assert.equal(errors.length,1);
});
test("missing required exports use the fallback module",()=>{
 const fallback={createFeature:()=>()=>false},errors=[];
 const loaded=loadFeatureModule("incomplete",()=>({}),fallback,{error:(...x)=>errors.push(x)});
 assert.equal(loaded.createFeature, fallback.createFeature);
 assert.equal(errors.length,1);
});


test("feature runner treats an acknowledged interaction as handled when Discord returns undefined",async()=>{
 const run=createFeatureRunner({logger:{error:()=>{}}});
 const interaction={replied:false,deferred:false};
 const handled=await run("component",async()=>{interaction.replied=true;},interaction);
 assert.equal(handled,true);
});
