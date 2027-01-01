"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {spawnSync}=require("node:child_process");
const path=require("node:path");
test("entrypoint fails fast with a clear message when the Discord token is missing",()=>{
 const env={...process.env};delete env.DISCORD_TOKEN;
 const result=spawnSync(process.execPath,[path.join(__dirname,"..","index.js")],{encoding:"utf8",env,timeout:15000});
 assert.equal(result.status,1);
 assert.match((result.stderr||"")+(result.stdout||""),/Missing DISCORD_TOKEN/);
});

test("main Discord client uses the current clientReady event",()=>{
 const source=require("node:fs").readFileSync(path.join(__dirname,"..","index.js"),"utf8");
 assert.match(source,/eventClient\.once\(["']clientReady["']/);
 assert.doesNotMatch(source,/eventClient\.once\(["']ready["']/);
});
