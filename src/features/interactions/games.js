"use strict";

const {Answers:AkinatorAnswers}=require("akinator-client");

function akinatorFailureMessage(error) {
 const status=Number(error?.response?.status||error?.status||error?.statusCode||0);
 if(status===403)return "Akinator is temporarily unavailable because its website is blocking automated requests (HTTP 403). This is an issue with Akinator, not NOTKING. Please try again later.";
 if(status===429)return "Akinator is receiving too many requests right now. Please wait a little and try again.";
 return "Akinator could not reach its game service right now. Please try again later.";
}
function logAkinatorFailure(stage,error) {
 const status=Number(error?.response?.status||error?.status||error?.statusCode||0);
 console.warn("Akinator "+stage+" failed"+(status?" (HTTP "+status+")":"")+": "+String(error?.message||"unknown error").slice(0,180));
}
function endAkinatorAfterFailure(i,session,deps,stage,error) {
 const {EmbedBuilder,akinatorSessions,stopAkinatorTimeout}=deps;
 logAkinatorFailure(stage,error);
 if(session){akinatorSessions.delete(i.message.id);stopAkinatorTimeout(i.message.id);}
 const embed=new EmbedBuilder().setColor(0xE74C3C).setTitle("🧞 Akinator unavailable").setDescription(akinatorFailureMessage(error));
 return i.message.edit({embeds:[embed],components:[]}).catch(()=>{});
}

