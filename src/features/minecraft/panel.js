"use strict";
function createMinecraftPanel({EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,mcStatusText,fetchMcStatus}) {
  function mcPanelPayload(host,port,result){
    const s=mcStatusText(result),address=host+(port===25565?"":":"+port),online=s.online;
    const cleanMotd=String(s.motd||"").replace(/§[0-9A-FK-OR]/gi,"").replace(/\s+/g," ").trim();
    const serverName=cleanMotd.split(/\r?\n/)[0]?.slice(0,120)||host;
    const iconUrl="https://api.mcstatus.io/v2/icon/"+encodeURIComponent(address);
    const count=Math.max(0,s.playersOnline),max=Math.max(0,s.playersMax);
    const ratio=max>0?Math.min(1,count/max):0;
    const filled=Math.round(ratio*12),playerBar="▰".repeat(filled)+"▱".repeat(12-filled);
    const playerValue=online?count+" / "+(max||"—"):"0 / "+(max||"—");
    const statusLine=online?"🟢 **ONLINE**":"🔴 **OFFLINE**";
    const embed=new EmbedBuilder()
      .setColor(online?0x35D07F:0xE05252)
      .setAuthor({name:"MINECRAFT JAVA • LIVE SERVER STATUS",iconURL:"https://www.minecraft.net/content/dam/minecraftnet/games/minecraft/logos/Java.png"})
      .setTitle("⛏️ "+serverName)
      .setDescription([
        statusLine+"  ·  "+(online?"⚡ **"+s.ping+" ms**":"Connection unavailable"),
        "",
        "**PLAYERS ONLINE**",
        "`"+playerBar+"`",
        "**"+playerValue+"**",
        "",
        "**SERVER ADDRESS**",
        "`"+address+"`"
      ].join("\n"))
      .setThumbnail(iconUrl)
      .addFields(
        {name:"🎮 VERSION",value:"`"+String(s.version||"Unknown").slice(0,80)+"`",inline:true},
        {name:"⚙️ SOFTWARE",value:"`"+String(s.software||"Unknown").slice(0,80)+"`",inline:true},
        {name:"📡 SERVER MOTD",value:cleanMotd?cleanMotd.slice(0,900):"*No server description provided.*",inline:false}
      )
      .setFooter({text:"NOTKING • Status provided by mcstatus.io"})
      .setTimestamp();
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("mc:refresh").setLabel("Refresh").setEmoji("🔄").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("mc:copy").setLabel("Copy IP").setEmoji("📋").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("mc:players").setLabel("Players").setEmoji("👥").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("mc:stats").setLabel("More stats").setEmoji("📊").setStyle(ButtonStyle.Secondary)
    );
    return {embeds:[embed],components:[row]};
  }
  async function updateMcPanel(message,entry){
    const result=await fetchMcStatus(entry.host,entry.port);
    await message.edit(mcPanelPayload(entry.host,entry.port,result));
    return result;
  }
  return {mcPanelPayload,updateMcPanel};
}
module.exports = { createMinecraftPanel };
