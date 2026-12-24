"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {imageData}=require("../src/utils/images");

test("image fetch rejects insecure URLs, local hosts and private IP addresses",async()=>{
 for(const url of [
  "http://example.com/image.png",
  "https://localhost/image.png",
  "https://service.internal/image.png",
  "https://127.0.0.1/image.png",
  "https://10.0.0.8/image.png",
  "https://192.168.1.5/image.png",
  "https://[::1]/image.png",
  "https://[fd00::1]/image.png",
  "https://example.com:8443/image.png"
 ]){
  await assert.rejects(()=>imageData(url),undefined,url);
 }
});
