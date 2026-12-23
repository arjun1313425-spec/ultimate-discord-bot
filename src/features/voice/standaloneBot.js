"use strict";

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ChannelType
} = require("discord.js");
const { createVoiceAi } = require("./assistant");

const INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1581679038567686268&permissions=36701184&integration_type=0&scope=bot+applications.commands";

function startVoiceAiBot(token, getCfg=()=>({})) {
  if (!token) {
    console.warn("[voice-ai] AI_VOICE_BOT_TOKEN is not set; the AI Voice Assistant bot is disabled.");
    return null;
  }
  if (!process.env.GEMINI_API_KEY) {
    console.error("[voice-ai] GEMINI_API_KEY is missing; the AI Voice Assistant bot will not start.");
    return null;
  }

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]
  });
  const voiceAi = createVoiceAi({ client, isPremium: guildId => { const premium=getCfg(guildId)?.premium; return Boolean(premium?.active && (premium.expiresAt==null || premium.expiresAt>Date.now())); } });

  const command = new SlashCommandBuilder()
    .setName("voiceai")
    .setDescription("Control the AI Voice Assistant")
    .addSubcommand(sub =>
      sub.setName("join")
        .setDescription("Join your voice channel and start AI conversation")
        .addChannelOption(option =>
          option.setName("channel")
            .setDescription("Voice channel (defaults to your current channel)")
            .setRequired(false)
            .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildStageVoice)
        )
    )
    .addSubcommand(sub =>
      sub.setName("stop")
        .setDescription("Stop the AI assistant and disable automatic rejoining")
    )
    .addSubcommand(sub =>
      sub.setName("status")
        .setDescription("Check whether the AI assistant is active")
    );

  client.once("clientReady", async () => {
    console.log("[voice-ai] Logged in as " + client.user.tag);
    try {
      const rest = new REST({ version: "10" }).setToken(token);
      await rest.put(Routes.applicationCommands(client.application.id), {
        body: [command.toJSON()]
      });
      console.log("[voice-ai] Registered only /voiceai join, /voiceai stop and /voiceai status.");
    } catch (error) {
      console.error("[voice-ai] Slash command registration failed:", error);
    }
  });

  client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand() || interaction.commandName !== "voiceai") return;
    if (!interaction.inGuild()) {
      return interaction.reply({
        content: "Use this command inside a Discord server.",
        flags: MessageFlags.Ephemeral
      });
    }
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
      return interaction.reply({
        content: "You need Manage Server permission to control the AI Voice Assistant.",
        flags: MessageFlags.Ephemeral
      });
    }

    const subcommand = interaction.options.getSubcommand();
    if(subcommand==="join"){
      const premium=getCfg(interaction.guildId)?.premium;
      if(!(premium?.active&&(premium.expiresAt==null||premium.expiresAt>Date.now())))return interaction.reply({content:"💎 The AI Voice Assistant is a NOTKING Premium feature. Ask your server owner to activate Premium.",flags:MessageFlags.Ephemeral});
    }
    if (subcommand === "status") {
      const status = voiceAi.status(interaction.guildId);
      return interaction.reply({
        content: status.active
          ? "🎙️ AI Voice Assistant is active in <#" + status.channelId + ">."
          : "AI Voice Assistant is not active in this server.",
        flags: MessageFlags.Ephemeral
      });
    }
    if (subcommand === "stop") {
      const stopped = await voiceAi.leave(interaction.guildId);
      return interaction.reply({
        content: stopped ? "👋 AI Voice Assistant has left the voice channel." : "AI Voice Assistant was not active.",
        flags: MessageFlags.Ephemeral
      });
    }

    const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    const channel = interaction.options.getChannel("channel") || member?.voice?.channel;
    if (!channel) {
      return interaction.reply({
        content: "Join a voice channel first, or choose one with the channel option.",
        flags: MessageFlags.Ephemeral
      });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await voiceAi.join(interaction.guild, channel);
      return interaction.editReply(
        "🎙️ **AI Voice Assistant is now active** in " + channel +
        ". Speak naturally and I will reply aloud after each person finishes. Use /voiceai stop to stop."
      );
    } catch (error) {
      console.error("[voice-ai] Join failed:", error);
      return interaction.editReply("I couldn't join the voice channel: " + String(error.message || error).slice(0, 300));
    }
  });

  client.on("error", error => console.error("[voice-ai] Discord client error:", error));
  client.login(token).catch(error => {
    console.error("[voice-ai] Login failed:", error);
  });

  return client;
}

module.exports = { startVoiceAiBot, INVITE_URL };
