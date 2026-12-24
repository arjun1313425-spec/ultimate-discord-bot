# NOTKING__ Discord Bot

Node.js + discord.js v14 bot with purple/black embeds and an interactive Discord setup dashboard.

## FadeHost deployment
Keep `DISCORD_TOKEN` in FadeHost environment variables. The project requires Node.js 22.12 or newer. Optional integrations and service settings are listed in `.env.example`; configure only the services you actually use. Never put real tokens, passwords, or API keys in GitHub or chat.

After a GitHub update, press **Redeploy (pull latest)** on FadeHost. On the free plan a push does not automatically deploy. Keep start command as `npm start`.

## Configure inside Discord
Run `/setup` as a member with Manage Server permission. Use the dropdowns to choose:
- Welcome channel
- Goodbye channel
- Ticket transcript log channel
- Ticket category
- Staff role
- Auto-role for new members

Selections are saved in `data/config.json` on the host. Configure staff application forms separately with `/application`; each application type stores its own panel channel, log channel, questions and ticket-access roles. The bot needs access to the selected channels/category/roles. Give it Manage Channels, View Channels, Send Messages, Embed Links, Read Message History, and Manage Roles if using auto-role. Place the bot's role above the auto-role target.

## Owner/staff text shortcuts\nEnable the **Message Content Intent** in the Discord Developer Portal (Bot → Privileged Gateway Intents). Then the server owner, administrators, or configured Staff role can use `!setup`, `!help`, `!ping`, `!ticketpanel`, `!announce <message>`, and `!clear <1-100>` without slash commands. The `!` prefix prevents normal chat from accidentally triggering commands.\n\n## Commands
- `/setup` — public interactive server settings dashboard; only the server owner, administrators, or configured staff can change its selections.
- `/botprofile name value:<name>`, `/botprofile avatar url:<https-url>`, `/botprofile banner url:<https-url>` — update the bot account profile. Only the server owner can run these. Images must be HTTPS PNG/JPG/WEBP/GIF files under 8 MB. Discord may apply its own username/profile restrictions.
- `/replymode mode:public|private` — choose the default visibility of command replies for this server (defaults to private).
- `/ticketpanel` — post the current ticket category buttons (default: General Support, Bug Report, Report a Player).
- `/ticketcategory action:add name:<name> emoji:<optional>` — add a category; `/ticketcategory action:remove name:<name>` removes one. Up to five categories can appear on the panel; run `/ticketpanel` again to publish changes.
- `/ticketadd member:<user>` and `/ticketremove member:<user>` — staff-only commands used inside a ticket to grant/revoke access.
- `/application` — open the private application setup dashboard. Create multiple application types, configure titles/descriptions/questions, choose button or dropdown panels, set panel/log channels, configure ticket access roles, view stats, enable/disable types, and publish panels.
- `/changelog title details` — post a purple update embed.
- `/ping`, `/help`, `/serverinfo`, `/userinfo`, `/avatar`, `/embed`, `/announce`, `/dm`, `/kick`, `/ban`, `/timeout`, `/clear`.

Ticket channels are private to the opener, bot and configured staff role. Only the configured Staff role (or a server Administrator) can claim or close tickets. Claim/close actions identify the staff member with a real Discord mention. The opening greeting also mentions the ticket owner. Staff can use `/ticketadd` and `/ticketremove` inside a ticket to manage additional participants. If an audit-log channel is selected, up to the latest 500 messages are exported to a transcript before a ticket is deleted. The configurable `/application` system supports up to 25 types per server and up to 20 questions per type (submitted in pages of five). Each type has its own panel and log channel, review actions (accept/decline with or without a reason), optional accepted-role assignment, statistics, and application discussion tickets. Application-ticket visibility, staff actions and role mentions are limited to the roles selected for that application type, plus the applicant and bot. Application tickets do not include controls for adding arbitrary members. Discord server owners and members with the Administrator permission can always bypass channel overwrites. Clear the role selection to make the ticket visible only to the applicant and bot (apart from those Discord-level administrators).

The bot also includes leveling, giveaways, invite tracking, YouTube upload/live notifications, sticky messages, auto-responses, auto-reactions, Minecraft server status and monitoring, music, games, moderation, audit logs, AutoMod, and optional AI chat/voice integrations. Some integrations require their own external service credentials; see `.env.example`. Free hosting has resource and uptime limits, so uninterrupted 24/7 availability and resource-heavy music cannot be guaranteed.


## Community, security and utility features

- `/autoresponse action:add trigger:<phrase> response:<text>` and `action:remove` manage exact-match automatic replies.
- `/setlog type:<type> channel:<channel>` sets deleted, edited, member, role, or combined logs. The public `/setup` panel also has a Logs page with channel selectors.
- `/security enabled:<true|false> days:<0-365>` enables anti-new-account protection. Accounts younger than the selected age are kicked.
- `/welcomeconfig channel:<channel> message:<text>` sets a welcome template. Supported placeholders: `{user}`, `{server}`, `{count}`.
- `/autolevel channel:<channel>` sets level-up announcements. Members earn XP from chat with a per-minute cooldown.
- `/sticky action:set message:<text>` or `action:remove` manages the current channel sticky.
- `/autoreact action:add trigger:<phrase> emoji:<emoji>` or `action:remove` manages automatic reactions.
- `/poll question:<text> option1:<text> option2:<text>` creates a reaction poll (up to five options).
- `/mcstatus host:<address> port:<optional>` checks a Minecraft Java server.
- `/invites member:<optional user>` shows tracked invite uses. The bot needs the **Manage Server** permission to fetch invite usage reliably.

Enable **Message Content Intent** in the Discord Developer Portal for auto-responses, sticky messages, auto-reactions, leveling, and message-content logs. For deleted-message logging, Discord only provides content when the deleted message was cached before deletion. Give the bot View Channel, Read Message History, Send Messages, Manage Messages (for sticky/clear), Manage Roles where needed, and Manage Server for invite tracking. 


## Premium upgrade

- Premium-styled command center, setup dashboard, ticket panel and application panel.
- Per-server \`/brandemoji emoji:<emoji>\` setting. Animated custom emoji syntax such as \`<a:emoji_name:123456789012345678>\` is supported when the bot has permission to use that emoji; use a Unicode emoji as a fallback.
- \`/slowmode seconds:<0-21600>\` changes the current channel slowmode; 0 disables it.
- \`/warn member reason\` records a warning case and attempts to DM the member.
- \`/warnings member\` shows the latest warning cases and total count.
- \`/unwarn member case\` removes a warning by case ID.
- \`/suggest idea\` posts a community suggestion with 👍 and 👎 reactions.

Warning records are stored in \`data/state.json\`. Keep the FadeHost data directory persistent and back it up before replacing or clearing host files. The new commands still enforce staff or Discord permission checks at runtime.

## Discord update announcements

Pushes to `main` trigger the **NOTKING Discord Update Announcements** GitHub Actions workflow. When the `DISCORD_UPDATES_WEBHOOK` repository secret is configured, the workflow posts a friendly summary to the selected NOTKING announcements channel. This documentation change also serves as a test of the announcement workflow.
