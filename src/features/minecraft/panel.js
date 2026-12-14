"use strict";
function createMinecraftPanel({EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,mcStatusText,fetchMcStatus,state,saveState}) {
  function recordStats(entry,result){
    if(!state)return;
    const status=mcStatusText(result),now=Date.now(),key=String(entry.host).toLowerCase()+":"+entry.port;
    state.mcServerStats ||= {};
    const history=state.mcServerStats[key]||{samples:[],onlineSince:null,peakPlayers:0};
    history.samples=Array.isArray(history.samples)?history.samples:[];
    const last=history.samples[history.samples.length-1];
    if(!last||now-last.at>=55000){
      history.samples.push({at:now,players:status.online?Math.max(0,status.playersOnline):0});
      const cutoff=now-30*24*60*60*1000;
      history.samples=history.samples.filter(sample=>Number.isFinite(sample.at)&&sample.at>=cutoff&&sample.at<=now);
    }
    if(status.online){
      if(!history.onlineSince||(last&&now-last.at>90000))history.onlineSince=now;
      history.peakPlayers=Math.max(Number(history.peakPlayers)||0,Math.max(0,status.playersOnline));
    }else history.onlineSince=null;
    history.lastChecked=now;
    state.mcServerStats[key]=history;
    if(saveState)saveState();
  }
  function mcPanelPayload(host,port,result,design={}){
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
      .setColor(/^[0-9a-f]{6}$/i.test(String(design.color||"").replace(/^#/,""))?parseInt(String(design.color).replace(/^#/,""),16):(online?0x35D07F:0xE05252))
      .setTitle(String(design.title||("⛏️ "+serverName)).slice(0,256))
      .setDescription(String(design.description||[
        statusLine+"  ·  "+(online?"⚡ **"+s.ping+" ms**":"Connection unavailable"),
        "",
        "**PLAYERS ONLINE**",
        "`"+playerBar+"`",
        "**"+playerValue+"**",
        "",
        "**SERVER ADDRESS**",
        "`"+address+"`"
      ].join("\n")).slice(0,4000))
      .setThumbnail(iconUrl)
      ;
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
    recordStats(entry,result);
    await message.edit(mcPanelPayload(entry.host,entry.port,result));
    return result;
  }
  return {mcPanelPayload,updateMcPanel};
}
module.exports = { createMinecraftPanel };