function createGameCommandHandler(deps) {
 const {MessageFlags,akinatorPayload,akinatorSessions,awardGameXp,coinflipPanel,creatureRarity,dicePanel,gameText,gameUser,premiumEmbed,randomCreature,rarityPower,replyFlags,resetAkinatorTimeout,saveState,startAkinatorGame,truthDarePanel}=deps;
 return async function handleGameCommand(i,n) {
if(n==="inventory"){const g=gameUser(i.guild.id,i.user.id),items=Object.entries(g.items||{}).filter(([,count])=>count>0),labels={potion:"🧪 Health Potion",lucky_charm:"🍀 Lucky Charm",xp_boost:"✨ XP Booster"},active=[g.healthPotionActive?"🛡️ Battle protection ready":null,g.luckyCharmActive?"🍀 Lucky hunt ready":null,g.xpBoostActive?"✨ Double XP ready":null].filter(Boolean);return i.reply({embeds:[premiumEmbed(i.guild.id,"🎒 "+i.user.username.toUpperCase()+"’S INVENTORY",(items.length?items.map(([key,count])=>(labels[key]||key)+" × **"+count+"**").join("\n"):"Your inventory is empty. Visit /shop to buy items.")+(active.length?"\n\n**Active effects**\n"+active.join("\n"):""))],flags:replyFlags(i.guild.id)});}
if(n==="use"){const key=i.options.getString("item",true),g=gameUser(i.guild.id,i.user.id),labels={potion:"Health Potion",lucky_charm:"Lucky Charm",xp_boost:"XP Booster"};if(!g.items[key])return i.reply({content:"You don't own a "+labels[key]+". Buy one with /shop.",flags:MessageFlags.Ephemeral});const flags={potion:"healthPotionActive",lucky_charm:"luckyCharmActive",xp_boost:"xpBoostActive"},already=g[flags[key]];if(already)return i.reply({content:"That item's effect is already active. Use it before its next game action.",flags:MessageFlags.Ephemeral});g.items[key]--;g[flags[key]]=true;saveState();const effects={potion:"Your next battle defeat will be prevented and converted into a draw with 10 coins. The potion stays active until it prevents a defeat.",lucky_charm:"Your next /hunt is guaranteed to roll at least one rarity tier higher, and its coin reward is increased by 50%.",xp_boost:"Your next hunt or battle XP reward will be doubled."};return i.reply({embeds:[premiumEmbed(i.guild.id,"✨ ITEM ACTIVATED","Used **"+labels[key]+"**.\n\n"+effects[key]+"\n\nThe effect will be consumed automatically by the next matching action.")],flags:replyFlags(i.guild.id)});}
if(n==="shop"){const sub=i.options.getSubcommand(),catalog={potion:{name:"🧪 Health Potion",price:50,description:"Prevents your next battle defeat when activated with /use."},lucky_charm:{name:"🍀 Lucky Charm",price:150,description:"Improves rarity on your next hunt and boosts its coin reward by 50%."},xp_boost:{name:"✨ XP Booster",price:250,description:"Doubles the XP from your next hunt or battle when activated with /use."}};if(sub==="list")return i.reply({embeds:[premiumEmbed(i.guild.id,"🛒 NOTKING ITEM SHOP",Object.entries(catalog).map(([key,v])=>"**"+v.name+"** — "+v.price+" coins\n"+v.description+" ("+key+")").join("\n\n")+"\n\nUse /shop buy to purchase.")],flags:replyFlags(i.guild.id)});const key=i.options.getString("item"),qty=i.options.getInteger("quantity")||1,item=catalog[key],g=gameUser(i.guild.id,i.user.id),cost=item.price*qty;if(g.coins<cost)return i.reply({content:"You need "+cost+" coins, but you have "+g.coins+". Earn more with /daily or /hunt.",flags:MessageFlags.Ephemeral});g.coins-=cost;g.items[key]=(g.items[key]||0)+qty;saveState();return i.reply({embeds:[premiumEmbed(i.guild.id,"🛍️ PURCHASE COMPLETE","Bought **"+qty+"× "+item.name+"** for **"+cost+" coins**.\n**Wallet:** "+g.coins+" coins\nUse /inventory to view your items.")],flags:replyFlags(i.guild.id)});}
if(n==="transfer"){const target=i.options.getUser("member"),amount=i.options.getInteger("amount"),from=gameUser(i.guild.id,i.user.id);if(target.id===i.user.id||target.bot)return i.reply({content:"Choose another human member.",flags:MessageFlags.Ephemeral});const member=await i.guild.members.fetch(target.id).catch(()=>null);if(!member)return i.reply({content:"That user is not a member of this server.",flags:MessageFlags.Ephemeral});if(from.coins<amount)return i.reply({content:"You only have "+from.coins+" coins.",flags:MessageFlags.Ephemeral});from.coins-=amount;const to=gameUser(i.guild.id,target.id);to.coins+=amount;saveState();return i.reply({embeds:[premiumEmbed(i.guild.id,"💸 COIN TRANSFER",i.user+" sent **"+amount+" coins** to "+target+".\n**Your balance:** "+from.coins+" coins")],flags:replyFlags(i.guild.id)});}
if(n==="truthdare")return i.reply(truthDarePanel(i.guild.id,i.user,"random"));
if(n==="daily"){const g=gameUser(i.guild.id,i.user.id),now=Date.now(),remaining=86400000-(now-g.lastDaily);if(remaining>0)return i.reply({content:"Your next reward unlocks <t:"+Math.floor((g.lastDaily+86400000)/1000)+":R>.",flags:MessageFlags.Ephemeral});g.dailyStreak=g.lastDaily&&now-g.lastDaily<172800000?g.dailyStreak+1:1;g.bestStreak=Math.max(g.bestStreak,g.dailyStreak);const reward=100+Math.min(g.dailyStreak-1,7)*10;g.coins+=reward;g.lastDaily=now;saveState();return i.reply({embeds:[premiumEmbed(i.guild.id,"💰 DAILY REWARD",gameText("{user} claimed **"+reward+" coins**!\n🔥 Daily streak: **"+g.dailyStreak+" day(s)**\n👛 Wallet: **"+g.coins+" coins**.",i.user))]});}
if(n==="hunt"){const g=gameUser(i.guild.id,i.user.id),now=Date.now(),remaining=20000-(now-g.lastHunt);if(remaining>0)return i.reply({content:"Your explorer needs a break. Try again in **"+Math.ceil(remaining/1000)+" seconds**.",flags:MessageFlags.Ephemeral});g.lastHunt=now;const lucky=g.luckyCharmActive;g.luckyCharmActive=false;const creature=randomCreature(lucky),rarity=creatureRarity[creature]||"Common",baseCoins=({Common:8,Uncommon:14,Rare:24,Epic:40,Legendary:70})[rarity]+Math.floor(Math.random()*8),coins=lucky?Math.ceil(baseCoins*1.5):baseCoins,xp=awardGameXp(g,20);g.creatures[creature]=(g.creatures[creature]||0)+1;g.coins+=coins;g.hunts++;saveState();const flair=rarity==="Legendary"?"🌟 LEGENDARY FIND!":rarity==="Epic"?"💜 EPIC FIND!":rarity==="Rare"?"💎 RARE FIND!":"🏹 HUNT SUCCESSFUL";return i.reply({embeds:[premiumEmbed(i.guild.id,flair,gameText("{user} discovered **"+creature+"**!\n\n**Rarity:** "+rarity+"\n**Battle power:** "+rarityPower[rarity]+"\n💰 **Reward:** "+coins+" coins"+(lucky?" (Lucky Charm bonus!)":"")+"\n✨ **Game XP:** +"+xp+"\n👛 **Wallet:** "+g.coins+" coins\n\nUse /collection to view your creatures and /battle to test your team.",i.user))]});}
if(n==="collection"){const g=gameUser(i.guild.id,i.user.id),items=Object.entries(g.creatures).sort((a,b)=>(rarityPower[creatureRarity[b[0]]||"Common"]-rarityPower[creatureRarity[a[0]]||"Common"])||b[1]-a[1]),total=items.reduce((sum,x)=>sum+x[1],0),rarities={};for(const [name,count] of items){const r=creatureRarity[name]||"Common";rarities[r]=(rarities[r]||0)+count;}const desc=items.length?items.map(([name,count])=>"• "+({Common:"⚪",Uncommon:"🟢",Rare:"🔵",Epic:"🟣",Legendary:"🟡"}[creatureRarity[name]||"Common"])+" **"+name+"** × "+count+" — "+(creatureRarity[name]||"Common")+" • Power "+rarityPower[creatureRarity[name]||"Common"]).join("\n"):"Your collection is empty. Start with /hunt!";return i.reply({embeds:[premiumEmbed(i.guild.id,"🎒 "+i.user.username.toUpperCase()+"’S CREATURE VAULT","**👛 Coins:** "+g.coins+"\n**🧬 Total creatures:** "+total+"\n**✨ Rarity collection:** "+Object.entries(rarities).map(([r,c])=>r+" "+c).join(" • ")+"\n\n"+desc)]});}
if(n==="battle"){const g=gameUser(i.guild.id,i.user.id),owned=Object.keys(g.creatures);if(!owned.length)return i.reply({content:"You need a creature first! Use /hunt to collect one.",flags:MessageFlags.Ephemeral});const remaining=30000-(Date.now()-(g.lastBattle||0));if(remaining>0)return i.reply({content:"Your team needs a rest. Try again in "+Math.ceil(remaining/1000)+" seconds.",flags:MessageFlags.Ephemeral});g.lastBattle=Date.now();const hero=owned[Math.floor(Math.random()*owned.length)],foe=randomCreature(),heroRarity=creatureRarity[hero]||"Common",foeRarity=creatureRarity[foe]||"Common",power=rarityPower[heroRarity]+Math.floor(Math.random()*31),enemyPower=rarityPower[foeRarity]+Math.floor(Math.random()*31);let result,reward=0;if(power>enemyPower){result="🏆 **Victory!**";reward=({Common:25,Uncommon:35,Rare:50,Epic:70,Legendary:100})[foeRarity];g.wins++;g.coins+=reward;}else if(power===enemyPower){result="🤝 **Draw!**";reward=10;g.draws++;g.coins+=reward;}else if(g.healthPotionActive){g.healthPotionActive=false;result="🧪 **Potion saved your team!**";reward=10;g.draws++;g.coins+=reward;}else{result="💥 **Defeat!**";g.losses++;}const xp=awardGameXp(g,15);saveState();return i.reply({embeds:[premiumEmbed(i.guild.id,"⚔️ CREATURE ARENA",gameText("{user} sent **"+hero+"** into battle against wild **"+foe+"**!\n\n**Your creature:** "+heroRarity+" • Power "+power+"\n**Wild creature:** "+foeRarity+" • Power "+enemyPower+"\n\n"+result+(reward?"\n💰 **Reward:** "+reward+" coins":"\nTrain by hunting for rarer creatures and try again!")+"\n✨ **Game XP:** +"+xp+"\n\n**Record:** "+g.wins+"W / "+g.losses+"L / "+g.draws+"D",i.user))]});}
if(n==="gameprofile"){const u=i.options.getUser("user")||i.user,g=gameUser(i.guild.id,u.id),total=Object.values(g.creatures).reduce((a,b)=>a+b,0),wins=g.wins||0,losses=g.losses||0,draws=g.draws||0,winRate=wins+losses?Math.round(wins/(wins+losses)*100):0;return i.reply({embeds:[premiumEmbed(i.guild.id,"🎮 "+u.username.toUpperCase()+"’S GAME PROFILE",gameText("{user}’s adventure stats\n\n👛 **Coins:** "+g.coins+"\n✨ **Game XP:** "+(g.xp||0)+" (Level "+(Math.floor((g.xp||0)/100)+1)+")\n🧭 **Hunts:** "+(g.hunts||0)+"\n🧬 **Creatures collected:** "+total+"\n⚔️ **Battle record:** "+wins+"W / "+losses+"L / "+draws+"D\n📈 **Win rate:** "+winRate+"%\n🔥 **Current daily streak:** "+(g.dailyStreak||0)+"\n🏅 **Best streak:** "+(g.bestStreak||0),u))]});}
if(n==="akinator"){await i.deferReply();try{const session=await startAkinatorGame(i.user.id);const msg=await i.editReply(akinatorPayload(session));akinatorSessions.set(msg.id,session);resetAkinatorTimeout(msg,i.user.id);return;}catch(e){logAkinatorFailure("start",e);return i.editReply(akinatorFailureMessage(e));}}
if(n==="coinflip")return i.reply(coinflipPanel(i.guild.id,i.user));
if(n==="dice")return i.reply(dicePanel(i.guild.id,i.user));


 return false;
 };
}


