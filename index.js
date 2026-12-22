const {Client,GatewayIntentBits,Partials,REST,Routes,SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType,ChannelSelectMenuBuilder,RoleSelectMenuBuilder,UserSelectMenuBuilder,StringSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,MessageFlags,AuditLogEvent,ApplicationIntegrationType,InteractionContextType,AutoModerationRuleTriggerType,AutoModerationRuleEventType,AutoModerationRuleKeywordPresetType,AutoModerationActionType} = require("discord.js");
const fs=require("node:fs"), path=require("node:path"), http=require("node:http");
let aiVoiceClient=null;
const {loadFeatureModule,createIsolatedClient}=require("./src/core/isolation");
const {musicDuration,mcStatusText,slugify,splitPrefixArgs}=loadFeatureModule("shared helpers",()=>require("./src/utils/helpers"),{musicDuration:()=>"0:00",mcStatusText:()=>"Unknown",slugify:x=>String(x||"").toLowerCase(),splitPrefixArgs:x=>String(x||"").split(/\s+/)});
const {resolveYouTubeChannelId,fetchYouTubeFeed,youtubeLiveState}=loadFeatureModule("YouTube integration",()=>require("./src/integrations/youtube"),{resolveYouTubeChannelId:async()=>null,fetchYouTubeFeed:async()=>[],youtubeLiveState:async()=>({live:false,liveContent:false})});
const {imageData}=loadFeatureModule("image utilities",()=>require("./src/utils/images"),{imageData:async()=>null});
const {fetchMcStatus}=loadFeatureModule("Minecraft integration",()=>require("./src/integrations/minecraft"),{fetchMcStatus:async()=>({online:false,players:{online:0,max:0}})});
const {createMinecraftPanel}=loadFeatureModule("Minecraft panel",()=>require("./src/features/minecraft/panel"),{createMinecraftPanel:()=>({mcPanelPayload:()=>({embeds:[]}),updateMcPanel:async()=>{}})});
const {createMinecraftActivity}=loadFeatureModule("Minecraft activity",()=>require("./src/features/minecraft/activity"),{createMinecraftActivity:()=>({setup:async()=>{throw new Error("Minecraft activity monitoring is unavailable.");},poll:async()=>{}})});
const {createTicketSystem}=loadFeatureModule("ticket system",()=>require("./src/features/tickets/system"),{createTicketSystem:()=>({openTicket:async()=>null,createTicket:async()=>null,closeTicket:async()=>null})});
const {createMusicPanelRenderer}=loadFeatureModule("music panel",()=>require("./src/features/music/panel"),{createMusicPanelRenderer:()=>({musicPanelPayload:()=>({embeds:[],components:[]})})});
const {createMusicEngine}=loadFeatureModule("music engine",()=>require("./src/features/music/engine"),{createMusicEngine:()=>({musicSessions:new Map(),musicEmbed:()=>null,resolveMusicTrack:async()=>null,createMusicPanel:()=>null,refreshMusicPanel:async()=>{},startMusicTrack:async()=>{},musicPlayNext:async()=>{},musicHandleTrackEnd:async()=>{},musicHandleTrackError:async()=>{},musicSessionFor:()=>null,createMusicSession:()=>null,maintain247Connections:async()=>{}})});
const {createSimpleGames}=loadFeatureModule("simple games",()=>require("./src/features/games/simple"),{createSimpleGames:()=>({truthDarePanel:()=>({content:"This game is temporarily unavailable."}),coinflipPanel:()=>({content:"This game is temporarily unavailable."}),dicePanel:()=>({content:"This game is temporarily unavailable."}),gamePrompts:[]})});
const {createGameProfiles}=loadFeatureModule("game profiles",()=>require("./src/features/games/profiles"),{createGameProfiles:()=>({gameUser:()=>({}),awardGameXp:()=>{},randomCreature:()=>null,gameText:x=>String(x||""),creatureRarity:()=>"common",rarityPower:()=>1})});
const {createWelcomeFeature}=loadFeatureModule("welcome feature",()=>require("./src/features/welcome/feature"),{createWelcomeFeature:()=>({welcomeEmbed:()=>null})});
const {createMemberCounter}=loadFeatureModule("member counter",()=>require("./src/features/members/counter"),{createMemberCounter:()=>({updateMemberCounter:async()=>{}})});
const {createModerationLogger}=loadFeatureModule("moderation logger",()=>require("./src/features/moderation/logging"),{createModerationLogger:()=>({recordMod:async()=>false})});
const {createNativeAutoMod}=loadFeatureModule("native AutoMod",()=>require("./src/features/automod/native"),{createNativeAutoMod:()=>({syncNativeAutoMod:async()=>[]})});
const {createAuditLogger}=loadFeatureModule("audit logger",()=>require("./src/utils/logger"),{createAuditLogger:()=>({sendLog:async()=>false})});

const {registerInviteEvents}=loadFeatureModule("invite events",()=>require("./src/events/invites"),{registerInviteEvents:()=>{}});
const {registerWelcomeEvents}=loadFeatureModule("welcome events",()=>require("./src/events/welcome"),{registerWelcomeEvents:()=>{}});
const {registerMessageLogEvents}=loadFeatureModule("message log events",()=>require("./src/events/messageLogs"),{registerMessageLogEvents:()=>{}});
const {registerVoiceEvents}=loadFeatureModule("voice events",()=>require("./src/events/voice"),{registerVoiceEvents:()=>{}});
const {startVoiceAiBot,INVITE_URL:AI_VOICE_INVITE_URL}=require("./src/features/voice/standaloneBot");
const {registerAuditEvents}=loadFeatureModule("audit events",()=>require("./src/events/audit"),{registerAuditEvents:()=>{}});
const {registerMemberProtectionEvents}=loadFeatureModule("member protection events",()=>require("./src/events/memberProtection"),{registerMemberProtectionEvents:()=>{}});
const {registerMemberLogEvents}=loadFeatureModule("member log events",()=>require("./src/events/memberLogs"),{registerMemberLogEvents:()=>{}});
const {registerGuildLifecycleEvents}=loadFeatureModule("guild lifecycle events",()=>require("./src/events/guildLifecycle"),{registerGuildLifecycleEvents:()=>{}});
const {registerAiAssistantEvents}=loadFeatureModule("AI assistant events",()=>require("./src/events/aiAssistant"),{registerAiAssistantEvents:()=>{}});
const {createInteractionHandler}=loadFeatureModule("interaction router",()=>require("./src/events/interactionHandler"),{createInteractionHandler:()=>async i=>{if(i?.isRepliable?.())await i.reply({content:"NOTKING interactions are temporarily unavailable. Other bot features remain online.",flags:MessageFlags.Ephemeral}).catch(()=>{});return true;}});
const {createGiveawayFeature}=loadFeatureModule("giveaway feature",()=>require("./src/features/giveaways/feature"),{createGiveawayFeature:()=>({endGiveaway:async()=>{}})});
const {state,configs,saveState,getCfg,setCfg}=require("./src/core/storage").createStorage({fs,path,rootDir:process.cwd()});
const {sendLog}=createAuditLogger({getCfg});
const configPath=path.join(process.cwd(),"data","config.json");
const statePath=path.join(process.cwd(),"data","state.json");
function xpKey(g,u){return g+":"+u;}const {gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower}=createGameProfiles({state,saveState,xpKey});const inviteCache=new Map();const snipeCache=new Map();
async function pollYouTubeSubscriptions(){
 for(const [guildId,cfg] of Object.entries(configs)){
  const subs=[...(cfg.youtubeSubscriptions||[])];
  if(!subs.length)continue;
  let changed=false;
  for(const sub of subs){
   try{
    if(!sub.channelId||!sub.discordChannelId)continue;
    const items=await fetchYouTubeFeed(sub.channelId);
    if(!items.length)continue;
    const latest=items[0];
    const notify=async(item,isLive)=>{
     const ch=await client.channels.fetch(sub.discordChannelId).catch(()=>null);
     if(!ch?.isTextBased())throw new Error("Notification destination is missing or is not a text channel.");
     const d=state.globalCustomization?.studio?.announcements||{},raw=String(d.color||"E62117").replace(/^#/,""),channelName=item.name||sub.channelName||"YouTube",type=isLive?"live stream":"new video",title=String(d.title||"{channel} • {title}").replaceAll("{channel}",channelName).replaceAll("{title}",String(item.title||"New video")).replaceAll("{type}",type).slice(0,250),description=String(d.description||"{channel} {type} is now available!").replaceAll("{channel}",channelName).replaceAll("{title}",String(item.title||"New video")).replaceAll("{type}",type).slice(0,4000),embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):0xE62117).setAuthor({name:channelName}).setTitle(title).setDescription(description).setURL(item.url).setTimestamp();if(d.image&&/^https:\/\//i.test(d.image))embed.setImage(d.image);else if(state.globalCustomization?.logoImage)embed.setThumbnail(state.globalCustomization.logoImage);
     await ch.send({embeds:[embed],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel(String(d.buttons?.["youtube:watch"]||"Watch on YouTube").slice(0,80)).setStyle(ButtonStyle.Link).setURL(item.url))],allowedMentions:{parse:[]}});
    };
    if(!sub.lastVideoId){
     sub.lastVideoId=latest.id;
     sub.channelName=latest.name||sub.channelName||sub.channelId;
     changed=true;
    }else if(sub.lastVideoId!==latest.id){
     const fresh=[];
     for(const item of items){if(item.id===sub.lastVideoId)break;fresh.push(item);}
     let delivered=true;
     for(const item of fresh.reverse()){
      const live=await youtubeLiveState(item.id);
      if(live.live){
       await notify(item,true);
       sub.lastLiveNotifiedId=item.id;
      }else if(live.liveContent){
       sub.pendingLiveVideoId=item.id;
      }else{
       await notify(item,false);
      }
      sub.channelName=item.name||sub.channelName;
     }
     if(delivered){
      sub.lastVideoId=latest.id;
      changed=true;
     }
    }
    if(sub.pendingLiveVideoId){
     const pending=items.find(x=>x.id===sub.pendingLiveVideoId);
     if(pending){
      const live=await youtubeLiveState(pending.id);
      if(live.live&&sub.lastLiveNotifiedId!==pending.id){
       await notify(pending,true);
       sub.lastLiveNotifiedId=pending.id;
       sub.pendingLiveVideoId=null;
       changed=true;
      }
     }
    }
    if(latest.name&&sub.channelName!==latest.name){sub.channelName=latest.name;changed=true;}
   }catch(e){
    console.error("YouTube notification check failed for "+(sub.channelId||"unknown channel")+" in guild "+guildId+":",e);
   }
  }
  if(changed){
   configs[guildId]={...cfg,youtubeSubscriptions:subs};
   fs.mkdirSync(path.dirname(configPath),{recursive:true});
   fs.writeFileSync(configPath,JSON.stringify(configs,null,2));
  }
 }
}


