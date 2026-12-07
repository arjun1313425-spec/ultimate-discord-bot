"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
test("every declared top-level slash command has a feature handler",()=>{
 const index=fs.readFileSync(path.join(root,"index.js"),"utf8");
 const declared=[...index.matchAll(/new SlashCommandBuilder\(\)\.setName\(["']([^"']+)["']\)/g)].map(match=>match[1]);
 const handled=new Set();
 const dir=path.join(root,"src","features","commands");
 for(const file of fs.readdirSync(dir).filter(name=>name.endsWith(".js"))){
  const source=fs.readFileSync(path.join(dir,file),"utf8");
  const match=source.match(/new Set\((\[[^\]]*\])\)/);
  if(match)for(const name of JSON.parse(match[1]))handled.add(name);
 }
 const games=fs.readFileSync(path.join(root,"src","features","interactions","games.js"),"utf8");
 for(const match of games.matchAll(/if\(n==="([^"]+)"\)/g))handled.add(match[1]);
 const missing=[...new Set(declared)].filter(name=>!handled.has(name));
 assert.deepEqual(missing,[]);
});
