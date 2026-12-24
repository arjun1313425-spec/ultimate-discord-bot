"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const path=require("node:path");
const {createStorage}=require("../src/core/storage");

function fakeFs(initial={}){
 const files=new Map(Object.entries(initial));
 return {
  files,
  readFileSync(file){if(!files.has(file))throw new Error("ENOENT");return files.get(file);},
  mkdirSync(){},
  writeFileSync(file,value){files.set(file,String(value));},
  renameSync(from,to){if(!files.has(from))throw new Error("ENOENT");files.set(to,files.get(from));files.delete(from);}
 };
}

test("storage safely defaults when persisted JSON has a non-object root",()=>{
 const fs=fakeFs({
  "/bot/data/state.json":"null",
  "/bot/data/config.json":"[]"
 });
 const storage=createStorage({fs,path,rootDir:"/bot"});
 assert.equal(typeof storage.state,"object");
 assert.ok(storage.state.tickets);
 assert.ok(storage.state.warnings);
 assert.deepEqual(storage.configs,{});
 assert.deepEqual(storage.getCfg("guild"),{});
});

test("storage migrates missing state collections and persists updates",()=>{
 const fs=fakeFs({
  "/bot/data/state.json":JSON.stringify({xp:{guild:10},tickets:{}}),
  "/bot/data/config.json":JSON.stringify({guild:{staffRole:"role"}})
 });
 const storage=createStorage({fs,path,rootDir:"/bot"});
 assert.deepEqual(storage.state.xp,{guild:10});
 assert.ok(storage.state.applicationFormSessions===undefined);
 assert.ok(storage.state.giveaways);
 storage.state.applicationFormSessions={};
 storage.saveState();
 storage.setCfg("guild","applicationChannel","channel");
 assert.deepEqual(JSON.parse(fs.files.get("/bot/data/state.json")).applicationFormSessions,{});
 assert.equal(storage.getCfg("guild").applicationChannel,"channel");
});
