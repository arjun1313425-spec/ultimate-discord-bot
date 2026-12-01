# Ultimate Discord Bot

A modular all-in-one Discord bot built with Node.js and discord.js v14.

## Deploy on FadeHost

1. In FadeHost, choose **Bots → Host a bot → From your own code → GitHub repository**.
2. Enter: `https://github.com/arjun1313425-spec/ultimate-discord-bot`
3. Keep Language on **Auto-detect** and the start command on `npm start`.
4. Add `DISCORD_TOKEN` in FadeHost's Environment Variables. Optionally add `GUILD_ID` for fast command updates while testing.
5. Deploy.

Never put your real Discord token in GitHub, chat, screenshots, or source files.

## Discord Developer Portal

Create an application and bot at https://discord.com/developers/applications. Under **Bot**, enable the **Server Members Intent** for welcome, goodbye, and automatic-role events. Invite the bot with the `bot` and `applications.commands` scopes and the permissions it needs (Send Messages, Embed Links, View Channels, Manage Messages, Kick Members, Ban Members, Moderate Members, Manage Roles as applicable).

## Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `DISCORD_TOKEN` | Yes | Bot token; store only in FadeHost |
| `GUILD_ID` | No | Test server ID; registers commands to one server for faster testing |
| `WELCOME_CHANNEL_ID` | No | Channel for welcome embeds |
| `GOODBYE_CHANNEL_ID` | No | Channel for goodbye messages |
| `AUTO_ROLE_ID` | No | Role automatically assigned to new members |

## Included in this first foundation

- Slash commands: ping, help, server info, user info, avatar
- Moderation: kick, ban, timeout, clear
- Utilities: embed, announcement, member DM
- Welcome and goodbye embeds
- Optional automatic role

This is the starter foundation, not the complete feature list yet. Tickets, applications, giveaways, persistent storage, anti-raid/anti-spam, invite tracking, leveling, sticky messages, auto-replies, YouTube alerts, Minecraft status and music will be added in later modules and tested individually.

## Local development

Requires Node.js 20 or newer.

```bash
npm install
DISCORD_TOKEN=your_token npm start
```
