"use strict";

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");
const { createVoiceAi } = require("./src/features/voice/assistant");

const token = process.env.VOICE_AI_DISCORD_TOKEN;
if (!token) {
  console.error("[voice-ai-bot] Missing VOICE_AI_DISCORD_TOKEN.");
  process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
  console.error("[voice-ai-bot] Missing GEMINI_API_KEY.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates]
});
const voiceAi = createVoiceAi({ client });

const commands = [
  new SlashCommandBuilder()
    .setName("voiceai")
    .setDescription("Control the AI voice assistant")
    .addSubcommand(sub =>
      sub.setName("join")
        .setDescription("Join your voice channel and start the AI assistant")
        .addChannelOption(option =>
          option.setName("channel")
            .setDescription("Voice channel to join (defaults to your current channel)")
            .setRequired(false)
        )
    )
    .addSubcommand(sub =>
      sub.setName("leave")
        .setDescription("Stop the AI assistant and leave the voice channel")
    )
    .addSubcommand(sub =>
      sub.setName("status")
        .setDescription("Check whether the AI assistant is active")
    )
    .toJSON()
];

client.once("ready", async () => {
  console.log("[voice-ai-bot] Logged in as " + client.user.tag);
  try {
    const rest = new REST({ version: "10" }).setToken(token);
    await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
    console.log("[voice-ai-bot] Registered the /voiceai command.");
  } catch (error) {
    console.error("[voice-ai-bot] Command registration failed:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "voiceai") return;
  if (!interaction.inGuild()) {
    return interaction.reply({ content: "Use this command inside a server.", flags: MessageFlags.Ephemeral });
  }
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return interaction.reply({
      content: "You need the Manage Server permission to control Voice AI.",
      flags: MessageFlags.Ephemeral
    });
  }

  const subcommand = interaction.options.getSubcommand();
  if (subcommand === "status") {
    const current = voiceAi.status(interaction.guildId);
    return interaction.reply({
      content: current.active
        ? "🎙️ Voice AI is active in <#" + current.channelId + ">."
        : "Voice AI is not active in this server.",
      flags: MessageFlags.Ephemeral
    });
  }

  if (subcommand === "leave") {
    const stopped = await voiceAi.leave(interaction.guildId);
    return interaction.reply({
      content: stopped ? "👋 Voice AI has left the voice channel." : "Voice AI was not active.",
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
      "🎙️ **Voice AI is now active** in " + channel +
      ". Speak naturally and I will reply aloud after each person finishes. Use /voiceai leave to stop."
    );
  } catch (error) {
    console.error("[voice-ai-bot] Join failed:", error);
    return interaction.editReply("I couldn't join the voice channel: " + String(error.message || error).slice(0, 300));
  }
});

client.on("error", error => console.error("[voice-ai-bot] Discord client error:", error));
process.on("unhandledRejection", error => console.error("[voice-ai-bot] Unhandled rejection:", error));

client.login(token).catch(error => {
  console.error("[voice-ai-bot] Login failed:", error);
  process.exit(1);
});
