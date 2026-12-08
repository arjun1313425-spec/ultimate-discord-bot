"use strict";
function createMinecraftPanel({EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,mcStatusText,fetchMcStatus}) {
  function mcPanelPayload(host,port,result){
    const s=mcStatusText(result),address=host+(port===25565?"":":"+port);
    const serverName=(s.motd.split(/\r?\n/)[0]||"").trim().slice(0,180)||host;
    const iconUrl="https://api.mcstatus.io/v2/icon/"+encodeURIComponent(address);
    const online=s.online;
    const playerLine=online?String(s.playersOnline)+" / "+String(s.playersMax):"0 / "+String(s.playersMax);
    const description=[
      (online?"🟢 **ONLINE**":"🔴 **OFFLINE**")+"  •  ⚡ **"+(online?s.ping+" ms":"—")+"**",
      "👥 **Players:** "+playerLine,
      "",
      "**Server address**",
      String.fromCharCode(96)+address+String.fromCharCode(96)
    ].join("\n");
    const embed=new EmbedBuilder()
      .setColor(online?0x35D07F:0xE05252)
      .setTitle("⛏️ "+serverName)
      .setDescription(description)
      .setThumbnail(iconUrl)
      .addFields(
        {name:"🎮 Minecraft Version",value:String(s.version||"Unknown").slice(0,200),inline:true},
        {name:"⚙️ Server Software",value:String(s.software||"Unknown").slice(0,200),inline:true},
        {name:"📡 MOTD",value:String(s.motd||"No server description provided.").slice(0,1000),inline:false}
      )
      .setFooter({text:"NOTKING • Live Minecraft Server Status"})
      .setTimestamp();
    const row=new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("mc:refresh").setLabel("Refresh").setEmoji("🔄").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("mc:copy").setLabel("Copy IP").setEmoji("🔗").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("mc:players").setLabel("Players").setEmoji("👥").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("mc:stats").setLabel("Stats").setEmoji("📊").setStyle(ButtonStyle.Secondary)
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
