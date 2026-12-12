"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");

function sourceFiles(dir){
 const files=[];
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  const full=path.join(dir,entry.name);
  if(entry.isDirectory())files.push(...sourceFiles(full));
  else if(entry.isFile()&&entry.name.endsWith(".js"))files.push(full);
 }
 return files;
}

test("every declared top-level slash command has a feature handler",()=>{
 const index=fs.readFileSync(path.join(root,"index.js"),"utf8");
 const declared=[...index.matchAll(/new SlashCommandBuilder\(\)\.setName\(["']([^"']+)["']\)/g)].map(match=>match[1]);
 const handled=new Set();
 const dirs=["src/features","src/events"].map(dir=>path.join(root,dir));
 for(const dir of dirs){
  for(const file of sourceFiles(dir)){
   const source=fs.readFileSync(file,"utf8");
   for(const match of source.matchAll(/new Set\s*\(\s*(\[[\s\S]*?\])\s*\)/g)){
    try{for(const name of JSON.parse(match[1]))if(typeof name==="string")handled.add(name);}
    catch(error){throw new Error("Could not parse command set in "+path.relative(root,file)+": "+error.message);}
   }
   for(const match of source.matchAll(/\b(?:n|commandName)\s*===\s*["']([^"']+)["']/g))handled.add(match[1]);
   for(const match of source.matchAll(/\bcase\s+["']([^"']+)["']\s*:/g))handled.add(match[1]);
  }
 }
 const missing=[...new Set(declared)].filter(name=>!handled.has(name));
 assert.deepEqual(missing,[]);
});
