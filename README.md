# NOTKING__ Discord Bot

Node.js + discord.js v14 bot with purple/black embeds.

## FadeHost deployment
Add the environment variables below, then press **Redeploy (pull latest)**. On the free plan a GitHub push does not automatically deploy. Keep start command as `npm start`. Never put your real bot token in GitHub or chat.

## Discord setup
Enable **Server Members Intent** in the Developer Portal. Invite the bot with `bot` and `applications.commands` scopes. It needs View Channels, Send Messages, Embed Links, Read Message History, Manage Channels, and any moderation permissions used. Enable Manage Roles and place the bot role above the auto-role target if using auto-role.

## Environment variables
- `DISCORD_TOKEN` — required; store only in FadeHost.
- `GUILD_ID` — optional test server ID for faster command updates.
- `BOT_BRAND` — embed branding; defaults to NOTKING__.
- `STAFF_ROLE_ID` — staff role allowed to claim tickets and review applications.
- `TICKET_CATEGORY_ID` — optional parent category for created tickets.
- `TICKET_LOG_CHANNEL_ID` — optional channel for ticket transcripts.
- `APPLICATION_CHANNEL_ID` — channel receiving staff applications.
- `WELCOME_CHANNEL_ID`, `GOODBYE_CHANNEL_ID` — welcome/goodbye channels.
- `AUTO_ROLE_ID` — optional role assigned to new members.
- `WELCOME_BANNER_URL` — optional direct image URL for welcome embed.

## Commands
- `/ticketpanel` — post General Support, Bug Report, Report a Player buttons.
- `/applicationpanel` — post the five-question staff application form.
- `/changelog title details` — post a purple update embed.
- Existing: `/ping`, `/help`, `/serverinfo`, `/userinfo`, `/avatar`, `/embed`, `/announce`, `/dm`, `/kick`, `/ban`, `/timeout`, `/clear`.

Ticket channels are private to the opener, bot and configured staff role. Staff can claim; opener or staff can close. If a transcript channel is configured, the latest 100 messages are copied before deletion. Applications are sent to the configured application channel with staff-only Accept/Reject buttons.

This is the first feature release, not the complete original wishlist. Leveling, giveaways, invite tracking, YouTube alerts, sticky messages, auto-replies, Minecraft status and music remain future modules. Free hosting has limits; uninterrupted 24/7 uptime and resource-heavy music cannot be guaranteed.
