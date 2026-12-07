"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..","src");
function collect(dir){
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>{
  const full=path.join(dir,entry.name);
  return entry.isDirectory()?collect(full):entry.isFile()&&entry.name.endsWith(".js")?[full]:[];
 });
}
test("all source modules pass syntax checks and load successfully",()=>{
 const files=collect(root);
 assert.ok(files.length>=30,"expected modular source files");
 for(const file of files){
  const source=fs.readFileSync(file,"utf8");
  assert.doesNotThrow(()=>new Function(source),file+" syntax");
  assert.doesNotThrow(()=>require(file),file+" import");
 }
});