const DEFAULT_TICKETS=[{key:"general",label:"General Support",emoji:"🌿"},{key:"bug",label:"Bug Report",emoji:"🐝"},{key:"player",label:"Report a Player",emoji:"👮"}];
const uiText=value=>{let out=String(value??"");const fallbacks={success:"✅",error:"❌",warning:"⚠️",info:"ℹ️",loading:"⏳",welcome:"👋",goodbye:"🚪",ticket:"🎫",moderation:"🛡️",music:"🎵",games:"🎮",premium:"💎",security:"🔐",settings:"⚙️"};for(const [key,emoji] of Object.entries(fallbacks)){const custom=state.globalEmojis?.[key];if(custom)out=out.split(emoji).join(custom);}return out;};
const {updateMemberCounter}=createMemberCounter({getCfg});
const premiumEmbed=(guildId,title,description)=>{const raw=String(state.globalCustomization?.embedColor||"7B2CFF").replace(/^#/,""),color=/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE,logo=state.globalCustomization?.logoImage,embed=new EmbedBuilder().setColor(color).setTitle(uiText(title)).setDescription(uiText(description)).setTimestamp();return embed;};
function ticketTypes(guildId){const base=getCfg(guildId).ticketTypes||DEFAULT_TICKETS,overrides=state.globalCustomization?.studio?.tickets?.buttons||{};return base.map(t=>{const label=overrides[t.key],emoji=overrides["emoji:"+t.key];return {...t,...(label?{label:String(label).slice(0,80)}:{}),...(emoji?{emoji:String(emoji).slice(0,32)}:{})};});}
function ticketOptionEmoji(value,guildId){if(typeof value!=="string"||!value.trim())return undefined;const raw=value.trim(),custom=raw.match(/^<(a?):([A-Za-z0-9_]{2,32}):(\d{17,20})>$/);if(custom){const emoji=client.guilds.cache.get(guildId)?.emojis.cache.get(custom[3]);if(!emoji||emoji.available===false)return undefined;return {id:emoji.id,name:emoji.name||custom[2],animated:Boolean(emoji.animated)};}if(/[<>]/.test(raw)||/^\d{15,}$/.test(raw))return undefined;return raw;}
function ticketOwner(channel){return state.tickets?.[channel?.id]?.owner||channel?.topic?.match(/ticket-owner:(\d+)/)?.[1];}
const {welcomeEmbed}=createWelcomeFeature({getCfg,EmbedBuilder,state});
function setupPanel(guildId,page=0,channelId=null){
const c=getCfg(guildId),pages=["Overview","Roles","Logs","Moderation","Ticket Setup","Welcome Setup","Automation","Branding","Application Setup","AI Assistant"];
page=Math.max(0,Math.min(pages.length-1,Number(page)||0));
const rows=[],summary=[];
const channel=(key,label,type=ChannelType.GuildText)=>rows.push(new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("setup:channel:"+page+":"+key).setPlaceholder(label).setChannelTypes(type).setMinValues(0).setMaxValues(1)));
const role=(key,label)=>rows.push(new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("setup:role:"+page+":"+key).setPlaceholder(label).setMinValues(0).setMaxValues(1)));
const choice=(key,label,options)=>rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("setup:setting:"+key).setPlaceholder(label).addOptions(options)));
const edit=(key,label)=>new ButtonBuilder().setCustomId("setup:edit:"+key).setLabel(label).setStyle(ButtonStyle.Primary);
const show=(label,value)=>summary.push("**"+label+":** "+value);
if(page===0){
show("Welcome setup","Open the Welcome Setup panel to customize join and leave messages.");show("Ticket setup","Open the Ticket Setup panel to configure private support tickets.");show("Application setup","Open the Application Setup panel to configure staff applications.");show("Moderation","Open the Moderation panel to configure server protection.");
}else if(page===1){
role("staffRole","Staff role");role("autoRoleBot","Automatic role for new bots");role("autoRoleHuman","Automatic role for human members");
show("Staff role",c.staffRole?"<@&"+c.staffRole+">":"Not set");show("Bot auto-role",c.autoRoleBot?"<@&"+c.autoRoleBot+">":"Not set");show("Human auto-role",c.autoRoleHuman||c.autoRole?"<@&"+(c.autoRoleHuman||c.autoRole)+">":"Not set");show("Extra owners",(c.extraOwners||[]).length?c.extraOwners.map(x=>"<@"+x+">").join(", "):"None");
}else if(page===2){
channel("auditLogChannel","Server activity log channel");
show("Activity log channel",c.auditLogChannel?"<#"+c.auditLogChannel+">":"Not set • use /setauditlog");
}else if(page===3){
const a={enabled:false,blockInvites:true,blockLinks:false,...(c.automod||{})};
choice("automod.enabled","Auto moderation",[{label:"Enable automod",value:"true"},{label:"Disable automod",value:"false"}]);
choice("automod.blockInvites","Discord invite filtering",[{label:"Block invites",value:"true"},{label:"Allow invites",value:"false"}]);
choice("automod.blockLinks","External link filtering",[{label:"Block external links",value:"true"},{label:"Allow external links",value:"false"}]);
choice("minAccountAgeDays","New account protection",[{label:"Off",value:"0"},{label:"Minimum 1 day",value:"1"},{label:"Minimum 3 days",value:"3"},{label:"Minimum 7 days",value:"7"},{label:"Minimum 14 days",value:"14"},{label:"Minimum 30 days",value:"30"}]);
show("Automod",a.enabled?"🟢 Enabled":"🔴 Disabled");show("Invite links",a.blockInvites?"Blocked":"Allowed");show("External links",a.blockLinks?"Blocked":"Allowed");show("Blocked words",(a.badWords||[]).length?(a.badWords||[]).join(", "):"None");show("New-account minimum",c.minAccountAgeDays?(c.minAccountAgeDays+" days"):"Off");
}else if(page===4){
channel("ticketCategory","Ticket category",ChannelType.GuildCategory);role("staffRole","Ticket staff role");role("ticketControlRole","Ticket control role");
show("Ticket category",c.ticketCategory?"<#"+c.ticketCategory+">":"Not set");show("Staff role",c.staffRole?"<@&"+c.staffRole+">":"Not set");show("Ticket control role",c.ticketControlRole?"<@&"+c.ticketControlRole+">":"Not set");show("Ticket transcripts","Sent to the configured audit log channel.");show("Ticket types",ticketTypes(guildId).map(t=>t.emoji+" "+t.label).join("\n"));show("Manage ticket types","Use /ticket-setup to manage ticket categories and the panel.");rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("setup:publishTicket").setLabel("Publish Ticket Panel Here").setEmoji("🎟️").setStyle(ButtonStyle.Success)));
}else if(page===5){
channel("welcomeChannel","Welcome channel");channel("inviteChannel","Invite announcements channel");channel("goodbyeChannel","Goodbye channel");
show("Welcome channel",c.welcomeChannel?"<#"+c.welcomeChannel+">":"Not set");show("Invite announcements channel",c.inviteChannel?"<#"+c.inviteChannel+">":"Not set • select a channel above");show("Welcome status",c.welcomeEnabled===false?"Disabled":"Enabled");show("Welcome title",c.welcomeTitle||"Not set");show("Welcome message",c.welcomeMessage||"Not set");show("Banner",c.welcomeImage||"Not set");show("Embed colour",c.welcomeColor||"Not set");show("Footer",c.welcomeFooter||"Not set");show("Goodbye channel",c.goodbyeChannel?"<#"+c.goodbyeChannel+">":"Not set");show("Auto-role",c.autoRole?"<@&"+c.autoRole+">":"Not set");show("Level-up channel",c.levelChannel?"<#"+c.levelChannel+">":"Not set");
rows.push(new ActionRowBuilder().addComponents(edit("welcomeMessage","Edit message"),edit("welcomeTitle","Edit title"),edit("welcomeImage","Edit banner"),edit("welcomeColor","Edit colour"),edit("welcomeFooter","Edit footer")));
}else if(page===6){

show("Auto-responses",(c.autoResponses||[]).length+" configured • use /autoresponse");show("Auto-reactions",(c.autoReactions||[]).length+" configured • use /autoreact");show("Sticky messages",Object.keys(c.sticky||{}).length+" channels • use /sticky in a channel");show("Automod blocked words",(c.automod?.badWords||[]).length+" • configure on Moderation page");
}else if(page===7){
show("Server bot nickname","Use /botprofile");show("Server bot avatar/banner","Use /botprofile with an HTTPS image URL");
}else if(page===8){
channel("applicationChannel","Application inbox");role("applicationAcceptedRole","Accepted application role");
show("Application inbox",c.applicationChannel?"<#"+c.applicationChannel+">":"Not set");show("Accepted role",c.applicationAcceptedRole?"<@&"+c.applicationAcceptedRole+">":"Not set");show("Application form","Members use the button on the published panel to submit their answers.");
rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("setup:publishApplication").setLabel("Publish Application Panel Here").setEmoji("📝").setStyle(ButtonStyle.Success)));
}else if(page===9){
channel("aiChannel","AI assistant channel");
show("AI channel",c.aiChannel?"<#"+c.aiChannel+">":"Not set");
show("AI API key",process.env.GEMINI_API_KEY?"Configured in FadeHost":"Missing GEMINI_API_KEY in FadeHost");
show("AI model",process.env.GEMINI_MODEL||"gemini-3.8-flash (default)");
show("Personality",c.aiPersonality||"Friendly, welcoming, and helpful.");
show("Server FAQ",c.aiFaq?"Configured ("+c.aiFaq.length+" characters)":"Not configured");
rows.push(new ActionRowBuilder().addComponents(edit("aiFaq","Edit server FAQ"),edit("aiPersonality","Edit personality")));
}
const pageDescriptions=[
 "Your server setup hub. Pick a section below to configure roles, moderation, welcome messages and more.",
 "Choose the roles NOTKING should use. Human auto-role is also applied to existing human members when selected.",
 "Choose where server activity logs should be sent.",
 "Control automatic moderation and new-account protection.",
 "Configure ticket permissions and publish the support panel.",
 "Set welcome and goodbye channels and customize the welcome message.",
 "Review your automation tools and the commands used to manage them.",
 "Manage the bot's server-specific appearance.",
 "Choose where applications are received and which role approved applicants get.",
 "Configure the AI assistant channel, personality and server FAQ."
];
const nav=new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("setup:navigate").setPlaceholder("⚙️ Jump to a setup section").addOptions(pages.map((name,index)=>({label:name,value:String(index),description:pageDescriptions[index].slice(0,100),default:index===page}))));
const embed=premiumEmbed(guildId,"⚙️ Server Setup • "+pages[page],pageDescriptions[page]);
if(page===0){
 const configured=[
  ["Roles",Boolean(c.staffRole||c.autoRoleHuman||c.autoRoleBot||c.autoRole)],
  ["Activity logs",Boolean(c.auditLogChannel)],
  ["Moderation",Boolean(c.automod?.enabled)],
  ["Welcome",Boolean(c.welcomeChannel)],
  ["Tickets",Boolean(c.ticketCategory||c.ticketPanelChannel)],
  ["Applications",Boolean(c.applicationChannel)]
 ];
 embed.addFields({name:"Setup checklist",value:configured.map(([name,done])=>(done?"✅ ":"⬜ ")+name).join("\n"),inline:true},{name:"Getting started",value:"1. Select a section from the menu.\n2. Choose a channel or role, or open an editor.\n3. Your changes save automatically.",inline:true});
}else if(summary.length){
 for(let index=0;index<summary.length;index+=5){
  const chunk=summary.slice(index,index+5);
  embed.addFields({name:index===0?"Current configuration":"More settings",value:chunk.join("\n").slice(0,1024)});
 }
}
const notes={3:"Tip: blocked words are managed with /automod addword and /automod removeword.",4:"Tip: choose the ticket category and staff role, then publish the panel.",5:"Tip: use Preview to check the welcome embed before publishing or testing it.",6:"Manage rules with /autoresponse, /autoreact and /sticky.",8:"Choose the application inbox and accepted role, then publish the application panel."};
if(notes[page])embed.addFields({name:"Helpful note",value:notes[page]});
embed.setFooter({text:"NOTKING Quick Setup • "+(page+1)+" of "+pages.length+" • Changes save automatically"});
return {embeds:[embed],components:[nav,...rows]};
}

const token=process.env.DISCORD_TOKEN, guildId=process.env.GUILD_ID, BRAND=process.env.BOT_BRAND||"NOTKING__", PURPLE=0x7B2CFF;
if(!token){console.error("Missing DISCORD_TOKEN in FadeHost environment variables.");process.exit(1);}
const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildInvites,GatewayIntentBits.GuildMessages,GatewayIntentBits.GuildMessageReactions,GatewayIntentBits.MessageContent,GatewayIntentBits.GuildModeration,GatewayIntentBits.GuildVoiceStates,GatewayIntentBits.AutoModerationConfiguration,GatewayIntentBits.AutoModerationExecution],partials:[Partials.GuildMember,Partials.User,Partials.Message,Partials.Channel,Partials.Reaction]});
aiVoiceClient=startVoiceAiBot(process.env.AI_VOICE_BOT_TOKEN);
// Optional HTTP health endpoint for external uptime monitors (e.g. UptimeRobot).
const healthPort=Number(process.env.PORT||process.env.SERVER_PORT||0);
if(Number.isInteger(healthPort)&&healthPort>0){
 const healthServer=http.createServer((req,res)=>{
  if(req.method!=="GET"||String(req.url||"").split("?")[0]!=="/health"){res.writeHead(404,{"content-type":"text/plain"});return res.end("Not found");}
  const online=client.isReady();
  res.writeHead(online?200:503,{"content-type":"application/json","cache-control":"no-store"});
  res.end(JSON.stringify({bot:"NOTKING",status:online?"online":"offline"}));
 });
 healthServer.on("error",error=>console.error("Health endpoint failed to start:",error.message));
 healthServer.listen(healthPort,"0.0.0.0",()=>console.log("NOTKING health endpoint listening on port "+healthPort+" (/health)."));
}
const eventClient=createIsolatedClient(client);
const BOT_OWNER_ID="1227425503384698967";
const {recordMod}=createModerationLogger({client,sendLog,EmbedBuilder,PURPLE,state,saveState});
registerInviteEvents({client:eventClient,inviteCache,xpKey,state,saveState,sendLog,EmbedBuilder,PURPLE,getCfg});
registerWelcomeEvents({client:eventClient,getCfg,EmbedBuilder,PURPLE,welcomeEmbed,state});
registerAiAssistantEvents({client:eventClient,getCfg});
registerMessageLogEvents({client:eventClient,snipeCache,sendLog,EmbedBuilder});
registerVoiceEvents({client:eventClient,sendLog,EmbedBuilder,getCfg,state,saveState,PURPLE});
registerAuditEvents({client:eventClient,getCfg,AuditLogEvent,sendLog,EmbedBuilder,recordMod,premiumEmbed});
registerMemberProtectionEvents({client:eventClient,getCfg,state,saveState,sendLog,premiumEmbed,recordMod,EmbedBuilder});
registerMemberLogEvents({client:eventClient,updateMemberCounter,sendLog,EmbedBuilder});
registerGuildLifecycleEvents({client:eventClient,ownerId:BOT_OWNER_ID,ChannelType,PermissionFlagsBits,EmbedBuilder,PURPLE});
const {syncNativeAutoMod}=createNativeAutoMod({PermissionFlagsBits,AutoModerationActionType,AutoModerationRuleEventType,AutoModerationRuleTriggerType,AutoModerationRuleKeywordPresetType,getCfg,client});
const giveawayFeature=createGiveawayFeature({state,saveState,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,recordMod});
const {endGiveaway}=giveawayFeature;
client.on("messageReactionAdd",(reaction,user)=>giveawayFeature.handleReaction(reaction,user,true));
client.on("messageReactionRemove",(reaction,user)=>giveawayFeature.handleReaction(reaction,user,false));

const {Shoukaku,Connectors}=require("shoukaku");
const {truthDarePanel,coinflipPanel,dicePanel,gamePrompts}=createSimpleGames({premiumEmbed,state,ActionRowBuilder,ButtonBuilder,ButtonStyle});

