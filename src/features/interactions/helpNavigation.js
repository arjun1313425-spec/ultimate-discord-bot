"use strict";
function createHelpNavigationHandler({helpPanel,mentionPanel}){
 return async function handleHelpNavigation(i){
  // Each navigation renders a fresh embed. Explicitly clear attachments from the
  // previous view so an old custom-emoji thumbnail cannot linger on default pages.
  const updatePanel=payload=>i.update({...payload,attachments:[]});
  if(i.isButton()&&i.customId.startsWith("mention:")){
   const view=i.customId.split(":")[1];
   return updatePanel(view==="help"?helpPanel(i.guild.id,null,i.user.id):mentionPanel(i.guild.id,i.user.id,view));
  }
  if(i.isStringSelectMenu()&&(i.customId==="help:category"||i.customId==="help:more"))return updatePanel(helpPanel(i.guild.id,i.values[0],i.user.id));
  return false;
 };
}
module.exports={createHelpNavigationHandler};
