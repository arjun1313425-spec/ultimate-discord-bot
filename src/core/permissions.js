function createStaffChecker({getCfg,PermissionFlagsBits,BOT_OWNER_ID}) {
  const staff=(m,guildId,ownerId)=>{guildId=guildId||m?.guild?.id;const userId=m?.user?.id||m?.id;const c=getCfg(guildId);const roles=[c.staffRole,c.ticketControlRole].filter(Boolean);const p=m?.permissions;const admin=typeof p?.has==="function"?p.has(PermissionFlagsBits.Administrator):typeof p==="string"?(BigInt(p)&BigInt(PermissionFlagsBits.Administrator))!==0n:false;const roleSet=m?.roles?.cache;const hasRole=role=>typeof roleSet?.has==="function"?roleSet.has(role):Array.isArray(m?.roles)&&m.roles.includes(role);const owner=userId===ownerId||Boolean(m?.guild?.ownerId&&m.guild.ownerId===userId);const extraOwner=Boolean(userId&&getCfg(guildId).extraOwners?.includes(userId));return Boolean(userId===BOT_OWNER_ID||owner||extraOwner||admin||roles.some(hasRole));};
  return staff;
}
module.exports = { createStaffChecker };
