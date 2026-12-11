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
    const permissions=me?.permissionsIn(channel);
    if(!permissions?.has(PermissionFlagsBits.ViewChannel)||!permissions?.has(PermissionFlagsBits.SendMessages)||!permissions?.has(PermissionFlagsBits.EmbedLinks)){
      await i.reply({content:"I need **View Channel**, **Send Messages**, and **Embed Links** permissions in that channel.",flags:MessageFlags.Ephemeral});
      return true;
    }
    deps.setCfg(channel.guild.id,"githubUpdatesChannel",{channelId:channel.id});
    await i.reply({flags:MessageFlags.Ephemeral,content:"**Official NOTKING update channel selected:** "+channel+"\n\nGitHub Actions will send announcements as the actual NOTKING bot account (not a webhook). Complete this one-time setup in your GitHub repository:\n\n1. Open **Settings → Secrets and variables → Actions**.\n2. Under **Secrets**, create **DISCORD_BOT_TOKEN** and paste the bot token.\n3. Under **Variables**, create **DISCORD_UPDATES_CHANNEL_ID** with this channel ID: **"+channel.id+"**.\n\nKeep the bot token secret. The bot needs **View Channel**, **Send Messages**, and **Embed Links** in the selected channel. No webhook is created or needed."});
    return true;
  };
}
module.exports={createUpdateChannelHandler};
