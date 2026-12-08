"use strict";
function createHelpNavigationHandler({helpPanel,mentionPanel}){
 return async function handleHelpNavigation(i){
  if(i.isButton()&&i.customId.startsWith("mention:")){
   const view=i.customId.split(":")[1];
   return i.update(view==="help"?helpPanel(i.guild.id,null,i.user.id):mentionPanel(i.guild.id,i.user.id,view));
  }
  if(i.isStringSelectMenu()&&(i.customId==="help:category"||i.customId==="help:more"))return i.update(helpPanel(i.guild.id,i.values[0],i.user.id));
  return false;
 };
}
module.exports={createHelpNavigationHandler};
