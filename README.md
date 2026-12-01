# NOTKING__ Discord Bot

Node.js + discord.js v14 bot with purple/black embeds and an interactive Discord setup dashboard.

## FadeHost deployment
Keep `DISCORD_TOKEN` in FadeHost environment variables. Optional: `GUILD_ID` for fast command updates, `BOT_BRAND` (defaults to `NOTKING__`), and `WELCOME_BANNER_URL`. Never put your real bot token in GitHub or chat.

After a GitHub update, press **Redeploy (pull latest)** on FadeHost. On the free plan a push does not automatically deploy. Keep start command as `npm start`.

## Configure inside Discord
Run `/setup` as a member with Manage Server permission. Use the dropdowns to choose:
- Welcome channel
- Goodbye channel
- Staff application inbox
- Ticket transcript log channel
- Ticket category
- Staff role
- Auto-role for new members

Selections are saved in `data/config.json` on the host. The bot needs access to the selected channels/category/roles. Give it Manage Channels, View Channels, Send Messages, Embed Links, Read Message History, and Manage Roles if using auto-role. Place the bot's role above the auto-role target.

## Commands
- `/setup` — interactive server settings dashboard.
- `/ticketpanel` — post General Support, Bug Report, Report a Player buttons.
- `/applicationpanel` — post the five-question staff application form.
- `/changelog title details` — post a purple update embed.
- `/ping`, `/help`, `/serverinfo`, `/userinfo`, `/avatar`, `/embed`, `/announce`, `/dm`, `/kick`, `/ban`, `/timeout`, `/clear`.

Ticket channels are private to the opener, bot and configured staff role. Staff can claim; opener or staff can close. If a transcript channel is selected, the latest 100 messages are copied before deletion. Applications are sent to the selected application channel with staff-only Accept/Reject buttons.

This is a feature release, not the complete original wishlist. Leveling, giveaways, invite tracking, YouTube alerts, sticky messages, auto-replies, Minecraft status and music remain future modules. Free hosting has limits; uninterrupted 24/7 uptime and resource-heavy music cannot be guaranteed.
