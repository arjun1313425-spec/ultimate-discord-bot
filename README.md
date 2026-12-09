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

## Owner/staff text shortcuts\nEnable the **Message Content Intent** in the Discord Developer Portal (Bot → Privileged Gateway Intents). Then the server owner, administrators, or configured Staff role can use `!setup`, `!help`, `!ping`, `!ticketpanel`, `!applicationpanel`, `!announce <message>`, and `!clear <1-100>` without slash commands. The `!` prefix prevents normal chat from accidentally triggering commands.\n\n## Commands
- `/setup` — public interactive server settings dashboard; only the server owner, administrators, or configured staff can change its selections.
- `/botprofile name value:<name>`, `/botprofile avatar url:<https-url>`, `/botprofile banner url:<https-url>` — update the bot account profile. Only the server owner can run these. Images must be HTTPS PNG/JPG/WEBP/GIF files under 8 MB. Discord may apply its own username/profile restrictions.
- `/replymode mode:public|private` — choose the default visibility of command replies for this server (defaults to private).
- `/ticketpanel` — post the current ticket category buttons (default: General Support, Bug Report, Report a Player).
- `/ticketcategory action:add name:<name> emoji:<optional>` — add a category; `/ticketcategory action:remove name:<name>` removes one. Up to five categories can appear on the panel; run `/ticketpanel` again to publish changes.
- `/ticketadd member:<user>` and `/ticketremove member:<user>` — staff-only commands used inside a ticket to grant/revoke access.
- `/applicationpanel` — post the five-question staff application form.
- `/changelog title details` — post a purple update embed.
- `/ping`, `/help`, `/serverinfo`, `/userinfo`, `/avatar`, `/embed`, `/announce`, `/dm`, `/kick`, `/ban`, `/timeout`, `/clear`.

Ticket channels are private to the opener, bot and configured staff role. Only the configured Staff role (or a server Administrator) can claim or close tickets. Claim/close actions identify the staff member with a real Discord mention. The opening greeting also mentions the ticket owner. Staff can use `/ticketadd` and `/ticketremove` inside a ticket to manage additional participants. If a transcript channel is selected, the latest 100 messages are copied before deletion. Applications are sent to the selected application channel with staff-only Accept/Reject buttons.

This is a feature release, not the complete original wishlist. Leveling, giveaways, invite tracking, YouTube alerts, sticky messages, auto-replies, Minecraft status and music remain future modules. Free hosting has limits; uninterrupted 24/7 uptime and resource-heavy music cannot be guaranteed.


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
