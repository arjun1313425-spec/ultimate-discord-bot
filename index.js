const {
  Client, GatewayIntentBits, Partials, REST, Routes,
  SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder
} = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const guildId = process.env.GUILD_ID;

if (!token) {
  console.error("Missing DISCORD_TOKEN. Add it in FadeHost → bot → Environment variables.");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  partials: [Partials.GuildMember, Partials.User]
});

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Check whether the bot is online."),
  new SlashCommandBuilder().setName("help").setDescription("Show the available bot commands."),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Show information about this server."),
  new SlashCommandBuilder().setName("userinfo").setDescription("Show information about a member.")
    .addUserOption(o => o.setName("member").setDescription("Member to inspect").setRequired(false)),
  new SlashCommandBuilder().setName("avatar").setDescription("Show a member's avatar.")
    .addUserOption(o => o.setName("member").setDescription("Member").setRequired(false)),
  new SlashCommandBuilder().setName("embed").setDescription("Send a simple custom embed.")
    .addStringOption(o => o.setName("title").setDescription("Embed title").setRequired(true).setMaxLength(256))
    .addStringOption(o => o.setName("description").setDescription("Embed text").setRequired(true).setMaxLength(4000))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName("announce").setDescription("Post an announcement.")
    .addStringOption(o => o.setName("message").setDescription("Announcement text").setRequired(true).setMaxLength(1900))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("dm").setDescription("Send a direct message to a member.")
    .addUserOption(o => o.setName("member").setDescription("Recipient").setRequired(true))
    .addStringOption(o => o.setName("message").setDescription("Message").setRequired(true).setMaxLength(1800))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName("kick").setDescription("Kick a member.")
    .addUserOption(o => o.setName("member").setDescription("Member to kick").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder().setName("ban").setDescription("Ban a member.")
    .addUserOption(o => o.setName("member").setDescription("Member to ban").setRequired(true))
    .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName("timeout").setDescription("Timeout a member.")
    .addUserOption(o => o.setName("member").setDescription("Member to timeout").setRequired(true))
    .addIntegerOption(o => o.setName("minutes").setDescription("Duration in minutes (1–10080)").setRequired(true).setMinValue(1).setMaxValue(10080))
    .addStringOption(o => o.setName("reason").setDescription("Reason").setRequired(false).setMaxLength(400))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName("clear").setDescription("Delete recent messages.")
    .addIntegerOption(o => o.setName("amount").setDescription("Number of messages (1–100)").setRequired(true).setMinValue(1).setMaxValue(100))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
].map(command => command.toJSON());

async function registerCommands() {
  const rest = new REST({ version: "10" }).setToken(token);
  const route = guildId
    ? Routes.applicationGuildCommands(client.application.id, guildId)
    : Routes.applicationCommands(client.application.id);
  await rest.put(route, { body: commands });
  console.log(`Registered ${commands.length} slash commands.`);
}

client.once("ready", async () => {
  console.log(`Logged in as ${client.user.tag}`);
  try {
    await registerCommands();
  } catch (error) {
    console.error("Slash-command registration failed:", error);
  }
});

client.on("guildMemberAdd", async member => {
  try {
    const roleId = process.env.AUTO_ROLE_ID;
    if (roleId) {
      const role = member.guild.roles.cache.get(roleId);
      if (role) await member.roles.add(role, "Configured automatic role");
    }
    const channelId = process.env.WELCOME_CHANNEL_ID;
    const channel = channelId && member.guild.channels.cache.get(channelId);
    if (channel && channel.isTextBased()) {
      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("Welcome!")
        .setDescription(`Welcome ${member} to **${member.guild.name}**!`)
        .setThumbnail(member.user.displayAvatarURL())
        .setTimestamp();
      await channel.send({ embeds: [embed] });
    }
  } catch (error) {
    console.error("Welcome/auto-role handler error:", error);
  }
});

