"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const {createApplicationDashboard}=require("../src/features/interactions/applicationDashboard");

class Builder{
 constructor(){this.components=[];this.options=[];}
 setColor(){return this;} setTitle(value){this.title=value;return this;} setDescription(value){this.description=value;return this;}
 setCustomId(value){this.customId=value;return this;} setLabel(){return this;}
 setStyle(){return this;} setEmoji(){return this;} setPlaceholder(){return this;}
 setChannelTypes(){return this;} setMinValues(){return this;} setMaxValues(){return this;}
 addOptions(...values){this.options.push(...values);return this;}
 addComponents(...values){this.components.push(...values);return this;}
}
class ActionRowBuilder extends Builder{}
class EmbedBuilder extends Builder{}
class ButtonBuilder extends Builder{}
class StringSelectMenuBuilder extends Builder{}
class ChannelSelectMenuBuilder extends Builder{}
class RoleSelectMenuBuilder extends Builder{}

function setup(){
 const state={applicationTypes:{guild:[{id:"staff",name:"Staff",title:"Staff form",description:"Apply",style:"button",questions:[],enabled:false,panelChannel:"old-panel",logChannel:"old-log"}]}};
 let saves=0;
 const handler=createApplicationDashboard({
  ActionRowBuilder,ButtonBuilder,ButtonStyle:{Success:1,Secondary:2,Primary:3,Danger:4},
  ChannelSelectMenuBuilder,RoleSelectMenuBuilder,StringSelectMenuBuilder,EmbedBuilder,
  ChannelType:{GuildText:0},PermissionFlagsBits:{ManageGuild:1},MessageFlags:{Ephemeral:64},
  ModalBuilder:Builder,TextInputBuilder:Builder,TextInputStyle:{Short:1,Paragraph:2},
  client:{},state,saveState:()=>{saves++;},staff:()=>false,getCfg:()=>({}),replyFlags:()=>64,
  BRAND:"NOTKING",PURPLE:0x7b2cff
 });
 const guild={id:"guild",ownerId:"admin",roles:{cache:{has:()=>true}}};
 const user={id:"admin"};
 return {handler,state,guild,user,get saves(){return saves;}};
}

test("application panel and log channel selectors save their respective settings",async()=>{
 const ctx=setup();
 for(const [kind,field,channelId] of [
  ["panelchannel","panelChannel","panel-new"],
  ["logchannel","logChannel","log-new"]
 ]){
  let picker;
  const button={guild:ctx.guild,user:ctx.user,customId:"appdash:"+kind+":staff",
   isButton:()=>true,isChannelSelectMenu:()=>false,isRoleSelectMenu:()=>false,
   isStringSelectMenu:()=>false,isModalSubmit:()=>false,
   update:async payload=>{picker=payload;return undefined;},
   reply:async()=>{throw new Error("unexpected reply");}
  };
  await ctx.handler(button);
  const menu=picker.components[0].components[0];
  assert.equal(menu.customId,"appdash:channel:"+kind+":staff");
  let updated;
  const select={guild:ctx.guild,user:ctx.user,customId:menu.customId,values:[channelId],
   isButton:()=>false,isChannelSelectMenu:()=>true,isRoleSelectMenu:()=>false,
   isStringSelectMenu:()=>false,isModalSubmit:()=>false,
   update:async payload=>{updated=payload;return undefined;},
   reply:async()=>{throw new Error("unexpected reply");}
  };
  await ctx.handler(select);
  assert.equal(ctx.state.applicationTypes.guild[0][field],channelId);
  assert.match(updated.content,/channel saved/);
  assert.ok(updated.embeds?.length);
 }
 assert.equal(ctx.saves,2);
});


test("application ticket access role selection is persisted and shown in the dashboard",async()=>{
 const ctx=setup();
 let updated;
 const select={guild:ctx.guild,user:ctx.user,customId:"appdash:roles:staff",values:["role-a","role-b"],
  isButton:()=>false,isChannelSelectMenu:()=>false,isRoleSelectMenu:()=>true,
  isStringSelectMenu:()=>false,isModalSubmit:()=>false,
  update:async payload=>{updated=payload;return undefined;},
  reply:async()=>{throw new Error("unexpected reply");}
 };
 await ctx.handler(select);
 assert.deepEqual(ctx.state.applicationTypes.guild[0].accessRoles,["role-a","role-b"]);
 assert.ok(updated.embeds?.length,"updated dashboard should include its embed");
 assert.match(updated.embeds[0].description,/Ticket access roles/);
 assert.match(updated.embeds[0].description,/<@&role-a>/);
 assert.match(updated.embeds[0].description,/<@&role-b>/);
 assert.equal(ctx.saves,1);
});

const {getApplicationEligibility}=require("../src/features/interactions/applicationDashboard");

test("application cooldown blocks another submission until configured days pass",()=>{
 const submittedAt=1_000_000;
 const entries=[{userId:"applicant",status:"declined",submittedAt,messageId:"one"}];
 assert.deepEqual(getApplicationEligibility(entries,"applicant",3,submittedAt+2*86400000),{
  blocked:true,reason:"cooldown",remainingMs:86400000
 });
 assert.equal(getApplicationEligibility(entries,"applicant",3,submittedAt+3*86400000).blocked,false);
});

test("accepted applicants are blocked permanently, even after cooldown",()=>{
 const entries=[{userId:"applicant",status:"accepted",submittedAt:1,messageId:"one"}];
 assert.deepEqual(getApplicationEligibility(entries,"applicant",3,1+400*86400000),{
  blocked:true,reason:"accepted",remainingMs:0
 });
});

test("pending applications cannot be duplicated while awaiting review",()=>{
 const entries=[{userId:"applicant",status:"pending",submittedAt:1,messageId:"one"}];
 assert.equal(getApplicationEligibility(entries,"applicant",0,999999999).reason,"pending");
});

test("cooldown is per applicant and can be disabled with zero days",()=>{
 const entries=[{userId:"someone-else",status:"declined",submittedAt:1,messageId:"one"}];
 assert.equal(getApplicationEligibility(entries,"applicant",3,2).blocked,false);
 const own=[{userId:"applicant",status:"declined",submittedAt:1,messageId:"two"}];
 assert.equal(getApplicationEligibility(own,"applicant",0,2).blocked,false);
});
