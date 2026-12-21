"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
const {createGiveawayFeature}=require("../src/features/giveaways/feature");

function makeFeature(state){
 const saved={count:0,moderation:[]};
 const feature=createGiveawayFeature({
  state,
  saveState:()=>{saved.count++;},
  EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,
  recordMod:(...args)=>saved.moderation.push(args)
 });
 return {feature,saved};
}

test("expired persisted giveaways are ended on their original panel during recovery",async()=>{
 const messageId="giveaway-message";
 const state={giveaways:{[messageId]:{
  guildId:"guild-1",channelId:"channel-1",hostId:"host-1",prize:"Nitro",
  winners:1,createdAt:Date.now()-120000,ends:Date.now()-1000,
  entrants:["winner-1","entrant-2"],ended:false,winnerIds:[]
 }}};
 const edits=[],announcements=[];
 const message={edit:async payload=>{edits.push(payload);return message;}};
 const channel={
  isTextBased:()=>true,
  messages:{fetch:async id=>id===messageId?message:null},
  send:async payload=>{announcements.push(payload);return {id:"announcement"};}
 };
 const guild={channels:{fetch:async id=>id==="channel-1"?channel:null}};
 const {feature,saved}=makeFeature(state);
 const ended=await feature.processDueGiveaways(async id=>id==="guild-1"?guild:null);
 assert.equal(ended,1);
 assert.equal(state.giveaways[messageId].ended,true);
 assert.equal(state.giveaways[messageId].winnerIds.length,1);
 assert.equal(edits.length,2);
 assert.equal(announcements.length,0);
 const finalEmbed=edits.at(-1).embeds[0].toJSON();
 const winnerField=finalEmbed.fields.find(field=>field.name.startsWith("🎊 WINNER"));
 assert.ok(winnerField);
 assert.match(winnerField.value,/<@winner-1>|<@entrant-2>/);
 assert.ok(saved.count>=1);
});

test("dashboard shows giveaway counts and actionable controls",()=>{
 const state={giveaways:{
  active:{guildId:"guild-1",channelId:"channel-1",prize:"Active prize",ends:Date.now()+60000,entrants:["a","b"],winners:1,ended:false,createdAt:Date.now()},
  ended:{guildId:"guild-1",channelId:"channel-2",prize:"Past prize",ends:Date.now()-60000,entrants:["c"],winners:1,ended:true,createdAt:Date.now()-60000}
 }};
 const {feature}=makeFeature(state);
 const payload=feature.dashboardPayload("guild-1",0);
 const embed=payload.embeds[0].toJSON();
 assert.equal(embed.title,"🎉 NOTKING • GIVEAWAY DASHBOARD");
 assert.deepEqual(embed.fields.slice(0,3).map(x=>x.value),["1","1","2"]);
 assert.equal(payload.components.length,3);
 const ids=payload.components.flatMap(row=>row.components.map(button=>button.data.custom_id));
 assert.ok(ids.some(id=>id.startsWith("giveawaydash:end:active:")));
 assert.ok(ids.some(id=>id.startsWith("giveawaydash:reroll:ended:")));
});

test("giveaway enter and leave buttons update saved entrants",async()=>{
 const messageId="giveaway-live-button";
 const state={giveaways:{[messageId]:{
  guildId:"guild-1",channelId:"channel-1",hostId:"host-1",prize:"Nitro",
  winners:1,createdAt:Date.now(),ends:Date.now()+60000,entrants:[],ended:false,winnerIds:[]
 }}};
 let edits=0;const replies=[];
 const message={edit:async()=>{edits++;}};
 const channel={isTextBased:()=>true,messages:{fetch:async()=>message}};
 const guild={channels:{fetch:async()=>channel}};
 const {feature,saved}=makeFeature(state);
 const makeInteraction=action=>({
  isButton:()=>true,customId:"giveaway:"+action+":"+messageId,guildId:"guild-1",guild,
  user:{id:"member-1"},reply:async payload=>{replies.push(payload);}
 });
 await feature.handleButton(makeInteraction("enter"));
 assert.deepEqual(state.giveaways[messageId].entrants,["member-1"]);
 await feature.handleButton(makeInteraction("leave"));
 assert.deepEqual(state.giveaways[messageId].entrants,[]);
 assert.equal(edits,2);
 assert.equal(replies.length,2);
 assert.ok(saved.count>=2);
});

test("dashboard refresh button updates the dashboard for a server manager",async()=>{
 const {feature}=makeFeature({giveaways:{}});
 let updated;
 const interaction={
  isButton:()=>true,customId:"giveawaydash:refresh:0",guildId:"guild-1",
  guild:{ownerId:"owner-1"},user:{id:"manager-1"},
  memberPermissions:{has:permission=>permission==="ManageGuild"},
  update:async payload=>{updated=payload;}
 };
 const handled=await feature.handleDashboardButton(interaction);
 assert.equal(handled,undefined);
 assert.equal(updated.embeds[0].toJSON().title,"🎉 NOTKING • GIVEAWAY DASHBOARD");
});

test("dashboard controls reject users without management permissions",async()=>{
 const {feature}=makeFeature({giveaways:{}});
 let reply;
 const interaction={
  isButton:()=>true,customId:"giveawaydash:refresh:0",guildId:"guild-1",
  guild:{ownerId:"owner-1"},user:{id:"member-1"},
  memberPermissions:{has:()=>false},
  reply:async payload=>{reply=payload;}
 };
 await feature.handleDashboardButton(interaction);
 assert.match(reply.content,/Manage Server/);
 assert.equal(reply.ephemeral,true);
});
