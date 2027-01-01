# NOTKING Discord Bot

NOTKING is a multi-purpose Discord bot built with Node.js and discord.js. It brings server setup, moderation, support tickets, staff applications, music, community tools and optional AI features into one bot.

## Getting started

- Node.js **22.12 or newer** is required.
- Install dependencies with `npm install`.
- Start the bot with `npm start`.
- Run the test suite with `npm test`.

Keep `DISCORD_TOKEN` and all other credentials in your hosting provider's environment variables. Never commit tokens, passwords or API keys to this repository.

## Hosting on FadeHost

Set the start command to `npm start` and use Node.js 22.12 or newer. After changes are pushed to GitHub, use **Redeploy (pull latest)** in FadeHost. A normal restart does not download new source code.

The bot also exposes a `/health` endpoint when the host provides a `PORT` or `SERVER_PORT` environment variable.

## Set up a server

1. Invite NOTKING with the permissions needed for the features you plan to use.
2. Run `/setup` as a server owner or member with Manage Server.
3. Choose the roles and channels for logs, moderation, tickets and welcome messages.
4. Use `/application` to configure staff application forms and review permissions.
5. Check each feature's permissions before publishing its panels.

The bot needs access to the channels it uses. For role assignment, place the NOTKING role above the roles it should grant.

## Main features

- **Server tools:** interactive setup, server information, welcome messages, member counters and audit logs.
- **Moderation:** staff commands, warnings, AutoMod and configurable protection.
- **Support:** ticket panels, private ticket channels, transcripts and staff controls.
- **Applications:** configurable forms, reviewer roles, submission notifications, decisions and application discussion tickets.
- **Community:** leveling, giveaways, polls, suggestions, invite tracking, sticky messages and automatic responses/reactions.
- **Music and games:** music queues, playlists, favorites and interactive games.
- **Minecraft:** server status checks and optional activity monitoring.
- **Optional AI:** server chat assistant and a separate voice assistant, when the required service credentials are configured.

Some integrations depend on third-party services and hosting resources. Their availability can vary; 24/7 uptime and uninterrupted music playback cannot be guaranteed on a free host.

**Voice AI privacy:** When the optional voice assistant is connected, it processes speech through Google Gemini to transcribe and generate spoken replies. Tell members before enabling it and obtain their consent. Recognized speech is kept in the active in-memory conversation context and is not written into host logs.

## Useful commands

- `/help` — browse the command list.
- `/setup` — open the server configuration dashboard.
- `/serverinfo` — view server details.
- `/application` — configure staff applications.
- `/ticketpanel` — publish the support ticket panel.
- `/mcstatus` — check a Minecraft Java server.

Other commands are grouped by feature in `/help`. Some commands require server permissions or additional environment variables.

## Message Content Intent

Enable **Message Content Intent** in the Discord Developer Portal only if you use features that need to read message text, such as leveling, auto-responses, sticky messages, auto-reactions or message-content logging.

## Data and backups

Server settings are stored in `data/config.json`; bot state is stored in `data/state.json`. Keep the host's data directory persistent and back it up before replacing files or changing hosting providers.

## Contributing and troubleshooting

Run `npm test` before submitting code changes. If a feature is unavailable, check the FadeHost logs, required Discord permissions, environment variables and the relevant channel or role configuration. A successful syntax check does not replace testing the feature in Discord.
