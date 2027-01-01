"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {pcm48StereoTo16kMono,pcm24MonoTo48Stereo}=require("../src/features/voice/assistant");

test("24 kHz mono PCM becomes 48 kHz stereo PCM at exactly double the frame count",()=>{
 const input=Buffer.alloc(4);
 input.writeInt16LE(1200,0);
 input.writeInt16LE(-2400,2);
 const output=pcm24MonoTo48Stereo(input);
 assert.equal(output.length,16);
 assert.deepEqual(
  Array.from({length:8},(_,index)=>output.readInt16LE(index*2)),
  [1200,1200,1200,1200,-2400,-2400,-2400,-2400]
 );
});

test("48 kHz stereo PCM is downmixed and reduced to 16 kHz mono",()=>{
 const input=Buffer.alloc(24);
 const frames=[[100,300],[200,400],[300,500],[1000,1400],[2000,2400],[3000,3400]];
 frames.forEach(([left,right],index)=>{
  input.writeInt16LE(left,index*4);
  input.writeInt16LE(right,index*4+2);
 });
 const output=pcm48StereoTo16kMono(input);
 assert.equal(output.length,4);
 assert.deepEqual(
  [output.readInt16LE(0),output.readInt16LE(2)],
  [200,1200]
 );
});

test("voice assistant does not write recognized speech into host logs",()=>{
 const fs=require("node:fs");
 const path=require("node:path");
 const source=fs.readFileSync(path.join(__dirname,"..","src","features","voice","assistant.js"),"utf8");
 assert.match(source,/transcript omitted from logs/);
 assert.doesNotMatch(source,/console\.log\(["']\[voiceai\].*text\.slice/);
});
