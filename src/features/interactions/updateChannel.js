"use strict";

function createUpdateChannelHandler(deps){
  const {BOT_OWNER_ID,PermissionFlagsBits,MessageFlags}=deps;
  return async function handleUpdateChannel(i){
    if(!i.isChatInputCommand?.()||i.commandName!=="update-channel")return false;
    const ownerId=BOT_OWNER_ID||process.env.BOT_OWNER_ID;
    if(!ownerId||i.user.id!==ownerId){
      await i.reply({content:"Only the NOTKING bot owner can configure the official update channel.",flags:MessageFlags.Ephemeral});
      return true;
    }
    const channel=i.options.getChannel("channel",true);
    if(!channel?.isTextBased?.()||!channel.guild){
      await i.reply({content:"Please select a text or announcement channel in this server.",flags:MessageFlags.Ephemeral});
      return true;
    }
    const me=channel.guild.members.me||await channel.guild.members.fetchMe().catch(()=>null);
    if(!me?.permissionsIn(channel).has(PermissionFlagsBits.ManageWebhooks)){
      await i.reply({content:"I need the **Manage Webhooks** permission in that channel to connect GitHub updates.",flags:MessageFlags.Ephemeral});
      return true;
    }
    await i.deferReply({flags:MessageFlags.Ephemeral});
    try{
      const hooks=await channel.fetchWebhooks();
      let hook=hooks.find(h=>h.owner?.id===i.client.user.id&&h.name==="NOTKING GitHub Updates");
      if(!hook)hook=await channel.createWebhook({name:"NOTKING GitHub Updates",reason:"Official NOTKING GitHub update announcements"});
      const url=hook.url;
      if(!url)throw new Error("Discord did not return a webhook URL.");
      deps.setCfg(channel.guild.id,"githubUpdatesChannel",{channelId:channel.id,webhookId:hook.id});
      return i.editReply({
        content:"**Official update channel connected**\n\nAll future pushes to the NOTKING GitHub repository's `main` branch can be announced in "+channel+". Only this selected channel is targeted.\n\n**One-time GitHub setup**\n1. Open your repository on GitHub.\n2. Go to **Settings → Secrets and variables → Actions**.\n3. Create a repository secret named `DISCORD_UPDATES_WEBHOOK`.\n4. Paste the webhook URL below as its value.\n\nTreat this URL like a password. Anyone who has it can post in the selected channel.\n\n||"+url+"||"
      });
    }catch(error){
      console.error("Update channel setup failed:",error);
      return i.editReply("I couldn't connect that channel. Check my Manage Webhooks permission and try again.");
    }
  };
}
module.exports={createUpdateChannelHandler};
