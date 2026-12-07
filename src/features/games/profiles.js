"use strict";

const CREATURE_RARITY = {
  Fox:"Common", Wolf:"Uncommon", Cat:"Common", Dog:"Common", Owl:"Rare",
  Dragon:"Epic", Phoenix:"Legendary", Rabbit:"Common", Tiger:"Rare",
  Penguin:"Uncommon", Panda:"Uncommon", Unicorn:"Epic", Slime:"Common",
  Raccoon:"Common", Deer:"Uncommon"
};
const RARITY_POWER = {Common:10,Uncommon:20,Rare:35,Epic:55,Legendary:80};
const HUNT_CREATURES = Object.keys(CREATURE_RARITY);

function createGameProfiles({state,saveState,xpKey}) {
  function gameUser(guildId,userId) {
    state.games ||= {};
    const key=xpKey(guildId,userId);
    const defaults={
      coins:0,xp:0,hunts:0,creatures:{},items:{},
      wins:0,losses:0,draws:0,lastDaily:0,dailyStreak:0,
      bestStreak:0,lastHunt:0,lastBattle:0,
      healthPotionActive:false,luckyCharmActive:false,xpBoostActive:false
    };
    const profile=state.games[key] ||= {};
    for(const [name,value] of Object.entries(defaults)) {
      if(profile[name]===undefined) profile[name]=value && typeof value==="object" ? {...value} : value;
    }
    return profile;
  }

  function awardGameXp(profile,amount) {
    const earned=profile.xpBoostActive ? amount*2 : amount;
    profile.xpBoostActive=false;
    profile.xp=(profile.xp||0)+earned;
    return earned;
  }

  function randomCreature(lucky=false) {
    const roll=Math.random();
    let pool=HUNT_CREATURES;
    if(lucky) {
      const rarePool=HUNT_CREATURES.filter(name=>["Rare","Epic","Legendary"].includes(CREATURE_RARITY[name]));
      pool=rarePool.length?rarePool:HUNT_CREATURES;
    }
    return pool[Math.floor(Math.random()*pool.length)];
  }

  function gameText(message,user) {
    const mention=user?.id ? "<@"+user.id+">" : (user?.username || "Player");
    return String(message).replace(/\\{user\\}/g,mention);
  }

  return {gameUser,awardGameXp,randomCreature,gameText,creatureRarity:CREATURE_RARITY,rarityPower:RARITY_POWER,huntCreatures:HUNT_CREATURES};
}

module.exports={createGameProfiles,CREATURE_RARITY,RARITY_POWER,HUNT_CREATURES};