client.on("guildMemberRemove", async member => {
  try {
    const channelId = process.env.GOODBYE_CHANNEL_ID;
    const channel = channelId && member.guild.channels.cache.get(channelId);
    if (channel && channel.isTextBased()) {
      await channel.send({
        embeds: [new EmbedBuilder()
          .setColor(0xED4245)
          .setTitle("Goodbye")
          .setDescription(`**${member.user.username}** has left the server.`)
          .setTimestamp()]
      });
    }
  } catch (error) {
    console.error("Goodbye handler error:", error);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  try {
    const { commandName } = interaction;

    if (commandName === "ping") {
      return interaction.reply({ content: `Pong! WebSocket: ${client.ws.ping}ms`, ephemeral: true });
    }

    if (commandName === "help") {
      const embed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle("Ultimate Bot — Starter Commands")
        .setDescription([
          "`/ping` — check latency",
          "`/serverinfo` — server details",
          "`/userinfo` — member details",
          "`/avatar` — view an avatar",
          "`/embed` — send an embed (Manage Messages)",
          "`/announce` — post an announcement (Manage Server)",
          "`/dm` — DM a member (Manage Messages)",
          "`/kick`, `/ban`, `/timeout` — moderation",
          "`/clear` — bulk-delete recent messages"
        ].join("\n"))
        .setFooter({ text: "More modules will be added in later updates." });
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (commandName === "serverinfo") {
      const g = interaction.guild;
      const embed = new EmbedBuilder().setColor(0x5865F2)
        .setTitle(g.name).setThumbnail(g.iconURL())
        .addFields(
          { name: "Members", value: String(g.memberCount), inline: true },
          { name: "Created", value: `<t:${Math.floor(g.createdTimestamp / 1000)}:D>`, inline: true },
          { name: "Server ID", value: g.id }
        );
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === "userinfo") {
      const user = interaction.options.getUser("member") || interaction.user;
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      const embed = new EmbedBuilder().setColor(0x5865F2)
        .setTitle(user.tag).setThumbnail(user.displayAvatarURL())
        .addFields(
          { name: "User ID", value: user.id },
          { name: "Account created", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:F>` },
          { name: "Joined server", value: member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:F>` : "Unknown" }
        );
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === "avatar") {
      const user = interaction.options.getUser("member") || interaction.user;
      return interaction.reply({ content: user.displayAvatarURL({ size: 1024 }) });
    }

    if (commandName === "embed") {
      const embed = new EmbedBuilder().setColor(0x5865F2)
        .setTitle(interaction.options.getString("title"))
        .setDescription(interaction.options.getString("description"))
        .setFooter({ text: `Sent by ${interaction.user.tag}` })
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (commandName === "announce") {
      await interaction.channel.send({
        embeds: [new EmbedBuilder().setColor(0xFEE75C)
          .setTitle("Announcement")
          .setDescription(interaction.options.getString("message"))
          .setFooter({ text: `Posted by ${interaction.user.tag}` })
          .setTimestamp()]
      });
      return interaction.reply({ content: "Announcement posted.", ephemeral: true });
    }

    if (commandName === "dm") {
      const user = interaction.options.getUser("member");
      const message = interaction.options.getString("message");
      await user.send(message);
      return interaction.reply({ content: `DM sent to ${user.tag}.`, ephemeral: true });
    }

    if (["kick", "ban", "timeout"].includes(commandName)) {
      const user = interaction.options.getUser("member");
      const reason = interaction.options.getString("reason") || `Action by ${interaction.user.tag}`;
      const member = await interaction.guild.members.fetch(user.id);
      if (!member.moderatable && commandName === "timeout") {
        return interaction.reply({ content: "I cannot moderate that member. Check my role position and permissions.", ephemeral: true });
      }
      if (commandName === "kick") await member.kick(reason);
      if (commandName === "ban") await interaction.guild.members.ban(user.id, { reason });
      if (commandName === "timeout") {
        const minutes = interaction.options.getInteger("minutes");
        await member.timeout(minutes * 60 * 1000, reason);
      }
      return interaction.reply({ content: `Successfully applied **${commandName}** to ${user.tag}. Reason: ${reason}`, ephemeral: true });
    }

    if (commandName === "clear") {
      const amount = interaction.options.getInteger("amount");
      const deleted = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({ content: `Deleted ${deleted.size} messages. Messages older than 14 days cannot be bulk-deleted.`, ephemeral: true });
    }
  } catch (error) {
    console.error(`Command error (${interaction.commandName}):`, error);
    const response = { content: "That action failed. Check the bot's permissions and the FadeHost console.", ephemeral: true };
    if (interaction.deferred || interaction.replied) await interaction.followUp(response).catch(() => {});
    else await interaction.reply(response).catch(() => {});
  }
});

client.login(token);