const akinatorSessions=new Map();
const akinatorTimers=new Map();
function resetAkinatorTimeout(message,userId){
 const oldTimer=akinatorTimers.get(message.id);if(oldTimer)clearTimeout(oldTimer);
 const timer=setTimeout(async()=>{
  akinatorTimers.delete(message.id);
  const session=akinatorSessions.get(message.id);if(!session||session.userId!==userId)return;
  akinatorSessions.delete(message.id);
  const expiredEmbed=new EmbedBuilder().setColor(0xE74C3C).setTitle("ERROR").setDescription("Game data not found.");
  await message.edit({embeds:[expiredEmbed],components:[akinatorStartRow(userId)]}).catch(()=>{});
 },25000);
 akinatorTimers.set(message.id,timer);
}
function stopAkinatorTimeout(messageId){const timer=akinatorTimers.get(messageId);if(timer)clearTimeout(timer);akinatorTimers.delete(messageId);}
function akinatorStartRow(userId){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("akinator:start:"+userId).setLabel("Start").setStyle(ButtonStyle.Success));}
function akinatorPayload(session){
 const requested="**Requested by:** <@"+session.userId+">\n\n";
 if(session.notice)return {embeds:[new EmbedBuilder().setColor(PURPLE).setTitle("🧞 NOTKING AKINATOR").setDescription(requested+session.notice+"\n\n**Question "+((session.aki.step||0)+1)+":** "+(session.aki.question||"Loading…")+"\n\n**Progress:** "+Math.round(session.aki.progression||0)+"%")],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("akinator:answer:0").setLabel("Yes").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("akinator:answer:1").setLabel("No").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("akinator:answer:2").setLabel("Don't know").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("akinator:answer:3").setLabel("Probably").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("akinator:answer:4").setLabel("Probably not").setStyle(ButtonStyle.Primary))]};
 if(session.phase==="ko"){const embed=new EmbedBuilder().setColor(0x2ECC71).setTitle("🎉 YOU BEAT AKINATOR!").setDescription(requested+"Akinator couldn't guess your character. You win!");return {embeds:[embed],components:[akinatorStartRow(session.userId)]};}
 if(session.phase==="guess"){
  const guess=session.guess||{};
  const embed=new EmbedBuilder().setColor(PURPLE).setTitle("🧞 NOTKING AKINATOR").setDescription(requested+"I think your character is **"+(guess.name_proposition||"this character")+"**!\n\n"+(guess.description_proposition||"Is this your character?")+"\n\n**Progress:** "+Math.round(session.aki.progression||0)+"%");
  if(guess.photo&&/^https?:\/\//i.test(guess.photo))embed.setImage(guess.photo);
  const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("akinator:correct").setLabel("Yes, that's it!").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("akinator:wrong").setLabel("No, continue").setStyle(ButtonStyle.Danger));
  return {embeds:[embed],components:[row]};
 }
 const embed=new EmbedBuilder().setColor(PURPLE).setTitle("🧞 NOTKING AKINATOR").setDescription(requested+"Think of any **real or fictional person/character**. I'll try to guess who it is!\n\n**Question "+((session.aki.step||0)+1)+":** "+(session.aki.question||"Loading…")+"\n\n**Progress:** "+Math.round(session.aki.progression||0)+"%");
 const labels=["Yes","No","Don't know","Probably","Probably not"];
 const row=new ActionRowBuilder().addComponents(labels.map((label,index)=>new ButtonBuilder().setCustomId("akinator:answer:"+index).setLabel(label).setStyle(index===0?ButtonStyle.Success:index===1?ButtonStyle.Danger:index===2?ButtonStyle.Secondary:ButtonStyle.Primary)));
 return {embeds:[embed],components:[row]};
}
async function startAkinatorGame(userId){const {AkinatorClient,Themes:AkinatorThemes}=await import("akinator-client");const options={language:"en",theme:AkinatorThemes.Character,childMode:false,retries:3};if(process.env.SCRAPERAPI_KEY)options.scraperApiKey=process.env.SCRAPERAPI_KEY;const aki=new AkinatorClient(options);await aki.start();return {userId,aki,phase:"questions",guess:null,notice:null};}
const musicSessions=new Map();
const LAVALINK_HOST=process.env.LAVALINK_HOST||"lavalink-v4.triniumhost.com";
const LAVALINK_PORT=process.env.LAVALINK_PORT||"443";
const LAVALINK_PASSWORD=process.env.LAVALINK_PASSWORD||"free";
const LAVALINK_SECURE=String(process.env.LAVALINK_SECURE??"true").toLowerCase()==="true";
const lavalinkNodes=[{name:process.env.LAVALINK_NAME||"Lavalink-1",url:LAVALINK_HOST+":"+LAVALINK_PORT,auth:LAVALINK_PASSWORD,secure:LAVALINK_SECURE}];
for(let nodeNumber=2;nodeNumber<=3;nodeNumber++){
 const host=process.env["LAVALINK_"+nodeNumber+"_HOST"],password=process.env["LAVALINK_"+nodeNumber+"_PASSWORD"];
 if(!host||!password)continue;
 const port=process.env["LAVALINK_"+nodeNumber+"_PORT"]||"443";
 const secure=String(process.env["LAVALINK_"+nodeNumber+"_SECURE"]??"true").toLowerCase()==="true";
 lavalinkNodes.push({name:process.env["LAVALINK_"+nodeNumber+"_NAME"]||"Lavalink-"+nodeNumber,url:host+":"+port,auth:password,secure});
}
const shoukaku=new Shoukaku(new Connectors.DiscordJS(client),lavalinkNodes,{resume:true,resumeByLibrary:false,resumeTimeout:60,moveOnDisconnect:true,reconnectTries:10,reconnectInterval:30,restTimeout:30,voiceConnectionTimeout:30});
shoukaku.on("ready",(name,resumed,resumedByLibrary)=>console.log("Lavalink node "+name+" connected. (resumed: "+Boolean(resumed)+", library-resumed: "+Boolean(resumedByLibrary)+")"));
console.log("[music] Configured Lavalink nodes: "+lavalinkNodes.map(node=>node.name+" ("+node.url+")").join(", "));
if(lavalinkNodes.length===1)console.warn("[music] Only one Lavalink node is configured. Add LAVALINK_2_HOST and LAVALINK_2_PASSWORD (and optionally LAVALINK_3_*) for automatic node failover.");
shoukaku.on("error",(name,error)=>{const message=String(error?.message||error);if(/429|too many websocket|rate.?limit/i.test(message))console.error("[music] Lavalink provider is rate-limiting or refusing websocket connections. Avoid repeated restarts; wait for the provider limit or configure a separate backup node.",error);else console.error("Lavalink node "+name+" error:",error);});
shoukaku.on("close",(name,code,reason)=>console.warn("Lavalink node "+name+" closed ("+code+"): "+(reason||"no reason")));
shoukaku.on("disconnect",(name,players)=>console.warn("Lavalink node "+name+" disconnected; affected players: "+players));
const {musicPanelPayload}=createMusicPanelRenderer({musicDuration,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,PURPLE,state});
const musicEngine=createMusicEngine({musicSessions,shoukaku,isLavalinkReady:()=>Boolean(shoukaku.getIdealNode()),musicPanelPayload,EmbedBuilder,PURPLE,client,getCfg,setCfg,PermissionFlagsBits});
const {musicEmbed,resolveMusicTrack,createMusicPanel,refreshMusicPanel,startMusicTrack,musicPlayNext,musicHandleTrackEnd,musicHandleTrackError,musicSessionFor,createMusicSession,maintain247Connections}=musicEngine;
const commands=[
new SlashCommandBuilder().setName("extraowner").setDescription("Manage trusted extra owners for this server.").addStringOption(o=>o.setName("action").setDescription("Add, remove or list").setRequired(true).addChoices({name:"Add",value:"add"},{name:"Remove",value:"remove"},{name:"List",value:"list"})).addUserOption(o=>o.setName("user").setDescription("User to add or remove").setRequired(false)),
new SlashCommandBuilder().setName("automod").setDescription("Manage Discord native AutoMod rules.").addStringOption(o=>o.setName("action").setDescription("AutoMod setting").setRequired(true).addChoices({name:"Enable all native protections",value:"enable"},{name:"Disable NOTKING native rules",value:"disable"},{name:"Block invite links",value:"invites_on"},{name:"Allow invite links",value:"invites_off"},{name:"Block external links",value:"links_on"},{name:"Allow external links",value:"links_off"},{name:"Add blocked word",value:"addword"},{name:"Remove blocked word",value:"removeword"},{name:"Allow a link domain",value:"allowdomain"},{name:"Remove allowed domain",value:"removedomain"},{name:"Configure spam thresholds",value:"spamconfig"},{name:"List AutoMod rules",value:"list"})).addStringOption(o=>o.setName("word").setDescription("Word or phrase to add or remove").setRequired(false).setMaxLength(60)).addStringOption(o=>o.setName("domain").setDescription("Domain to allow or remove, e.g. example.com").setRequired(false).setMaxLength(253)).addIntegerOption(o=>o.setName("spam_threshold").setDescription("Messages in window before flood removal (3–15)").setRequired(false).setMinValue(3).setMaxValue(15)).addIntegerOption(o=>o.setName("spam_window_seconds").setDescription("Flood detection window (5–30 seconds)").setRequired(false).setMinValue(5).setMaxValue(30)).addIntegerOption(o=>o.setName("repeat_threshold").setDescription("Repeated identical messages before removal (2–8)").setRequired(false).setMinValue(2).setMaxValue(8)),
new SlashCommandBuilder().setName("botavatar").setDescription("Change the global bot avatar (bot owner only).").addStringOption(o=>o.setName("image_url").setDescription("HTTPS image URL").setRequired(true).setMaxLength(500)),
new SlashCommandBuilder().setName("customize").setDescription("Open the global NOTKING owner customization dashboard."),
new SlashCommandBuilder().setName("delete").setDescription("Select and delete multiple channels (NOTKING bot owner only)."),
new SlashCommandBuilder().setName("create").setDescription("Create a channel (NOTKING bot owner only).").addStringOption(o=>o.setName("name").setDescription("New channel name").setRequired(true).setMaxLength(100)).addStringOption(o=>o.setName("type").setDescription("Channel type").setRequired(true).addChoices({name:"Text",value:"text"},{name:"Forum",value:"forum"},{name:"Voice",value:"voice"})).addBooleanOption(o=>o.setName("private").setDescription("Hide it from everyone except you and the bot").setRequired(false)).addChannelOption(o=>o.setName("category").setDescription("Optional category to put the channel in").setRequired(false).addChannelTypes(ChannelType.GuildCategory)),
new SlashCommandBuilder().setName("botprofile").setDescription("Customize the bot profile in this server only.").addStringOption(o=>o.setName("name").setDescription("Server nickname (use none to reset)").setRequired(false).setMinLength(2).setMaxLength(32)).addStringOption(o=>o.setName("description").setDescription("Server bio/description (max 190 chars; use none to clear)").setRequired(false).setMaxLength(190)).addStringOption(o=>o.setName("avatar_url").setDescription("HTTPS image URL for this server avatar (use none to reset)").setRequired(false).setMaxLength(500)).addStringOption(o=>o.setName("banner_url").setDescription("HTTPS image URL for this server banner (use none to reset)").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

new SlashCommandBuilder().setName("ping").setDescription("Check bot latency."),
new SlashCommandBuilder().setName("commandchannel").setDescription("Restrict which commands can be used in a channel.").addStringOption(o=>o.setName("action").setDescription("Set, clear or list channel rules").setRequired(true).addChoices({name:"Set allowed commands",value:"set"},{name:"Clear restrictions",value:"clear"},{name:"List restrictions",value:"list"})).addChannelOption(o=>o.setName("channel").setDescription("Channel to configure (defaults to this channel)").setRequired(false).addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)).addStringOption(o=>o.setName("commands").setDescription("Comma-separated command names, e.g. play,queue,skip").setRequired(false).setMaxLength(1000)),
new SlashCommandBuilder().setName("vclimit").setDescription("Set the user limit for a voice channel.").addIntegerOption(o=>o.setName("limit").setDescription("Maximum users (0 means unlimited)").setRequired(true).setMinValue(0).setMaxValue(99)).addChannelOption(o=>o.setName("channel").setDescription("Voice channel (defaults to your current voice channel)").setRequired(false).addChannelTypes(ChannelType.GuildVoice)),
new SlashCommandBuilder().setName("snipe").setDescription("Show a recently deleted message in this channel.").addIntegerOption(o=>o.setName("index").setDescription("Which recent deletion to show (1 is newest, up to 5)").setRequired(false).setMinValue(1).setMaxValue(5)),
new SlashCommandBuilder().setName("help").setDescription("Show bot commands or details for one command.").addStringOption(o=>o.setName("command").setDescription("Command name without the slash").setRequired(false).setMaxLength(32)),
new SlashCommandBuilder().setName("serverinfo").setDescription("Show server information."),
new SlashCommandBuilder().setName("userinfo").setDescription("Show member information.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(false)),
new SlashCommandBuilder().setName("avatar").setDescription("Show a member avatar.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(false)),
new SlashCommandBuilder().setName("embed").setDescription("Create and publish a custom server embed.").addStringOption(o=>o.setName("title").setDescription("Embed title").setRequired(true).setMaxLength(256)).addStringOption(o=>o.setName("description").setDescription("Embed message").setRequired(true).setMaxLength(4000)).addStringOption(o=>o.setName("image_url").setDescription("Optional HTTPS image URL").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
new SlashCommandBuilder().setName("announce").setDescription("Post an announcement.").addStringOption(o=>o.setName("message").setDescription("Message").setRequired(true).setMaxLength(1900)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("dm").setDescription("DM a member.").addUserOption(o=>o.setName("member").setDescription("Recipient").setRequired(true)).addStringOption(o=>o.setName("message").setDescription("Message").setRequired(true).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
new SlashCommandBuilder().setName("quicksetup").setDescription("Open the owner-only interactive server configuration panel."),
new SlashCommandBuilder().setName("ai-setup").setDescription("Configure the AI assistant channel, server FAQ and personality.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("ticket-setup").setDescription("Open the interactive ticket panel setup."),
new SlashCommandBuilder().setName("ticketadd").setDescription("Give a member access to this ticket.").addUserOption(o=>o.setName("member").setDescription("Member to add").setRequired(true)),
new SlashCommandBuilder().setName("ticketremove").setDescription("Remove a member from this ticket.").addUserOption(o=>o.setName("member").setDescription("Member to remove").setRequired(true)),
 new SlashCommandBuilder().setName("lock").setDescription("Lock this ticket so non-staff members can only view it."),
 new SlashCommandBuilder().setName("unlock").setDescription("Unlock this ticket so its members can chat."),
new SlashCommandBuilder().setName("application").setDescription("Open the configurable application setup dashboard.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("changelog").setDescription("Post a changelog.").addStringOption(o=>o.setName("title").setDescription("Title").setRequired(true).setMaxLength(200)).addStringOption(o=>o.setName("details").setDescription("Details").setRequired(true).setMaxLength(3500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("rules").setDescription("Post the server community rules in this channel."),
new SlashCommandBuilder().setName("goodbye").setDescription("Set or disable the goodbye message channel.").addStringOption(o=>o.setName("action").setDescription("Set this channel or disable goodbye messages").setRequired(true).addChoices({name:"Set current channel",value:"set"},{name:"Disable",value:"disable"},{name:"Status",value:"status"})).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("modroles").setDescription("Choose which roles can use moderation commands.").addStringOption(o=>o.setName("action").setDescription("Manage allowed roles").setRequired(true).addChoices({name:"Add role",value:"add"},{name:"Remove role",value:"remove"},{name:"List roles",value:"list"},{name:"Clear roles",value:"clear"})).addRoleOption(o=>o.setName("role").setDescription("Role to add or remove").setRequired(false)),
new SlashCommandBuilder().setName("kick").setDescription("Kick a member.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400)).setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
new SlashCommandBuilder().setName("ban").setDescription("Ban a member.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400)).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
new SlashCommandBuilder().setName("timeout").setDescription("Timeout a member.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addIntegerOption(o=>o.setName("minutes").setDescription("Minutes 1-10080").setRequired(true).setMinValue(1).setMaxValue(10080)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
 new SlashCommandBuilder().setName("temprole").setDescription("Give a member a role temporarily, or manage active temporary roles.").addSubcommand(sc=>sc.setName("add").setDescription("Give a role for a limited time.").addUserOption(o=>o.setName("member").setDescription("Member to receive the role").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Role to assign temporarily").setRequired(true)).addStringOption(o=>o.setName("duration").setDescription("Duration, e.g. 30m, 2h, 7d (max 30d)").setRequired(true).setMaxLength(8))).addSubcommand(sc=>sc.setName("remove").setDescription("Remove an active temporary role early.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addRoleOption(o=>o.setName("role").setDescription("Temporary role to remove").setRequired(true))).addSubcommand(sc=>sc.setName("list").setDescription("List active temporary roles in this server.")),
new SlashCommandBuilder().setName("purge").setDescription("Clean up messages with filters, including messages older than 14 days.").addIntegerOption(o=>o.setName("amount").setDescription("Maximum number of matching messages (1-1000)").setRequired(true).setMinValue(1).setMaxValue(1000)).addUserOption(o=>o.setName("member").setDescription("Only delete messages from this member").setRequired(false)).addBooleanOption(o=>o.setName("bots_only").setDescription("Only delete messages sent by bots").setRequired(false)).addStringOption(o=>o.setName("contains").setDescription("Only delete messages containing this text").setRequired(false).setMaxLength(100)).addBooleanOption(o=>o.setName("links_only").setDescription("Only delete messages containing links").setRequired(false)).addBooleanOption(o=>o.setName("attachments_only").setDescription("Only delete messages with attachments").setRequired(false)),
 new SlashCommandBuilder().setName("autoresponse").setDescription("Manage automatic keyword replies.").addStringOption(o=>o.setName("action").setDescription("Add or remove").setRequired(true).addChoices({name:"Add",value:"add"},{name:"Remove",value:"remove"})).addStringOption(o=>o.setName("trigger").setDescription("Exact trigger phrase").setRequired(true).setMaxLength(80)).addStringOption(o=>o.setName("response").setDescription("Reply text (required for add)").setRequired(false).setMaxLength(1500)),
new SlashCommandBuilder().setName("setauditlog").setDescription("Send server activity and moderation logs to one channel.").addChannelOption(o=>o.setName("channel").setDescription("Audit log channel").setRequired(true).addChannelTypes(ChannelType.GuildText)),
new SlashCommandBuilder().setName("security").setDescription("Configure new-account protection.").addBooleanOption(o=>o.setName("enabled").setDescription("Enable or disable").setRequired(true)).addIntegerOption(o=>o.setName("days").setDescription("Minimum account age in days (0-365)").setRequired(true).setMinValue(0).setMaxValue(365)),
new SlashCommandBuilder().setName("ytnotify").setDescription("Manage YouTube upload and livestream notifications for this server.").addStringOption(o=>o.setName("action").setDescription("Add, remove or list subscriptions").setRequired(true).addChoices({name:"Add",value:"add"},{name:"Remove",value:"remove"},{name:"List",value:"list"})).addStringOption(o=>o.setName("youtube_channel").setDescription("YouTube channel URL, @handle or channel ID").setRequired(false).setMaxLength(300)).addChannelOption(o=>o.setName("notify_channel").setDescription("Discord text channel for notifications").setRequired(false).addChannelTypes(ChannelType.GuildText)),
 new SlashCommandBuilder().setName("welcome-setup").setDescription("Open the interactive welcome configuration dashboard."),
new SlashCommandBuilder().setName("autolevel").setDescription("Configure leveling announcements.").addChannelOption(o=>o.setName("channel").setDescription("Level-up channel").setRequired(true).addChannelTypes(ChannelType.GuildText)),
new SlashCommandBuilder().setName("sticky").setDescription("Set or remove this channel's sticky message.").addStringOption(o=>o.setName("action").setDescription("Set or remove").setRequired(true).addChoices({name:"Set",value:"set"},{name:"Remove",value:"remove"})).addStringOption(o=>o.setName("message").setDescription("Sticky message (required for set)").setRequired(false).setMaxLength(1800)),
new SlashCommandBuilder().setName("autoreact").setDescription("Add or remove an automatic reaction.").addStringOption(o=>o.setName("action").setDescription("Add or remove").setRequired(true).addChoices({name:"Add",value:"add"},{name:"Remove",value:"remove"})).addStringOption(o=>o.setName("trigger").setDescription("Exact word or phrase").setRequired(true).setMaxLength(80)).addStringOption(o=>o.setName("emoji").setDescription("Emoji to react with (required for add)").setRequired(false).setMaxLength(40)),
 new SlashCommandBuilder().setName("poll").setDescription("Create a native Discord poll.").addStringOption(o=>o.setName("question").setDescription("Poll question").setRequired(true).setMaxLength(300)).addStringOption(o=>o.setName("option1").setDescription("Required poll answer 1").setRequired(true).setMaxLength(55)).addStringOption(o=>o.setName("option2").setDescription("Required poll answer 2").setRequired(true).setMaxLength(55)).addIntegerOption(o=>o.setName("hours").setDescription("How long the native poll stays open (1–768 hours)").setRequired(true).setMinValue(1).setMaxValue(768)).addStringOption(o=>o.setName("option3").setDescription("Optional poll answer 3").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option4").setDescription("Optional poll answer 4").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option5").setDescription("Optional poll answer 5").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option6").setDescription("Optional poll answer 6").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option7").setDescription("Optional poll answer 7").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option8").setDescription("Optional poll answer 8").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option9").setDescription("Optional poll answer 9").setRequired(false).setMaxLength(55)).addStringOption(o=>o.setName("option10").setDescription("Optional poll answer 10").setRequired(false).setMaxLength(55)),
new SlashCommandBuilder().setName("giveaway-dashboard").setDescription("Open the interactive giveaway management dashboard.").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("giveaway").setDescription("Start a professional interactive giveaway.").addStringOption(o=>o.setName("prize").setDescription("Prize").setRequired(true).setMaxLength(180)).addIntegerOption(o=>o.setName("minutes").setDescription("Duration in minutes").setRequired(true).setMinValue(1).setMaxValue(10080)).addIntegerOption(o=>o.setName("winners").setDescription("Number of winners").setRequired(false).setMinValue(1).setMaxValue(10)).addStringOption(o=>o.setName("description").setDescription("Optional giveaway details").setRequired(false).setMaxLength(500)).addStringOption(o=>o.setName("image_url").setDescription("Optional HTTPS prize image").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("premium").setDescription("View plans or manage server Premium.")
 .addSubcommand(o=>o.setName("plans").setDescription("View Premium and No-Prefix prices"))
 .addSubcommand(o=>o.setName("add").setDescription("Add Premium time (bot owner)").addStringOption(x=>x.setName("duration").setDescription("Duration").setRequired(true).addChoices({name:"1 Week",value:"1w"},{name:"3 Weeks",value:"3w"},{name:"1 Month",value:"1mon"},{name:"3 Months",value:"3mon"},{name:"6 Months",value:"6mon"},{name:"1 Year",value:"1yea"},{name:"3 Years",value:"3yea"},{name:"Lifetime",value:"lifetime"})))
 .addSubcommand(o=>o.setName("remove").setDescription("Remove Premium (bot owner)"))
 .addSubcommand(o=>o.setName("status").setDescription("Check Premium expiry (bot owner)")),
new SlashCommandBuilder().setName("noprefix").setDescription("View or manage No-Prefix access.")
 .addSubcommand(o=>o.setName("plans").setDescription("View No-Prefix information"))
 .addSubcommand(o=>o.setName("add").setDescription("Grant No-Prefix (bot owner)").addUserOption(x=>x.setName("user").setDescription("User").setRequired(true)).addStringOption(x=>x.setName("duration").setDescription("Duration").setRequired(true).addChoices({name:"1 Week",value:"1w"},{name:"3 Weeks",value:"3w"},{name:"1 Month",value:"1mon"},{name:"3 Months",value:"3mon"},{name:"6 Months",value:"6mon"},{name:"1 Year",value:"1yea"},{name:"3 Years",value:"3yea"},{name:"Lifetime",value:"lifetime"})))
 .addSubcommand(o=>o.setName("remove").setDescription("Remove No-Prefix (bot owner)").addUserOption(x=>x.setName("user").setDescription("User").setRequired(true))),
new SlashCommandBuilder().setName("redeem").setDescription("Redeem a premium key.").addStringOption(o=>o.setName("key").setDescription("Your premium key").setRequired(true).setMaxLength(100)),
new SlashCommandBuilder().setName("botcustomize").setDescription("Customize NOTKING's name, description, avatar and banner for this server.").addStringOption(o=>o.setName("name").setDescription("Server nickname (use none to reset)").setRequired(false).setMaxLength(32)).addStringOption(o=>o.setName("description").setDescription("Server bio/description (use none to clear)").setRequired(false).setMaxLength(190)).addStringOption(o=>o.setName("avatar_url").setDescription("HTTPS image URL for server avatar (use none to reset)").setRequired(false).setMaxLength(500)).addStringOption(o=>o.setName("banner_url").setDescription("HTTPS image URL for server banner (use none to reset)").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("voicerole").setDescription("Configure a role automatically assigned while members are in voice.").addStringOption(o=>o.setName("action").setDescription("Set, disable or check").setRequired(true).addChoices({name:"Set",value:"set"},{name:"Disable",value:"disable"},{name:"Status",value:"status"})).addRoleOption(o=>o.setName("role").setDescription("Role to assign while in voice").setRequired(false)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("counter").setDescription("Create live server statistics counters.").addSubcommand(o=>o.setName("setup").setDescription("Create member, bot and total counters")).addSubcommand(o=>o.setName("status").setDescription("Show configured counters")).addSubcommand(o=>o.setName("disable").setDescription("Remove counter configuration")),
new SlashCommandBuilder().setName("prefix").setDescription("Set this server's text command prefix.").addStringOption(o=>o.setName("value").setDescription("New prefix (1–5 characters)").setRequired(true).setMinLength(1).setMaxLength(5)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("clone").setDescription("Clone a channel with its settings.").addChannelOption(o=>o.setName("channel").setDescription("Channel to clone (defaults to this channel)").setRequired(false)).setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
new SlashCommandBuilder().setName("giveawaylist").setDescription("List active giveaways in this server."),
new SlashCommandBuilder().setName("customcommand").setDescription("Manage server custom text commands.").addStringOption(o=>o.setName("action").setDescription("Action").setRequired(true).addChoices({name:"Add",value:"add"},{name:"Remove",value:"remove"},{name:"List",value:"list"})).addStringOption(o=>o.setName("name").setDescription("Command name").setRequired(false).setMaxLength(32)).addStringOption(o=>o.setName("response").setDescription("Command response").setRequired(false).setMaxLength(1800)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("afk").setDescription("Set or clear your AFK status.").addStringOption(o=>o.setName("reason").setDescription("AFK reason; leave blank to clear").setRequired(false).setMaxLength(160)),
new SlashCommandBuilder().setName("inventory").setDescription("View items you own."),
new SlashCommandBuilder().setName("use").setDescription("Use a consumable game item.").addStringOption(o=>o.setName("item").setDescription("Item to use").setRequired(true).addChoices({name:"Health Potion",value:"potion"},{name:"Lucky Charm",value:"lucky_charm"},{name:"XP Booster",value:"xp_boost"})),
new SlashCommandBuilder().setName("shop").setDescription("Browse or buy game items.").addSubcommand(o=>o.setName("list").setDescription("Browse available items")).addSubcommand(o=>o.setName("buy").setDescription("Buy an item").addStringOption(x=>x.setName("item").setDescription("Item to buy").setRequired(true).addChoices({name:"Health Potion — 50 coins",value:"potion"},{name:"Lucky Charm — 150 coins",value:"lucky_charm"},{name:"XP Booster — 250 coins",value:"xp_boost"})).addIntegerOption(x=>x.setName("quantity").setDescription("Quantity (1–10)").setMinValue(1).setMaxValue(10).setRequired(false))),
new SlashCommandBuilder().setName("transfer").setDescription("Send game coins to another member.").addUserOption(o=>o.setName("member").setDescription("Who receives the coins").setRequired(true)).addIntegerOption(o=>o.setName("amount").setDescription("Amount to send").setRequired(true).setMinValue(1).setMaxValue(1000000)),
new SlashCommandBuilder().setName("coinflip").setDescription("Flip a coin."),
new SlashCommandBuilder().setName("dice").setDescription("Roll a six-sided dice."),
new SlashCommandBuilder().setName("truthdare").setDescription("Play Truth or Dare with interactive buttons."),
new SlashCommandBuilder().setName("hunt").setDescription("Hunt and collect a random creature, OwO-inspired."),
new SlashCommandBuilder().setName("daily").setDescription("Claim your daily game coins."),
new SlashCommandBuilder().setName("collection").setDescription("View your creature collection, rarity and coins."),
new SlashCommandBuilder().setName("gameprofile").setDescription("View game stats, streaks and achievements.").addUserOption(o=>o.setName("user").setDescription("Player (defaults to you)").setRequired(false)),
new SlashCommandBuilder().setName("battle").setDescription("Battle a wild creature using your collection."),
new SlashCommandBuilder().setName("akinator").setDescription("Play the Akinator character guessing game."),




new SlashCommandBuilder().setName("antiraid").setDescription("Configure automatic raid protection.").addStringOption(o=>o.setName("action").setDescription("Enable, disable or status").setRequired(true).addChoices({name:"Enable",value:"enable"},{name:"Disable",value:"disable"},{name:"Status",value:"status"})).addIntegerOption(o=>o.setName("threshold").setDescription("Joins that trigger lockdown (4–20)").setMinValue(4).setMaxValue(20).setRequired(false)).addIntegerOption(o=>o.setName("window_seconds").setDescription("Detection window (5–60 seconds)").setMinValue(5).setMaxValue(60).setRequired(false)).addIntegerOption(o=>o.setName("lockdown_minutes").setDescription("Lockdown duration (1–30 minutes)").setMinValue(1).setMaxValue(30).setRequired(false)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("guard").setDescription("Enable or disable server security protections.").addStringOption(o=>o.setName("feature").setDescription("Protection").setRequired(true).addChoices({name:"Anti-raid",value:"raid"},{name:"Anti-nuke",value:"nuke"},{name:"Smart anti-spam",value:"spam"},{name:"Nickname protection",value:"nickname"})).addBooleanOption(o=>o.setName("enabled").setDescription("Enabled").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
new SlashCommandBuilder().setName("mcstatus").setDescription("Check a Minecraft Java server.").addStringOption(o=>o.setName("host").setDescription("Server address").setRequired(true).setMaxLength(200)).addIntegerOption(o=>o.setName("port").setDescription("Port (default 25565)").setRequired(false).setMinValue(1).setMaxValue(65535)).setIntegrationTypes(ApplicationIntegrationType.GuildInstall,ApplicationIntegrationType.UserInstall).setContexts(InteractionContextType.Guild,InteractionContextType.BotDM,InteractionContextType.PrivateChannel),
new SlashCommandBuilder().setName("mcactivity").setDescription("Monitor Minecraft server activity.").addSubcommand(o=>o.setName("setup").setDescription("Start monitoring and create a real-time player activity graph.").addStringOption(x=>x.setName("host").setDescription("Minecraft Java server address").setRequired(true).setMaxLength(200)).addStringOption(x=>x.setName("name").setDescription("Server name shown on the activity panel").setRequired(true).setMaxLength(80)).addIntegerOption(x=>x.setName("port").setDescription("Optional server port (default 25565)").setRequired(false).setMinValue(1).setMaxValue(65535))).addSubcommand(o=>o.setName("status").setDescription("Show saved statistics and monitoring status.")).addSubcommand(o=>o.setName("disable").setDescription("Stop monitoring and remove its dashboard.")),
 new SlashCommandBuilder().setName("steal").setDescription("Copy an emoji by ID/markup/URL, or open the server asset copier.").addStringOption(o=>o.setName("emoji").setDescription("Custom emoji markup, emoji ID, or Discord CDN image URL").setRequired(false).setMaxLength(500)).addStringOption(o=>o.setName("name").setDescription("Optional name for the copied emoji").setRequired(false).setMinLength(2).setMaxLength(32)),
new SlashCommandBuilder().setName("invites").setDescription("Show invite counts for a member.").addUserOption(o=>o.setName("member").setDescription("Member (defaults to you)").setRequired(false)),
new SlashCommandBuilder().setName("invitesleaderboard").setDescription("Show the top 10 inviters in this server."),
new SlashCommandBuilder().setName("slowmode").setDescription("Set the current channel slowmode.").addIntegerOption(o=>o.setName("seconds").setDescription("0 to disable, maximum 21600").setRequired(true).setMinValue(0).setMaxValue(21600)),
new SlashCommandBuilder().setName("warn").setDescription("Issue a recorded warning to a member.").addUserOption(o=>o.setName("member").setDescription("Member to warn").setRequired(true)).addStringOption(o=>o.setName("reason").setDescription("Reason").setRequired(true).setMaxLength(500)),
new SlashCommandBuilder().setName("warnings").setDescription("View a member warning history.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)),
new SlashCommandBuilder().setName("case").setDescription("Look up a moderation case by its ID.").addStringOption(o=>o.setName("id").setDescription("Moderation case ID").setRequired(true).setMaxLength(20)),
new SlashCommandBuilder().setName("cases").setDescription("View recent moderation cases, optionally for one member.").addUserOption(o=>o.setName("member").setDescription("Filter by member").setRequired(false)),
new SlashCommandBuilder().setName("unwarn").setDescription("Remove a warning by case ID.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("case").setDescription("Warning case ID").setRequired(true)),
new SlashCommandBuilder().setName("roleinfo").setDescription("Show information about a server role.").addRoleOption(o=>o.setName("role").setDescription("Role to inspect").setRequired(true)),
new SlashCommandBuilder().setName("channelinfo").setDescription("Show information about a text channel.").addChannelOption(o=>o.setName("channel").setDescription("Channel to inspect").setRequired(false).addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)),
new SlashCommandBuilder().setName("nick").setDescription("Change a member's server nickname.").addUserOption(o=>o.setName("member").setDescription("Member").setRequired(true)).addStringOption(o=>o.setName("name").setDescription("New nickname (use none to clear)").setRequired(true).setMaxLength(32)).setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),
new SlashCommandBuilder().setName("nickprotect").setDescription("Protect the server from inappropriate nicknames.").addBooleanOption(o=>o.setName("enabled").setDescription("Enable or disable nickname protection").setRequired(true)).addStringOption(o=>o.setName("blocked_words").setDescription("Comma-separated blocked words").setRequired(false).setMaxLength(500)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

new SlashCommandBuilder().setName("playlist").setDescription("Create and play personal music playlists.").addSubcommand(o=>o.setName("create").setDescription("Create a playlist").addStringOption(x=>x.setName("name").setDescription("Playlist name").setRequired(true).setMaxLength(40))).addSubcommand(o=>o.setName("add").setDescription("Add a song to a playlist").addStringOption(x=>x.setName("name").setDescription("Playlist name").setRequired(true).setMaxLength(40)).addStringOption(x=>x.setName("song").setDescription("Song title or URL").setRequired(true).setMaxLength(300))).addSubcommand(o=>o.setName("play").setDescription("Play a saved playlist").addStringOption(x=>x.setName("name").setDescription("Playlist name").setRequired(true).setMaxLength(40))).addSubcommand(o=>o.setName("list").setDescription("List your playlists")).addSubcommand(o=>o.setName("delete").setDescription("Delete a playlist").addStringOption(x=>x.setName("name").setDescription("Playlist name").setRequired(true).setMaxLength(40))),
new SlashCommandBuilder().setName("favorite").setDescription("Save and replay favorite songs.").addSubcommand(o=>o.setName("add").setDescription("Save a song").addStringOption(x=>x.setName("song").setDescription("Song title or URL").setRequired(true).setMaxLength(300))).addSubcommand(o=>o.setName("play").setDescription("Play a favorite song").addStringOption(x=>x.setName("song").setDescription("Exact saved title (optional; defaults to latest)").setRequired(false).setMaxLength(200))).addSubcommand(o=>o.setName("list").setDescription("List favorite songs")).addSubcommand(o=>o.setName("remove").setDescription("Remove a favorite").addStringOption(x=>x.setName("song").setDescription("Exact saved title").setRequired(true).setMaxLength(200))),
new SlashCommandBuilder().setName("play").setDescription("Play a YouTube song or add it to the music queue.").addStringOption(o=>o.setName("song").setDescription("Song name or YouTube URL").setRequired(true).setMaxLength(300)),
new SlashCommandBuilder().setName("filters").setDescription("Apply an audio effect to the current player.").addStringOption(o=>o.setName("preset").setDescription("Audio effect").setRequired(true).addChoices({name:"Off",value:"off"},{name:"Bassboost",value:"bassboost"},{name:"Nightcore",value:"nightcore"},{name:"Vaporwave",value:"vaporwave"})),
new SlashCommandBuilder().setName("volume").setDescription("Set music volume (1–100%).").addIntegerOption(o=>o.setName("percent").setDescription("Volume percentage").setRequired(true).setMinValue(1).setMaxValue(100)),
new SlashCommandBuilder().setName("skip").setDescription("Skip the current song."),
new SlashCommandBuilder().setName("stop").setDescription("Stop music and leave the voice channel."),
new SlashCommandBuilder().setName("pause").setDescription("Pause the current song."),
new SlashCommandBuilder().setName("resume").setDescription("Resume the paused song."),
new SlashCommandBuilder().setName("queue").setDescription("Show the music queue."),
new SlashCommandBuilder().setName("nowplaying").setDescription("Show the song currently playing."),
new SlashCommandBuilder().setName("247").setDescription("Keep NOTKING connected to a selected voice channel 24/7.").addStringOption(o=>o.setName("action").setDescription("Enable, disable or check status").setRequired(true).addChoices({name:"Enable 24/7",value:"enable"},{name:"Disable 24/7",value:"disable"},{name:"Status",value:"status"})).addChannelOption(o=>o.setName("channel").setDescription("Voice channel to stay in (required to enable)").setRequired(false).addChannelTypes(ChannelType.GuildVoice,ChannelType.GuildStageVoice)),


].map(c=>c.toJSON());
const isBotOwner=user=>user?.id===BOT_OWNER_ID;
const {createStaffChecker}=require("./src/core/permissions");
const staff=createStaffChecker({getCfg,PermissionFlagsBits,BOT_OWNER_ID});
const {mcPanelPayload,updateMcPanel}=createMinecraftPanel({EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,mcStatusText,fetchMcStatus,state,saveState});
const minecraftActivity=createMinecraftActivity({EmbedBuilder,fetchMcStatus,mcStatusText,state,saveState});
const {createMinecraftStatsTracker}=require("./src/features/minecraft/stats");
const minecraftStats=createMinecraftStatsTracker({fetchMcStatus,mcStatusText,state,saveState});
const replyFlags=guildId=>MessageFlags.Ephemeral;
const globalPanelDesign=(key,embed)=>{const d={...(state.globalCustomization?.studio?.panels||{}),...(state.globalCustomization?.panels?.[key]||{})};if(d.title)embed.setTitle(d.title);if(d.description)embed.setDescription(d.description);const raw=String(d.color||"").replace(/^#/,"");if(/^[0-9a-f]{6}$/i.test(raw))embed.setColor(parseInt(raw,16));for(const [control,value] of Object.entries(d.buttons||{})){if(!control.startsWith("field:"))continue;const target=control.slice(6),parts=String(value).split("|"),fields=(embed.data.fields||[]).map(f=>f.name===target?{...f,name:(parts[0]||f.name).slice(0,256),...(parts[1]!==undefined?{value:parts.slice(1).join("|").slice(0,1024)}:{})}:f);embed.setFields(fields);}return embed;};


const panel=(guildId)=>{const cfg=getCfg(guildId),types=ticketTypes(guildId),title=String(cfg.ticketPanelTitle||"SURVIVAL SMP SUPPORT"),description=String(cfg.ticketPanelDescription||"Need assistance from the Staff team?\nChoose a category below to open a private support ticket."),embed=globalPanelDesign("tickets",new EmbedBuilder().setColor(0x7B2CFF).setTitle("🎟️ "+title).setDescription(description));const components=[],ticketLayout=state.globalCustomization?.studio?.tickets?.buttons?.layout;if(state.globalCustomization?.logoImage)embed.setThumbnail(state.globalCustomization.logoImage);if(cfg.ticketOpeningType==="select"||ticketLayout==="select"){const menu=new StringSelectMenuBuilder().setCustomId("ticket:open-select").setPlaceholder("Choose a ticket category").addOptions(types.slice(0,25).map(t=>({label:t.label.slice(0,100),value:t.key,emoji:ticketOptionEmoji(t.emoji,guildId)})));components.push(new ActionRowBuilder().addComponents(menu));}else{for(let start=0;start<types.length;start+=5)components.push(new ActionRowBuilder().addComponents(...types.slice(start,start+5).map(t=>{const button=new ButtonBuilder().setCustomId("ticket:open:"+t.key).setLabel(String(state.globalCustomization?.studio?.tickets?.buttons?.["ticket:open:"+t.key]||t.label).slice(0,80)).setStyle(ButtonStyle.Primary);const emoji=ticketOptionEmoji(t.emoji,guildId)||"🎟️";button.setEmoji(emoji);return button;})));}return {embeds:[embed],components};};
const appPanel=(guildId)=>{const serverName=client.guilds.cache.get(guildId)?.name||"Server",embed=globalPanelDesign("application",new EmbedBuilder().setColor(PURPLE).setTitle(uiText("📝 "+serverName+" • STAFF APPLICATIONS")).setDescription(uiText("**Interested in joining our staff team?**\n\nWe welcome members who are dependable, respectful and willing to help the community. Complete the short form below so our team can learn more about you.\n\n**Before applying**\n• Answer every question honestly and in your own words.\n• Give clear examples where possible.\n• Be respectful and realistic about your availability.")).addFields({name:"✦ WHAT OUR TEAM VALUES",value:"🤝 Teamwork and clear communication\n🛡️ Fairness and good judgement\n⏰ Consistent, realistic activity\n💜 Patience and respect for members",inline:false},{name:"✦ APPLICATION PROCESS",value:"**1.** Press **Apply Now** and complete all questions.\n**2.** The staff team reviews your answers.\n**3.** You will receive a direct message when a decision is made.\n\nPlease note that submitting an application does not guarantee acceptance.",inline:false}).setFooter({text:"Your answers are only for the server staff team."}).setTimestamp());if(state.globalCustomization?.logoImage)embed.setThumbnail(state.globalCustomization.logoImage);return {embeds:[embed],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("application:open").setLabel(String(state.globalCustomization?.studio?.panels?.buttons?.["application:open"]||"Apply Now").slice(0,80)).setEmoji("📝").setStyle(ButtonStyle.Success))]};};
const HELP_CATEGORY_DEFS=[
 {key:"quicksetup",label:"Quicksetup commands",emoji:"⚡",description:"Open the interactive server setup panel.",names:["quicksetup"]},
 {key:"aiassistance",label:"AI-Assistance",emoji:"🤖",description:"Configure the AI assistant channel, server FAQ and personality.",names:["ai-setup"]},
 {key:"general",label:"General commands",emoji:"🏠",description:"Server information, member tools and general utilities.",names:["serverinfo","avatar","userinfo","channelinfo","roleinfo","lock","unlock","afk","steal","dm","ping","help"]},
 {key:"welcome",label:"Welcome commands",emoji:"👋",description:"Configure welcome messages for new members.",names:["welcome-setup"]},
 {key:"goodbye",label:"Goodbye commands",emoji:"🚪",description:"Configure member departure messages.",names:["goodbye"]},
 {key:"premium",label:"Premium & No-Prefix",emoji:"💎",description:"View plans, manage Premium access and use No-Prefix.",names:["premium","noprefix","botcustomize","botprofile","redeem","247"]},
 {key:"moderation",label:"Moderation commands",emoji:"🛡️",description:"Moderate members, manage messages and configure command access.",names:["kick","ban","timeout","warn","warnings","unwarn","case","cases","purge","snipe","slowmode","nick","prefix","clone","changelog","announce","embed","commandchannel"]},
 {key:"automod",label:"Automod commands",emoji:"🤖",description:"Configure Discord native AutoMod protections.",names:["automod"]},
 {key:"autolog",label:"Autolog commands",emoji:"📜",description:"Configure server audit and activity logs.",names:["setauditlog"]},
 {key:"security",label:"Security commands",emoji:"🔐",description:"Protect the server and manage trusted owners.",names:["security","guard","antiraid","nickprotect","extraowner"]},
 {key:"tickets",label:"Ticket commands",emoji:"🎫",description:"Create and manage private support tickets.",names:["ticket-setup","ticketadd","ticketremove","lock","unlock"]},
 {key:"applications",label:"Application commands",emoji:"📝",description:"Publish the staff application panel.",names:["applicationpanel"]},
 {key:"youtube",label:"Youtube commands",emoji:"▶️",description:"Configure YouTube upload and livestream notifications.",names:["ytnotify"]},
 {key:"polls",label:"Poll commands",emoji:"📊",description:"Create interactive community polls.",names:["poll"]},
 {key:"giveaways",label:"Giveaway commands",emoji:"🎉",description:"Start and manage giveaways.",names:["giveaway","giveawaylist","giveaway-dashboard"]},
 {key:"invites",label:"Invite commands",emoji:"📨",description:"Track invitations and invite leaderboards.",names:["invites","invitesleaderboard"]},
 {key:"games",label:"Games commands",emoji:"🎮",description:"Play games, collect creatures and manage game items.",names:["coinflip","dice","truthdare","hunt","daily","collection","gameprofile","battle","akinator","inventory","shop","use","transfer"]},
 {key:"music",label:"Music commands",emoji:"🎵",description:"Play music and manage playlists and favorites.",names:["play","playlist","favorite","stop","filters","volume","skip","pause","resume","queue","nowplaying"]},
 {key:"minecraft",label:"Minecraft commands",emoji:"⛏️",description:"Check Minecraft server status and monitor player activity.",names:["mcstatus","mcactivity"]},
 {key:"owner",label:"Bot Owner Commands",emoji:"👑",description:"Private maintenance and owner-only redemption commands. Only visible to the bot owner.",names:["botavatar","create","emoji-manager","customize"]}
];
const HELP_MORE_CATEGORY_DEFS=[
 {key:"serverstats",label:"Server stats commands",emoji:"📈",description:"Live member, human and bot counters.",names:["counter"]},
 {key:"voice",label:"Voice commands",emoji:"🔊",description:"Manage voice channel limits and voice roles.",names:["vclimit","voicerole"]},
 {key:"temprole",label:"Temprole commands",emoji:"⏳",description:"Assign temporary roles that expire automatically.",names:["temprole"]},
 {key:"autoresponder",label:"Autoresponser commands",emoji:"💬",description:"Configure automatic replies and custom text commands.",names:["autoresponse","customcommand"]},
 {key:"autoreact",label:"Auto-react commands",emoji:"😀",description:"Configure automatic reactions to messages.",names:["autoreact"]},
 {key:"sticky",label:"Sticky commands",emoji:"📌",description:"Configure sticky messages in channels.",names:["sticky"]},
 {key:"leveling",label:"Leveling commands",emoji:"⭐",description:"Configure chat XP level-up announcements.",names:["autolevel"]},
 {key:"ai-voice",label:"AI Voice Assistant",emoji:"🎙️",description:"Check and use the separate AI voice bot.",names:[]},
 {key:"other",label:"Other commands",emoji:"🧩",description:"Additional commands that do not belong to another category.",names:["rules","modroles"]}
];
const HELP_COMMAND_LABELS={
 welcome:["/welcome-setup"],
 goodbye:["/goodbye"],
 applicationpanel:["/application"],
 setauditlog:["/setauditlog"],
 ytnotify:["/ytnotify"],
 temprole:["/temprole"],
 autoresponse:["/autoresponse"],
 autolevel:["/autolevel"],
 temprole:["/temprole add","/temprole remove","/temprole list"],
 playlist:["/playlist create","/playlist add","/playlist play","/playlist list","/playlist delete"],
 favorite:["/favorite add","/favorite play","/favorite list","/favorite remove"],
 redeem:["/redeem <key>"],
 unwarn:["/delwarn"]
};
const HELP_ALL_CATEGORY_DEFS=[...HELP_CATEGORY_DEFS,...HELP_MORE_CATEGORY_DEFS];
const findHelpCommand=name=>commands.find(command=>command.name===name);
const expandHelpCommand=(command,prefix="/"+command.name)=>{
 const children=(command.options||[]).filter(option=>option.type===1||option.type===2);
 if(!children.length)return [{label:prefix,description:command.description||"Run this NOTKING command."}];
 return children.flatMap(option=>{
  const label=prefix+" "+option.name;
  const nested=(option.options||[]).filter(child=>child.type===1||child.type===2);
  if(nested.length)return expandHelpCommand(option,label);
  return [{label,description:option.description||command.description||"Run this NOTKING command."}];
 });
};
const HELP_CATEGORIES=Object.fromEntries(HELP_ALL_CATEGORY_DEFS.map(group=>[group.key,{...group,commands:group.names.flatMap(name=>{
 const aliases=HELP_COMMAND_LABELS[name];
 if(aliases)return aliases;
 const command=findHelpCommand(name);
 return command?expandHelpCommand(command).map(entry=>entry.label):["/"+name];
})}]));
function helpPanel(guildId,category=null,requesterId=null){
const isOwner=requesterId===BOT_OWNER_ID;
const assigned=new Set(HELP_ALL_CATEGORY_DEFS.flatMap(group=>group.names));
const extra=commands.filter(command=>!assigned.has(command.name));
const extraEntries=extra.flatMap(command=>expandHelpCommand(command));
const otherCategory=HELP_CATEGORIES.other;
if(otherCategory)otherCategory.commands=[...otherCategory.commands,...extraEntries.map(entry=>entry.label)];
else if(extraEntries.length)HELP_CATEGORIES.other={label:"Other commands",emoji:"🧩",description:"Additional registered commands.",commands:extraEntries.map(entry=>entry.label)};
const visibleCategories=Object.fromEntries(Object.entries(HELP_CATEGORIES).filter(([key])=>key!=="owner"||isOwner));
const selected=category&&visibleCategories[category]?category:null;
const item=selected?visibleCategories[selected]:null;
const descriptions=Object.fromEntries(commands.flatMap(command=>expandHelpCommand(command).map(entry=>[entry.label,entry.description])));
const mainGroups=HELP_CATEGORY_DEFS.filter(group=>group.key!=="owner"||isOwner);
const moreGroups=HELP_MORE_CATEGORY_DEFS;
const emojiMarkup=key=>state.globalEmojis?.[key]||state.helpEmojis?.[key]||null;
const menuEmoji=(value,fallback)=>{const raw=String(value||"").trim();if(!raw)return fallback;const match=raw.match(/^<(a?):([A-Za-z0-9_]+):(\d{17,20})>$/);if(match){const id=match[3];if(!client.guilds.cache.some(g=>g.emojis.cache.has(id)))return fallback;return {id,name:match[2],animated:match[1]==="a"};}if(/^\d{15,20}$/.test(raw))return fallback;if(/[<>]/.test(raw))return fallback;return raw;};
const mainMenu=new StringSelectMenuBuilder().setCustomId("help:category").setPlaceholder("Browse command categories").addOptions(mainGroups.map(group=>({label:group.label,value:group.key,description:group.description,emoji:menuEmoji(emojiMarkup(group.key),group.emoji),default:group.key===selected})));
const moreMenu=new StringSelectMenuBuilder().setCustomId("help:more").setPlaceholder("Explore more categories").addOptions(moreGroups.map(group=>({label:group.label,value:group.key,description:group.description,emoji:menuEmoji(emojiMarkup(group.key),group.emoji),default:group.key===selected})));
const countCommand=command=>1+(command.options||[]).reduce((sum,option)=>sum+(option.type===1||option.type===2?countCommand(option):0),0);
const totalCommands=commands.filter(command=>isOwner||!HELP_CATEGORY_DEFS.find(group=>group.key==="owner")?.names.includes(command.name)).reduce((sum,command)=>sum+countCommand(command),0);
const categoryCount=mainGroups.length+moreGroups.length;
const prefix=getCfg(guildId).prefix||"!";
const inviteUrl="https://discord.com/oauth2/authorize?client_id="+client.user.id+"&scope=bot%20applications.commands&permissions=8";
const panelButtons=state.globalCustomization?.studio?.panels?.buttons||{},links=new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel(String(panelButtons["help:invite"]||"Invite NOTKING").slice(0,80)).setEmoji("➕").setStyle(ButtonStyle.Link).setURL(inviteUrl),new ButtonBuilder().setLabel(String(panelButtons["help:support"]||"Support Server").slice(0,80)).setEmoji("💜").setStyle(ButtonStyle.Link).setURL("https://discord.gg/59JzufZ9uy"));
let embed,savedEmojiAsset=null;
if(!item){
 const greeting=requesterId?"Hey <@"+requesterId+">! ":"";
 const description=greeting+"Welcome to **"+BRAND+"** — your all-in-one server companion.\n\n"+
 "➤ **Default Prefix**  `"+prefix+"`\n"+
 "➤ **Total Commands**  `"+totalCommands+"`\n"+
 "➤ **Categories**  `"+categoryCount+"`\n\n"+
 "Choose a category below to explore commands, or run `"+prefix+"help <command>` to find a specific command."; 
 embed=premiumEmbed(guildId,"👑 HELP CENTER",description);
 embed.addFields({name:"✦ BROWSE COMMANDS",value:"Use the first menu for main command categories and the second menu for additional features. Select a category to view its commands and descriptions."});
}else{
 const itemCommands=item.commands.filter(label=>isOwner||label!=="/redeem <key>");
 const commandLines=itemCommands.map(label=>"`"+label+"`  "+(descriptions[label]||"Run this NOTKING command."));
 let categoryDescription=item.description+"\n\n"+(commandLines.join("\n")||"No commands listed.").slice(0,3600);
 if(selected==="ai-voice"){
  const available=Boolean(aiVoiceClient?.isReady()&&aiVoiceClient.guilds.cache.has(guildId));
  categoryDescription=item.description+"\n\n"+(available
   ?"🟢 **Available in this server**\nThe AI Voice Assistant bot is already here. Use these commands:\n• `/voice-ai join` — join your voice channel\n• `/voice-ai leave` — stop the assistant\n• `/voice-ai status` — check its status"
   :"🔴 **Not available in this server yet**\nAdd the separate AI Voice Assistant bot using the link below. After inviting it, these commands will become available:\n• `/voice-ai join` — join your voice channel\n• `/voice-ai leave` — stop the assistant\n• `/voice-ai status` — check its status\n\n[➕ Invite AI Voice Assistant]("+AI_VOICE_INVITE_URL+")");
 }
 savedEmojiAsset=state.globalEmojiAssets?.[selected]||null;
 const categoryIcon=savedEmojiAsset?item.emoji:(emojiMarkup(selected)||item.emoji);
 embed=premiumEmbed(guildId,categoryIcon+" "+item.label.toUpperCase(),categoryDescription);
 if(savedEmojiAsset?.imageData)embed.setThumbnail("attachment://notking-emoji-"+selected+"."+(savedEmojiAsset.extension||"png"));
 else if(savedEmojiAsset?.url)embed.setThumbnail(savedEmojiAsset.url);
}
globalPanelDesign("help",embed);
const emojiFiles=savedEmojiAsset?.imageData?[{attachment:Buffer.from(savedEmojiAsset.imageData,"base64"),name:"notking-emoji-"+selected+"."+(savedEmojiAsset.extension||"png")}]:[];
return {embeds:[embed],components:[new ActionRowBuilder().addComponents(mainMenu),new ActionRowBuilder().addComponents(moreMenu),links],...(emojiFiles.length?{files:emojiFiles}:{})};
}
function mentionPanel(guildId,userId,view="home"){
const invite="https://discord.com/oauth2/authorize?client_id="+client.user.id+"&scope=bot%20applications.commands&permissions=8";
const community="https://discord.gg/59JzufZ9uy";
let title=guildId&&client.guilds.cache.get(guildId)?.name||"NOTKING";
let description="💜 **Hey <@"+userId+">! Welcome to NOTKING.**\n\nI'm your all-in-one server bot for moderation, music, games, tickets, welcome messages and server tools.\n\n**Quick start**\n• `/help` or `!help` — browse every available command\n• `/quicksetup` — configure server features\n• `/automod` — manage Discord's native AutoMod rules\n\n**Prefix:** `!`  •  **Slash commands:** `/`\n\n🌐 [Official NOTKING Community]("+community+")";
if(view==="developer"){title="NOTKING • DEVELOPER";description="👑 **NOTKING Developer**\n\n**Bot Owner:** <@"+BOT_OWNER_ID+">\n\nThanks for using NOTKING and helping the project grow.";}
else if(view==="links"){title="NOTKING • USEFUL LINKS";description="🔗 **Useful NOTKING links**\n\n• [Invite NOTKING to a server]("+invite+")\n• [Join NOTKING Community]("+community+")\n• Use `/help` to browse commands\n\nInvite NOTKING, then run `/quicksetup` in your server.";}
else if(view==="help"){title="NOTKING • QUICK HELP";description="📚 **Need a command?**\n\nUse `/help` or `!help` to browse all commands by category.\n\n**Popular commands**\n• `/quicksetup` — server configuration\n• `/automod` — Discord native AutoMod\n• `/play` — music\n• `/mcstatus` — Minecraft server status\n• `/ticket-setup` — configure and publish support tickets\n\n🌐 [Join NOTKING Community]("+community+")";}
const mentionDesign=state.globalCustomization?.panels?.mention||{},mentionEmojiFiles=[];let renderedDescription=description;for(const [name,asset] of Object.entries(mentionDesign.emojiAssets||{})){const token=":"+name+":",liveEmoji=client.guilds.cache.find(g=>g.emojis.cache.has(asset.id))?.emojis.cache.get(asset.id);if(liveEmoji){renderedDescription=renderedDescription.replaceAll(token,liveEmoji.toString());}else if(asset.imageData){const filename="notking-mention-emoji-"+name+"."+asset.extension;mentionEmojiFiles.push({attachment:Buffer.from(asset.imageData,"base64"),name:filename});renderedDescription=renderedDescription.replaceAll(token,"["+name+"](attachment://"+filename+")");}}const embed=globalPanelDesign("mention",premiumEmbed(guildId,title,description)).setDescription(renderedDescription);
const panelButtons=state.globalCustomization?.studio?.panels?.buttons||{},primary=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("mention:home").setLabel(String(panelButtons["mention:home"]||"Home").slice(0,80)).setEmoji("🏠").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("mention:help").setLabel(String(panelButtons["mention:help"]||"Quick Help").slice(0,80)).setEmoji("📚").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("mention:developer").setLabel(String(panelButtons["mention:developer"]||"Developer").slice(0,80)).setEmoji("👑").setStyle(ButtonStyle.Secondary));
const links=new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel(String(panelButtons["mention:invite"]||"Invite Bot").slice(0,80)).setEmoji("🤖").setStyle(ButtonStyle.Link).setURL(invite),new ButtonBuilder().setLabel(String(panelButtons["mention:community"]||"Community").slice(0,80)).setEmoji("🌐").setStyle(ButtonStyle.Link).setURL(community));
return {embeds:[embed],components:[primary,links],...(mentionEmojiFiles.length?{files:mentionEmojiFiles}:{})};
}
const {openTicket,createTicket,closeTicket}=createTicketSystem({state,saveState,ticketTypes,ticketOwner,replyFlags,staff,slugify,ChannelType,PermissionFlagsBits,ModalBuilder,ActionRowBuilder,TextInputBuilder,TextInputStyle,EmbedBuilder,PURPLE,BRAND,ButtonBuilder,ButtonStyle,getCfg,client,sendLog,state});

eventClient.once("ready",async()=>{console.log("Logged in as "+client.user.tag);setTimeout(()=>maintain247Connections().catch(e=>console.error("24/7 restore failed:",e)),5000);setInterval(()=>maintain247Connections().catch(e=>console.error("24/7 reconnect check failed:",e)),30000);for(const g of client.guilds.cache.values()){try{inviteCache.set(g.id,await g.invites.fetch());}catch{}}try{const rest=new REST({version:"10"}).setToken(token);const commandPayload=commands.map(command=>({...command,default_member_permissions:null}));await rest.put(Routes.applicationCommands(client.application.id),{body:commandPayload});if(guildId)await rest.put(Routes.applicationGuildCommands(client.application.id,guildId),{body:commandPayload});console.log("Registered "+commands.length+" slash commands.");}catch(e){console.error("Command registration failed:",e);}let raidRestoreBusy=false;setInterval(async()=>{if(raidRestoreBusy)return;raidRestoreBusy=true;try{for(const [guildId,lock] of Object.entries(state.raidLocks||{})){if(!lock||lock.expiresAt>Date.now())continue;const guild=client.guilds.cache.get(guildId);if(guild)await guild.setVerificationLevel(lock.previous??0,"NOTKING anti-raid lockdown expired").catch(e=>console.error("Anti-raid restore failed:",e.message));delete state.raidLocks[guildId];saveState();}}finally{raidRestoreBusy=false;}},15000);for(const guild of client.guilds.cache.values())updateMemberCounter(guild).catch(()=>{});let mcUpdateBusy=false,mcLastTimeoutLog=0;setInterval(async()=>{if(mcUpdateBusy)return;mcUpdateBusy=true;try{for(const [messageId,entry] of Object.entries(state.mcPanels||{})){try{const channel=await client.channels.fetch(entry.channelId).catch(()=>null);if(!channel?.isTextBased()){delete state.mcPanels[messageId];saveState();continue;}const message=await channel.messages.fetch(messageId).catch(()=>null);if(!message){delete state.mcPanels[messageId];saveState();continue;}await updateMcPanel(message,entry);}catch(e){const timedOut=e?.name==="TimeoutError"||e?.name==="AbortError"||/timed? ?out|aborted/i.test(String(e?.message||""));if(timedOut){if(Date.now()-mcLastTimeoutLog>300000){console.warn("Minecraft status service is timing out; panels will retry on the next update cycle.");mcLastTimeoutLog=Date.now();}}else console.error("Minecraft auto-update failed for panel "+messageId+":",e?.message||e);}}}finally{mcUpdateBusy=false;}},60000);let mcActivityPollBusy=false;setInterval(async()=>{if(mcActivityPollBusy)return;mcActivityPollBusy=true;try{await minecraftActivity.poll(client);}catch(e){console.error("[mcactivity] Poll cycle failed:",e);}finally{mcActivityPollBusy=false;}},60000);setTimeout(()=>minecraftActivity.poll(client).catch(e=>console.error("[mcactivity] Initial poll failed:",e)),20000);let mcStatsPollBusy=false;setInterval(async()=>{if(mcStatsPollBusy)return;mcStatsPollBusy=true;try{await minecraftStats.poll();}catch(e){console.error("[mcstats] Poll cycle failed:",e);}finally{mcStatsPollBusy=false;}},60000);setTimeout(()=>minecraftStats.poll().catch(e=>console.error("[mcstats] Initial poll failed:",e)),25000);let ytPollBusy=false;setInterval(async()=>{if(ytPollBusy)return;ytPollBusy=true;try{await pollYouTubeSubscriptions();}catch(e){console.error("YouTube poll failed:",e);}finally{ytPollBusy=false;}},60000);setTimeout(()=>pollYouTubeSubscriptions().catch(e=>console.error("Initial YouTube poll failed:",e)),15000);});

async function resolvePrefixOption(option,raw,m){
 const type=option.type,choices=option.choices||[];
 if(type===3){const choice=choices.find(c=>c.value===raw||c.name.toLowerCase()===String(raw).toLowerCase());return choice?choice.value:String(raw);}
 if(type===4||type===10){const value=Number(raw);if(!Number.isFinite(value)||(type===4&&!Number.isInteger(value)))throw new Error(option.name+" must be a valid "+(type===4?"whole number":"number")+".");if((option.min_value!==undefined&&value<option.min_value)||(option.max_value!==undefined&&value>option.max_value))throw new Error(option.name+" is outside the allowed range.");return value;}
 if(type===5){const v=String(raw).toLowerCase();if(["true","yes","on","1"].includes(v))return true;if(["false","no","off","0"].includes(v))return false;throw new Error(option.name+" must be true or false.");}
 if(type===6||type===9){const id=String(raw).match(/<@!?(\\d+)>/)?.[1]||String(raw).match(/^\\d{15,22}$/)?.[0];if(!id)throw new Error("Mention a user for "+option.name+".");const member=await m.guild.members.fetch(id).catch(()=>null);const user=member?.user||await client.users.fetch(id).catch(()=>null);if(!user)throw new Error("I could not find that user.");return type===6?user:(member||user);}
 if(type===7){const id=String(raw).match(/<#(\\d+)>/)?.[1]||String(raw).match(/^\\d{15,22}$/)?.[0];if(!id)throw new Error("Mention a channel for "+option.name+".");const channel=await m.guild.channels.fetch(id).catch(()=>null);if(!channel)throw new Error("I could not find that channel.");return channel;}
 if(type===8){const id=String(raw).match(/<@&(\\d+)>/)?.[1]||String(raw).match(/^\\d{15,22}$/)?.[0];if(!id)throw new Error("Mention a role for "+option.name+".");const role=await m.guild.roles.fetch(id).catch(()=>null);if(!role)throw new Error("I could not find that role.");return role;}
 throw new Error("Option type "+type+" is not supported with prefix commands.");
}
async function parsePrefixOptions(command,args,m){
 let options=command.options||[],subcommand=null,group=null;
 if(options.some(o=>o.type===1||o.type===2)){
  const first=args[0]?.toLowerCase(),picked=options.find(o=>(o.type===1||o.type===2)&&o.name===first);
  if(!picked)return {error:"Choose a subcommand: "+options.filter(o=>o.type===1||o.type===2).map(o=>o.name).join(", ")+". Example: !"+command.name+" "+(options.find(o=>o.type===1)?.name||"subcommand")};
  args.shift();
  if(picked.type===2){group=picked.name;const next=args.shift()?.toLowerCase(),child=(picked.options||[]).find(o=>o.type===1&&o.name===next);if(!child)return {error:"Choose a subcommand under "+group+": "+(picked.options||[]).map(o=>o.name).join(", ")};subcommand=child.name;options=child.options||[];}
  else{subcommand=picked.name;options=picked.options||[];}
 }
 const values={},named={};
 for(let i=0;i<args.length;i++){const token=args[i],at=token.indexOf(":");if(at>0){const key=token.slice(0,at).replace(/^--?/,"").toLowerCase(),value=token.slice(at+1);if(options.some(o=>o.name===key))named[key]=value||args[++i]||"";}}
 const positional=args.filter(t=>{const at=t.indexOf(":");return !(at>0&&options.some(o=>o.name===t.slice(0,at).replace(/^--?/,"").toLowerCase()));});
 let cursor=0;
 for(let index=0;index<options.length;index++){const opt=options[index];let raw;if(Object.prototype.hasOwnProperty.call(named,opt.name))raw=named[opt.name];else if(cursor<positional.length){raw=positional[cursor++];if(opt.type===3&&index===options.length-1){raw=[raw,...positional.slice(cursor)].join(" ");cursor=positional.length;}}
  if(raw===undefined||raw===""){if(opt.required)return {error:"Missing required option "+opt.name+". Use !"+command.name+(subcommand?" "+subcommand:"")+" "+options.map(o=>o.name+":<value>").join(" ")};continue;}
  try{values[opt.name]=await resolvePrefixOption(opt,raw,m);}catch(e){return {error:e.message};}
 }
 return {values,subcommand,group};
}
async function runPrefixCommand(m,command,parsed){
 const values=parsed.values,ephemeral=Number(MessageFlags.Ephemeral);let replyMessage=null,deferred=false,privateReply=false;
 const send=async(payload,forcePrivate=false)=>{const data=typeof payload==="string"?{content:payload}:{...payload};delete data.flags;return m.reply(data);};
 const opts={
  getString:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v===undefined?null:String(v);},
  getInteger:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v===undefined?null:Number(v);},
  getBoolean:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v===undefined?null:Boolean(v);},
  getUser:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v||null;},
  getChannel:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v||null;},
  getRole:(name,required=false)=>{const v=values[name];if(required&&v===undefined)throw new Error("Missing option "+name);return v||null;},
  getSubcommand:(required=true)=>{if(required&&!parsed.subcommand)throw new Error("A subcommand is required.");return parsed.subcommand||null;},
  getSubcommandGroup:(required=true)=>{if(required&&!parsed.group)throw new Error("A subcommand group is required.");return parsed.group||null;}
 };
 const fake={guild:m.guild,guildId:m.guild.id,channel:m.channel,channelId:m.channel.id,sourceMessage:m,user:m.author,member:m.member,memberPermissions:m.member.permissions,client,commandName:command.name,options:opts,createdTimestamp:m.createdTimestamp,deferred:false,replied:false,inGuild:()=>true,isRepliable:()=>true,isChatInputCommand:()=>true,isButton:()=>false,isStringSelectMenu:()=>false,isModalSubmit:()=>false,isUserSelectMenu:()=>false,isChannelSelectMenu:()=>false,isRoleSelectMenu:()=>false,isAutocomplete:()=>false,
  reply:async payload=>{replyMessage=await send(payload);fake.replied=true;return replyMessage;},
  deferReply:async options=>{deferred=true;fake.deferred=true;privateReply=Boolean(Number(options?.flags||0)&ephemeral);replyMessage=await send({content:"⏳ Working..."},privateReply);return replyMessage;},
  editReply:async payload=>{const data=typeof payload==="string"?{content:payload}:payload;if(replyMessage)return replyMessage.edit(data);replyMessage=await send(data,privateReply);return replyMessage;},
  followUp:async payload=>send(payload,Boolean(Number(payload?.flags||0)&ephemeral)),deleteReply:async()=>{if(replyMessage)await replyMessage.delete().catch(()=>{});},fetchReply:async()=>replyMessage
 };
 try{const requiredPerms=command.default_member_permissions;if(requiredPerms&&!isBotOwner(m.author)&&m.guild.ownerId!==m.author.id&&!getCfg(m.guild.id).extraOwners?.includes(m.author.id)&&!m.member.permissions.has(BigInt(requiredPerms)))return m.reply("You don't have the Discord permissions required for this command.");await handleInteraction(fake);}
 catch(e){console.error("Prefix command execution failed for !"+command.name+":",e);if(deferred&&replyMessage)await replyMessage.edit({content:"That command failed. Check the bot's permissions and FadeHost console."}).catch(()=>{});else await m.reply("That command could not be completed. Check the bot's permissions and try again.");}
}
eventClient.on("messageCreate",async m=>{try{if(!m.guild||m.author.bot)return;
const mentionText=m.content||"",mentionPattern=/<@!?([0-9]+)>|<@&([0-9]+)>|@(everyone|here)\\b/gi,mentionSeen=new Set(),mentionNow=Date.now(),mentionWindow=120000,mentionAuthorKey=xpKey(m.guild.id,m.author.id),mentionMap=state.mentionDedupe||(state.mentionDedupe={}),mentionCooldownKey=(kind,id)=>mentionAuthorKey+":"+kind+":"+id;
const botMember=m.guild.members.me;
if(!isBotOwner(m.author)&&mentionPattern.test(mentionText)&&botMember?.permissionsIn(m.channel).has(PermissionFlagsBits.ManageMessages)){
mentionPattern.lastIndex=0;let mentionChanged=false;
const cleanMentionText=mentionText.replace(mentionPattern,(full,userId,roleId,broadcast)=>{const kind=userId?"user":roleId?"role":String(broadcast||"").toLowerCase(),id=userId||roleId||kind,key=kind+":"+id;if(mentionSeen.has(key)){mentionChanged=true;return "";}mentionSeen.add(key);const cooldownKey=mentionCooldownKey(kind,id),last=mentionMap[cooldownKey]||0;if(mentionNow-last<mentionWindow){mentionChanged=true;return "";}mentionMap[cooldownKey]=mentionNow;return full;});
for(const [key,time] of Object.entries(mentionMap)){if(mentionNow-time>=mentionWindow)delete mentionMap[key];}
if(mentionChanged){saveState();const deleted=await m.delete().then(()=>true).catch(e=>{console.error("Mention cleanup delete failed:",e.message);return false;});if(deleted){const warning=await m.channel.send({content:"⚠️ "+m.author.toString()+" Your message was deleted because you repeated a mention. You can mention the same user, role, @everyone, or @here only once every 2 minutes.",allowedMentions:{users:[m.author.id],parse:[]}}).catch(e=>{console.error("Mention warning send failed:",e.message);return null;});if(warning)setTimeout(()=>warning.delete().catch(()=>{}),5000);}return;}
}
const cfg=getCfg(m.guild.id),afkKey=xpKey(m.guild.id,m.author.id);if(state.afk[afkKey]){delete state.afk[afkKey];saveState();await m.reply("👋 Welcome back! Your AFK status has been cleared.").catch(()=>{});}for(const user of m.mentions.users.values()){const afk=state.afk[xpKey(m.guild.id,user.id)];if(afk){const noticeKey=xpKey(m.guild.id,m.author.id)+":"+user.id,last=state.afkNotices[noticeKey]||0;if(Date.now()-last>30000){state.afkNotices[noticeKey]=Date.now();saveState();const afkEmbed=new EmbedBuilder().setColor(0x7B2CFF).setAuthor({name:"💤 "+user.username+" is currently AFK",iconURL:user.displayAvatarURL({dynamic:true})}).setDescription("This member is away right now.\n\n**Reason**\n"+String(afk.reason||"No reason provided.").slice(0,1000)).addFields({name:"🕒 Away since",value:afk.at?"<t:"+Math.floor(afk.at/1000)+":R>":"Not available",inline:true}).setThumbnail(user.displayAvatarURL({dynamic:true}));await m.reply({embeds:[afkEmbed],allowedMentions:{repliedUser:false}}).catch(()=>{});}}}const guard=cfg.guard||{},auto=cfg.automod||{};if(auto.enabled&&auto.blockLinks&&!staff(m.member,m.guild.id,m.guild.ownerId)){
const allowed=(auto.allowedDomains||[]).map(d=>String(d).toLowerCase().replace(/^www\./,""));
const urls=String(m.content||"").match(/(?:https?:\/\/|www\.)[^\s<>()]+/gi)||[];
const blocked=urls.some(raw=>{try{const parsed=new URL(raw.startsWith("www.")?"https://"+raw:raw);const host=parsed.hostname.toLowerCase().replace(/^www\./,"");return !allowed.some(domain=>host===domain||host.endsWith("."+domain));}catch{return true;}});
if(blocked){await m.delete().catch(()=>{});await m.channel.send({content:"⚠️ "+m.author.toString()+" External links are restricted in this server. Approved domains: "+(allowed.length?allowed.join(", "):"none")+".",allowedMentions:{users:[m.author.id],parse:[]}}).then(msg=>setTimeout(()=>msg.delete().catch(()=>{}),7000)).catch(()=>{});recordMod(m.guild.id,"Anti-link","Removed a message containing a non-allowlisted external link from "+m.author.tag);return;}
}if(guard.spam&&!staff(m.member,m.guild.id,m.guild.ownerId)){const key="spam_"+xpKey(m.guild.id,m.author.id),now=Date.now(),hits=(state[key]||[]).filter(t=>now-(typeof t==="number"?t:t.at)<(Number(auto.spamWindowSeconds)||10)*1000);hits.push({at:now,content:(m.content||"").toLowerCase()});state[key]=hits;const repeated=hits.filter(t=>typeof t!=="number"&&t.content===String(m.content||"").toLowerCase()).length,linkCount=hits.filter(t=>typeof t!=="number"&&(t.content.includes("http://")||t.content.includes("https://")||t.content.includes("www."))).length;const mentionCount=m.mentions.users.size+m.mentions.roles.size*2;if(hits.length>=(Number(auto.spamThreshold)||7)||repeated>=(Number(auto.repeatThreshold)||4)||linkCount>=3||mentionCount>=6||m.mentions.everyone){await m.delete().catch(()=>{});await sendLog(m.guild,"all",premiumEmbed(m.guild.id,"SMART ANTI-SPAM","Removed repeated messages from "+m.author+" in "+m.channel+"."));recordMod(m.guild.id,"Anti-spam","Repeated messages from "+m.author.tag);return;}}const prefix=cfg.prefix||"!",custom=cfg.customCommands||{},word=(m.content||"").trim().split(/\\s+/)[0]?.slice(prefix.length).toLowerCase();if((m.content||"").startsWith(prefix)&&custom[word]&&!commands.some(c=>c.name===word)){const response=custom[word].replaceAll("{user}",m.author.toString()).replaceAll("{username}",m.author.username).replaceAll("{server}",m.guild.name).replaceAll("{channel}",m.channel.toString());await m.reply({content:response,allowedMentions:{users:[m.author.id],parse:[]}});return;}if(client.user&&m.mentions.users.has(client.user.id)){if(m.guild.id==="1577472983856058448"&&m.channel.id==="1580243738091851926")return;return m.reply({...mentionPanel(m.guild.id,m.author.id),allowedMentions:{users:[m.author.id],repliedUser:false}});}const content=(m.content||"").trim(),usedNoPrefix=!content.startsWith(prefix);let body;if(!usedNoPrefix){body=content.slice(prefix.length).trim();}else{const entitlement=state.noPrefix?.[m.author.id];if(!entitlement?.active)return;if(entitlement.expiresAt!=null&&entitlement.expiresAt<=Date.now()){delete state.noPrefix[m.author.id];saveState();return;}body=content;}if(!body)return;const tokens=splitPrefixArgs(body);const cmd=(tokens.shift()||"").toLowerCase();if(!cmd)return;if(custom[cmd]&&!commands.some(c=>c.name===cmd)){const response=custom[cmd].replaceAll("{user}",m.author.toString()).replaceAll("{username}",m.author.username).replaceAll("{server}",m.guild.name).replaceAll("{channel}",m.channel.toString());return m.reply({content:response,allowedMentions:{users:[m.author.id],parse:[]}});}const schema=commands.find(c=>c.name===cmd);if(!schema){if(usedNoPrefix)return;return m.reply("Unknown command. Type !help to see all NOTKING commands.");}try{const parsed=await parsePrefixOptions(schema,tokens,m);if(parsed.error)return m.reply(parsed.error);return await runPrefixCommand(m,schema,parsed);}catch(err){console.error("Prefix command parsing failed:",err);return m.reply("I could not read those options. Use !help or try !"+cmd+" with option:value arguments.");}}catch(e){console.error("Prefix command error:",e);m.reply("That shortcut failed. Check my permissions and FadeHost console.").catch(()=>{});}});

client.on("messageCreate",async m=>{try{if(!m.guild||m.author.bot)return;const cfg=getCfg(m.guild.id),content=m.content||"",lower=content.toLowerCase();
const ar=(cfg.autoResponses||[]).find(x=>lower===x.trigger.toLowerCase());if(ar)await m.reply({content:ar.response,allowedMentions:{repliedUser:false}});
const react=(cfg.autoReactions||[]).find(x=>lower.includes(x.trigger.toLowerCase()));if(react)await m.react(react.emoji).catch(()=>{});
const sticky=cfg.sticky&&cfg.sticky[m.channel.id];if(sticky&&m.id!==sticky.messageId){try{if(sticky.messageId)await m.channel.messages.delete(sticky.messageId).catch(()=>{});const posted=await m.channel.send(sticky.content);cfg.sticky[m.channel.id].messageId=posted.id;setCfg(m.guild.id,"sticky",cfg.sticky);}catch(e){console.error("Sticky refresh failed in #"+m.channel.name+":",e);}}
if(content.length>=5){const key=xpKey(m.guild.id,m.author.id),entry=state.xp[key]||{xp:0,level:0,last:0},now=Date.now(),xpText=content.toLowerCase().replace(/\s+/g," ").trim(),sameRecentMessage=entry.lastContent===xpText&&now-(entry.lastContentAt||0)<600000;if(now-(entry.last||0)>60000&&!sameRecentMessage){entry.xp+=Math.floor(Math.random()*11)+10;entry.last=now;entry.lastContent=xpText;entry.lastContentAt=now;const level=Math.floor(0.1*Math.sqrt(entry.xp));if(level>entry.level){entry.level=level;const ch=cfg.levelChannel?m.guild.channels.cache.get(cfg.levelChannel):m.channel;if(ch?.isTextBased()){const d=state.globalCustomization?.studio?.leveling||{},raw=String(d.color||"").replace(/^#/,""),title=String(d.title||"🎉 LEVEL UP!").slice(0,256),description=String(d.description||"Congratulations {user}! You reached level **{level}**!").replaceAll("{user}",m.author.toString()).replaceAll("{level}",String(level)).replaceAll("{server}",m.guild.name);const levelDescription=d.description&&!d.description.includes("{level}")?description+"\n\n"+m.author+" reached level **"+level+"** in **"+m.guild.name+"**!":description;const embed=new EmbedBuilder().setColor(/^[0-9a-f]{6}$/i.test(raw)?parseInt(raw,16):PURPLE).setTitle(title).setDescription(levelDescription.slice(0,4000)).setTimestamp();if(state.globalCustomization?.studio?.leveling?.image&&/^https:\/\//i.test(state.globalCustomization.studio.leveling.image))embed.setImage(state.globalCustomization.studio.leveling.image);else if(state.globalCustomization?.logoImage)embed.setThumbnail(state.globalCustomization.logoImage);await ch.send({embeds:[embed]});}}state.xp[key]=entry;saveState();}}
}catch(e){console.error("Message feature error:",e);}});






const stealPanels=new Map();
function stealPanelPayload(entry){
 const guildChoices=entry.destinations.slice(0,25).map(g=>({label:g.name.slice(0,100),value:g.id,description:("Server ID: "+g.id).slice(0,100),default:entry.destinationId===g.id}));
 const emojiPages=Math.max(1,Math.ceil(entry.emojis.length/25)),stickerPages=Math.max(1,Math.ceil(entry.stickers.length/25));
 entry.emojiPage=Math.max(0,Math.min(entry.emojiPage||0,emojiPages-1));entry.stickerPage=Math.max(0,Math.min(entry.stickerPage||0,stickerPages-1));
 const emojiStart=entry.emojiPage*25,stickerStart=entry.stickerPage*25;
 const emojiOptions=entry.emojis.slice(emojiStart,emojiStart+25).map(e=>({label:(":"+e.name+":").slice(0,100),value:e.id,description:(e.animated?"Animated emoji":"Emoji")+" • "+e.id,default:entry.selectedEmojis.includes(e.id)}));
 const stickerOptions=entry.stickers.slice(stickerStart,stickerStart+25).map(st=>({label:st.name.slice(0,100),value:st.id,description:("Sticker • "+st.format).slice(0,100),default:entry.selectedStickers.includes(st.id)}));
 const rows=[];
 if(guildChoices.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("steal:dest").setPlaceholder("1. Choose destination server").addOptions(guildChoices)));
 if(emojiOptions.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("steal:emoji").setPlaceholder("Select emojis — page "+(entry.emojiPage+1)+"/"+emojiPages).setMinValues(0).setMaxValues(emojiOptions.length).addOptions(emojiOptions)));
 if(stickerOptions.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("steal:sticker").setPlaceholder("Select stickers — page "+(entry.stickerPage+1)+"/"+stickerPages).setMinValues(0).setMaxValues(stickerOptions.length).addOptions(stickerOptions)));
 rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("steal:eprev").setLabel("Emoji ◀").setStyle(ButtonStyle.Secondary).setDisabled(entry.emojiPage===0),new ButtonBuilder().setCustomId("steal:enext").setLabel("Emoji ▶").setStyle(ButtonStyle.Secondary).setDisabled(entry.emojiPage>=emojiPages-1),new ButtonBuilder().setCustomId("steal:sprev").setLabel("Sticker ◀").setStyle(ButtonStyle.Secondary).setDisabled(entry.stickerPage===0),new ButtonBuilder().setCustomId("steal:snext").setLabel("Sticker ▶").setStyle(ButtonStyle.Secondary).setDisabled(entry.stickerPage>=stickerPages-1)));
 rows.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("steal:copy").setLabel("Copy all selected assets").setEmoji("📥").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("steal:cancel").setLabel("Cancel").setStyle(ButtonStyle.Secondary)));
 const embed=new EmbedBuilder().setColor(PURPLE).setTitle("👑 NOTKING • ASSET COPIER").setDescription("**Source:** "+entry.sourceName+"\n**Destination:** "+(entry.destinationId?(entry.destinations.find(g=>g.id===entry.destinationId)?.name||"Selected server"):"Not selected")+"\n\nBrowse every page and select as many emojis and stickers as you want. Your selections stay saved when you change pages. Only servers where NOTKING is installed are listed.").addFields({name:"Selected",value:"😀 Emojis: **"+entry.selectedEmojis.length+"**\n🎟️ Stickers: **"+entry.selectedStickers.length+"**",inline:true},{name:"Available",value:"😀 Emojis: **"+entry.emojis.length+"**\n🎟️ Stickers: **"+entry.stickers.length+"**",inline:true},{name:"Pages",value:"😀 Emojis: **"+(entry.emojiPage+1)+"/"+emojiPages+"**\n🎟️ Stickers: **"+(entry.stickerPage+1)+"/"+stickerPages+"**",inline:true}).setFooter({text:"Requires Manage Server for you and Manage Expressions for NOTKING in destination. Discord's server asset limits still apply."});
 if(entry.destinations.length>25)embed.addFields({name:"Destination list limit",value:"Only the first 25 servers NOTKING is in are shown."});
 return {embeds:[embed],components:rows};
}

const handleInteraction=createInteractionHandler({giveawayFeature,ActionRowBuilder,BOT_OWNER_ID,BRAND,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,ChannelType,EmbedBuilder,MessageFlags,ModalBuilder,PermissionFlagsBits,REST,Routes,StringSelectMenuBuilder,TextInputBuilder,TextInputStyle,UserSelectMenuBuilder,PURPLE,akinatorPayload,akinatorSessions,akinatorStartRow,appPanel,client,closeTicket,coinflipPanel,commands,configPath,configs,createMusicPanel,createMusicSession,createTicket,dicePanel,fetchMcStatus,fetchYouTubeFeed,getCfg,helpPanel,imageData,isBotOwner,mcPanelPayload,mcStatusText,minecraftActivity,minecraftStats,mentionPanel,musicDuration,musicEmbed,musicPlayNext,musicSessionFor,musicSessions,openTicket,premiumEmbed,recordMod,refreshMusicPanel,replyFlags,resetAkinatorTimeout,stopAkinatorTimeout,gameUser,awardGameXp,randomCreature,gameText,creatureRarity,rarityPower,resolveMusicTrack,resolveYouTubeChannelId,saveState,sendLog,setCfg,setupPanel,ticketTypes,ticketPanel:panel,shoukaku,slugify,snipeCache,staff,startAkinatorGame,startMusicTrack,state,statePath,stealPanelPayload,stealPanels,syncNativeAutoMod,ticketOwner,token,truthDarePanel,updateMemberCounter,welcomeEmbed,xpKey,fs,HELP_CATEGORY_DEFS,HELP_MORE_CATEGORY_DEFS});
eventClient.on("interactionCreate",handleInteraction);
// Temporary role expiry scheduler (persisted in data/state.json).
setInterval(async()=>{for(const [key,r] of Object.entries(state.tempRoles||{})){if(r.expiresAt>Date.now())continue;try{const guild=client.guilds.cache.get(r.guildId);if(guild){const member=await guild.members.fetch(r.userId).catch(()=>null);if(member?.roles.cache.has(r.roleId))await member.roles.remove(r.roleId,"Temporary role duration expired").catch(e=>console.error("Temporary role expiry removal failed:",e.message));}delete state.tempRoles[key];saveState();}catch(e){console.error("Temporary role expiry check failed:",e.message);}}},15000);
// Poll duration scheduler: persisted poll deadlines are enforced after restarts too.
async function processDuePolls(){if(!client.isReady())return;for(const [key,p] of Object.entries(state)){if(!key.startsWith("poll_")||!p||p.closed||!p.endsAt||p.endsAt>Date.now())continue;try{const channel=await client.channels.fetch(p.channelId).catch(()=>null);const message=channel?.isTextBased()?await channel.messages.fetch(p.messageId).catch(()=>null):null;if(message){const embed=message.embeds[0]?EmbedBuilder.from(message.embeds[0]).setFooter({text:"Poll ended • Final results"}):null;await message.edit({embeds:embed?[embed]:[],components:[]});}p.closed=true;p.closedAt=Date.now();saveState();}catch(e){console.error("Poll expiry processing failed:",e.message);}}}
setInterval(processDuePolls,15000);
client.once("clientReady",processDuePolls);
// Giveaway recovery scheduler: persisted expired giveaways are processed on ready and retried every 15 seconds.
async function processDueGiveaways(){if(!client.isReady())return;try{return await giveawayFeature.processDueGiveaways(async guildId=>client.guilds.cache.get(guildId)||await client.guilds.fetch(guildId).catch(()=>null));}catch(e){console.error("Giveaway recovery error:",e);}}
setInterval(processDueGiveaways,15000);
setInterval(async()=>{for(const [id,lock] of Object.entries(state.raidLocks||{})){if(lock.expiresAt>Date.now())continue;const g=client.guilds.cache.get(id);if(g)await g.setVerificationLevel(lock.previous,"NOTKING anti-raid lockdown expired").catch(e=>console.error("Anti-raid restore failed:",e));delete state.raidLocks[id];saveState();}},30000);
client.once("clientReady",async()=>{await processDueGiveaways();for(const guild of client.guilds.cache.values()){const a=getCfg(guild.id).automod;if(a?.enabled){try{await syncNativeAutoMod(guild,{blockInvites:true,blockLinks:false,badWords:[],nativeSpam:true,nativeMentionSpam:true,keywordPresets:false,...a});}catch(e){console.error("Startup AutoMod sync failed in "+guild.id+":",e.message);}}}});
client.login(token);