function createGameComponentHandler(deps) {
 const {MessageFlags,EmbedBuilder,akinatorPayload,akinatorSessions,akinatorStartRow,gameUser,resetAkinatorTimeout,saveState,startAkinatorGame,stopAkinatorTimeout}=deps;
 return async function handleGameComponentInteraction(i) {
if(i.isButton()&&i.customId.startsWith("akinator:")){
 const action=i.customId.slice("akinator:".length),messageId=i.message.id;
 if(action.startsWith("start:")){
  const ownerId=action.slice("start:".length);if(i.user.id!==ownerId)return i.reply({content:"Only the person who started this Akinator game can restart it.",flags:MessageFlags.Ephemeral});
  await i.deferReply();
  try{
   const fresh=await startAkinatorGame(ownerId);
   const newMessage=await i.editReply(akinatorPayload(fresh));
   akinatorSessions.set(newMessage.id,fresh);
   resetAkinatorTimeout(newMessage,ownerId);
   return;
  }catch(e){
   logAkinatorFailure("restart",e);
   return i.editReply({embeds:[new EmbedBuilder().setColor(0xE74C3C).setTitle("🧞 Akinator unavailable").setDescription(akinatorFailureMessage(e))],components:[]});
  }
 }
 const session=akinatorSessions.get(messageId);if(!session)return i.reply({content:"This Akinator game has expired. Press Start to play again.",flags:MessageFlags.Ephemeral});
 if(i.user.id!==session.userId)return i.reply({content:"Only the person who started this game can answer its questions.",flags:MessageFlags.Ephemeral});
 if(action==="correct"){
  stopAkinatorTimeout(messageId);akinatorSessions.delete(messageId);
  await session.aki.submitWin().catch(e=>console.warn("Akinator win confirmation failed:",e.message));
  const g=gameUser(i.guild.id,i.user.id);g.coins=(g.coins||0)+2;saveState();
  const guess=session.guess||{},embed=new EmbedBuilder().setColor(0x2ECC71).setTitle("🎉 NOTKING GUESSED IT!").setDescription("**Requested by:** <@"+session.userId+">\n\nNOTKING guessed **"+(guess.name_proposition||"your character")+"**!\n"+(guess.description_proposition||"")+"\n\n🪙 **You earned 2 coins.**");
  if(guess.photo&&/^https?:\/\//i.test(guess.photo))embed.setImage(guess.photo);
  return i.update({embeds:[embed],components:[akinatorStartRow(session.userId)]});
 }
 if(action==="wrong"){
  await i.deferUpdate();
  try{let result;session.notice=null;try{result=await session.aki.continue();}catch(continueError){console.warn("Akinator continue unavailable; starting a fresh round:",String(continueError?.message||continueError).slice(0,180));result=await session.aki.start();session.notice="Akinator started a fresh round because its continue service is currently protected. Your previous answers were not carried over.";}session.phase=result?.ko?"ko":"questions";session.guess=null;await i.message.edit(akinatorPayload(session));resetAkinatorTimeout(i.message,session.userId);return;}
  catch(e){return endAkinatorAfterFailure(i,session,deps,"continue/restart",e);}
 }
 if(action.startsWith("answer:")){
  const answer=Number(action.slice("answer:".length));if(!Number.isInteger(answer)||answer<0||answer>4)return i.reply({content:"That answer button is invalid.",flags:MessageFlags.Ephemeral});
  await i.deferUpdate();
  try{
   const result=await session.aki.answer([AkinatorAnswers.Yes,AkinatorAnswers.No,AkinatorAnswers.IDontKnow,AkinatorAnswers.Probably,AkinatorAnswers.ProbablyNot][answer]);
   session.notice=null;
   if(result?.won){session.phase="guess";const guess=session.aki.winResult||{};session.guess={name_proposition:guess.name||"this character",description_proposition:guess.description||"",photo:guess.pictureUrl||null};}
   else if(result?.ko){session.phase="ko";session.guess=null;}
   else{session.phase="questions";session.guess=null;}
   await i.message.edit(akinatorPayload(session));resetAkinatorTimeout(i.message,session.userId);return;
  }catch(e){return endAkinatorAfterFailure(i,session,deps,"answer",e);}
 }
}

 return false;
 };
}

module.exports={createGameCommandHandler,createGameComponentHandler};
