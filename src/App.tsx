import { useEffect, useMemo, useRef, useState } from "react";
import { allGames, removeGame, saveGame, storageEstimate } from "./db";
import type { Game } from "./db";
import { Gamepad2, Search, Plus, LayoutGrid, Heart, Clock3, Settings, HardDrive, Trash2, Play, X, Upload, FolderOpen, ShieldCheck, Download, MonitorDown } from "lucide-react";

const fmt = (n:number) => n < 1024*1024 ? `${(n/1024).toFixed(0)} KB` : `${(n/1024/1024).toFixed(1)} MB`;
const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & {standalone?:boolean}).standalone === true;
type Tab = "library" | "favorites" | "recent" | "storage" | "settings";
export default function App() {
  const [games,setGames] = useState<Game[]>([]);
  const [tab,setTab] = useState<Tab>("library");
  const [query,setQuery] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [player,setPlayer] = useState<Game|null>(null);
  const [used,setUsed] = useState<number|null>(null);
  const [installHint,setInstallHint] = useState(!localStorage.getItem("playroom-install-dismissed") && !standalone);
  const [sort,setSort] = useState("recent");
  const fileRef = useRef<HTMLInputElement>(null);
  const [lang,setLang] = useState(localStorage.getItem("playroom-lang") || "de");
  const [motion,setMotion] = useState(localStorage.getItem("playroom-motion") !== "off");
  const [controller,setController] = useState(false);

  async function refresh() {
    try { setGames(await allGames()); const e = await storageEstimate(); setUsed(e?.usage ?? null); }
    catch { setMessage("Lokaler Speicher ist nicht verfügbar. Bitte Safari-Einstellungen prüfen."); }
  }
  useEffect(()=>{ void refresh(); const onPad=()=>setController(navigator.getGamepads().some(Boolean)); window.addEventListener("gamepadconnected",onPad); window.addEventListener("gamepaddisconnected",onPad); return ()=>{window.removeEventListener("gamepadconnected",onPad);window.removeEventListener("gamepaddisconnected",onPad)}; },[]);
  const total = games.reduce((n,g)=>n+g.size,0);
  const visible = useMemo(()=>{
    let list = games.filter(g => g.name.toLowerCase().includes(query.toLowerCase()));
    if(tab==="favorites") list=list.filter(g=>g.favorite);
    if(tab==="recent") list=list.filter(g=>g.lastPlayed).sort((a,b)=>(b.lastPlayed||0)-(a.lastPlayed||0));
    if(sort==="name") list.sort((a,b)=>a.name.localeCompare(b.name));
    if(sort==="size") list.sort((a,b)=>b.size-a.size);
    if(sort==="old") list.sort((a,b)=>a.addedAt-b.addedAt);
    return list;
  },[games,query,tab,sort]);

  async function importFile(file?:File) {
    if(!file) return;
    const ext=file.name.split(".").pop()?.toLowerCase();
    if(ext!=="html" && ext!=="htm") { setMessage("Dieses Format wird derzeit nicht importiert. Unterstützt werden einzelne, selbstständige HTML-Dateien (.html/.htm). ZIP/RAR/7Z, EXE und einzelne WASM-Dateien werden nicht entpackt oder gestartet."); return; }
    if(file.size > 200*1024*1024) { setMessage("Datei über 200 MB: Import vorsorglich blockiert, um iPad-Speicherprobleme zu vermeiden."); return; }
    setBusy(true); setMessage("Import läuft …");
    try {
      const bytes = await file.slice(0, Math.min(file.size, 1024*1024)).arrayBuffer();
      const head = new TextDecoder().decode(bytes).toLowerCase();
      if(!head.includes("<!doctype html") && !head.includes("<html")) throw new Error("Die Datei sieht nicht wie ein HTML-Dokument aus.");
      const duplicate = games.some(g=>g.name===file.name && g.size===file.size);
      if(duplicate) throw new Error("Dieses Spiel scheint bereits importiert zu sein.");
      const game:Game={id:crypto.randomUUID(),name:file.name.replace(/\.(html?|HTML?)$/,""),size:file.size,addedAt:Date.now(),favorite:false,category:"Nicht kategorisiert",notes:"",blob:file,type:"html"};
      await saveGame(game); await refresh(); setMessage(`„${game.name}“ wurde lokal importiert.`);
    } catch(e) { setMessage(e instanceof Error?e.message:"Import fehlgeschlagen."); }
    finally { setBusy(false); if(fileRef.current) fileRef.current.value=""; }
  }
  async function toggleFavorite(g:Game) { await saveGame({...g,favorite:!g.favorite}); await refresh(); }
  async function launch(g:Game) {
    const updated={...g,lastPlayed:Date.now()}; await saveGame(updated); await refresh(); setPlayer(updated);
  }
  async function exportLibrary() {
    const data=games.map(({blob,...g})=>g);
    const blob=new Blob([JSON.stringify({version:1,exportedAt:new Date().toISOString(),games:data},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob); const a=document.createElement("a");a.href=url;a.download="playroom-library.json";a.click();URL.revokeObjectURL(url);
  }
  async function deleteGame(g:Game) { if(!confirm(`„${g.name}“ und die lokal gespeicherte Datei löschen?`))return; await removeGame(g.id); await refresh(); }
  const nav=[["library",LayoutGrid,"Bibliothek"],["favorites",Heart,"Favoriten"],["recent",Clock3,"Zuletzt gespielt"],["storage",HardDrive,"Speicher"],["settings",Settings,"Einstellungen"]] as const;
  return <div className={`app ${motion?"":"no-motion"}`}>
    <header className="topbar"><div className="brand"><div className="brand-icon"><Gamepad2 size={22}/></div><span>PLAY<span className="accent">ROOM</span></span></div><div className="top-right"><span className="local-pill"><i/> LOKAL & PRIVAT</span><button className="avatar" aria-label="Profil">P</button></div></header>
    <div className="layout">
      <aside className="sidebar"><div className="side-label">MENÜ</div>{nav.map(([id,Icon,label])=><button key={id} className={`nav-item ${tab===id?"active":""}`} onClick={()=>setTab(id)}><Icon size={18}/><span>{label}</span>{id==="library"&&<b>{games.length}</b>}</button>)}<div className="side-bottom"><div className="storage-mini"><div className="storage-title"><HardDrive size={14}/> Lokaler Speicher</div><div className="storage-value">{fmt(total)}</div><div className="meter"><i style={{width:`${used?Math.min(100,total/used*100):0}%`}}/></div><small>Von PLAYROOM belegt</small></div><div className="safe-note"><ShieldCheck size={15}/> Deine Dateien bleiben auf diesem Gerät.</div></div></aside>
      <main className="main">
        <section className="hero"><div><div className="eyebrow">DEINE SPIELE. DEIN SPACE.</div><h1>{tab==="library"?"Deine Bibliothek":nav.find(n=>n[0]===tab)?.[2]}</h1><p>Deine Sammlung, sicher an einem Ort.</p></div><button className="primary" onClick={()=>fileRef.current?.click()} disabled={busy}><Plus size={18}/>{busy?"Importiert …":"Spiel importieren"}</button><input ref={fileRef} hidden type="file" accept=".html,.htm,text/html" onChange={e=>void importFile(e.target.files?.[0])}/></section>
        {message&&<div className="notice" role="status">{message}<button onClick={()=>setMessage("")} aria-label="Meldung schließen"><X size={16}/></button></div>}
        {tab==="storage"?<section className="panel"><h2>Speicherübersicht</h2><div className="stats"><div><small>Spiele</small><strong>{games.length}</strong></div><div><small>Bibliothek</small><strong>{fmt(total)}</strong></div><div><small>Browser-Speicher genutzt (Schätzung)</small><strong>{used===null?"Nicht verfügbar":fmt(used)}</strong></div></div><p className="muted">Die Browser-Schätzung umfasst möglicherweise auch andere Website-Daten. iPadOS kann Website-Daten bei Speicherdruck entfernen.</p>{games.map(g=><div className="storage-row" key={g.id}><span>{g.name}</span><b>{fmt(g.size)}</b><button className="icon-btn danger" onClick={()=>void deleteGame(g)} aria-label={`${g.name} löschen`}><Trash2 size={16}/></button></div>)}</section>
        :tab==="settings"?<section className="panel settings"><h2>Einstellungen</h2><div className="setting-row"><div><b>Animationen</b><small>Bewegungen in der Oberfläche</small></div><input type="checkbox" checked={motion} onChange={e=>{setMotion(e.target.checked);localStorage.setItem("playroom-motion",e.target.checked?"on":"off")}}/></div><div className="setting-row"><div><b>Sprache</b><small>Oberflächensprache (Grundgerüst)</small></div><select value={lang} onChange={e=>{setLang(e.target.value);localStorage.setItem("playroom-lang",e.target.value)}}><option value="de">Deutsch</option><option value="en">English (teilweise)</option></select></div><div className="setting-row"><div><b>Controller</b><small>{controller?"Controller erkannt":"Gamepad API – bei Verbindung aktualisiert"}</small></div><span className="tag">{controller?"VERBUNDEN":"NICHT ERKANNT"}</span></div><div className="setting-row"><div><b>Bibliothek exportieren</b><small>Exportiert die Liste ohne Spieldateien</small></div><button className="secondary" onClick={()=>void exportLibrary()}><Download size={16}/> Export</button></div><div className="setting-row"><div><b>Installation auf iPad</b><small>Safari → Teilen → Zum Home-Bildschirm</small></div><button className="secondary" onClick={()=>setInstallHint(true)}><MonitorDown size={16}/> Anleitung</button></div><p className="muted">Backups der eigentlichen HTML-Dateien sind in diesem Export nicht enthalten. Die Browserdaten können unabhängig davon von iPadOS entfernt werden.</p></section>
        :<><div className="stats"><div className="stat-card"><span>SPIELE GESAMT</span><strong>{games.length}</strong><Gamepad2/></div><div className="stat-card"><span>SPEICHER BELEGT</span><strong>{fmt(total)}</strong><HardDrive/></div><div className="stat-card"><span>FAVORITEN</span><strong>{games.filter(g=>g.favorite).length}</strong><Heart/></div></div>
        <div className="toolbar"><div className="search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Spiele durchsuchen …"/></div><select value={sort} onChange={e=>setSort(e.target.value)}><option value="recent">Neueste zuerst</option><option value="name">Alphabetisch</option><option value="size">Größte zuerst</option><option value="old">Älteste zuerst</option></select></div>
        <div className="section-head"><div><h2>{tab==="favorites"?"Deine Favoriten":tab==="recent"?"Kürzlich gespielt":"Alle Spiele"}</h2><small>{visible.length} {visible.length===1?"Spiel":"Spiele"} in deiner Sammlung</small></div><button className="text-button" onClick={()=>fileRef.current?.click()}><Upload size={15}/> Importieren</button></div>
        {visible.length===0?<div className="empty"><div className="empty-icon"><FolderOpen size={28}/></div><h3>{query?"Keine Treffer gefunden":"Deine Bibliothek wartet auf dich"}</h3><p>{query?"Passe deinen Suchbegriff an.":"Importiere eine eigenständige HTML-Spiel-Datei, um loszulegen."}</p><button className="primary" onClick={()=>fileRef.current?.click()}><Plus size={17}/> Erstes Spiel importieren</button></div>
        :<div className="game-grid">{visible.map((g,i)=><article className="game-card" key={g.id}><div className={`cover cover-${i%5}`}><div className="cover-mark"><Gamepad2 size={34}/></div><span className="compat"><i/> HTML5</span><button className={`favorite ${g.favorite?"selected":""}`} onClick={()=>void toggleFavorite(g)} aria-label="Favorit umschalten"><Heart size={17} fill={g.favorite?"currentColor":"none"}/></button></div><div className="game-info"><h3 title={g.name}>{g.name}</h3><div className="game-meta"><span>{fmt(g.size)}</span><span>{new Date(g.addedAt).toLocaleDateString("de-DE")}</span></div><div className="game-actions"><button className="play-btn" onClick={()=>void launch(g)}><Play size={15} fill="currentColor"/> Spielen</button><button className="icon-btn" onClick={()=>void deleteGame(g)} aria-label="Spiel löschen"><Trash2 size={16}/></button></div></div></article>)}</div>}</>}
      </main>
    </div>
    {installHint&&<div className="modal-backdrop"><div className="modal"><button className="modal-close" onClick={()=>{setInstallHint(false);localStorage.setItem("playroom-install-dismissed","1")}}><X/></button><div className="modal-icon"><MonitorDown size={26}/></div><div className="eyebrow">OPTIMALES ERLEBNIS</div><h2>WELCOME TO YOUR GAME LAUNCHER</h2><p>Für das beste Spielerlebnis füge diesen Launcher zu deinem iPad-Home-Bildschirm hinzu.</p><div className="steps"><div><b>1</b><span>Tippe in Safari auf den <strong>Teilen-Button</strong> <span className="share-symbol">↑</span></span></div><div><b>2</b><span>Wähle <strong>„Zum Home-Bildschirm“</strong>.</span></div><div><b>3</b><span>Tippe auf <strong>„Hinzufügen“</strong>.</span></div></div><button className="primary full" onClick={()=>{setInstallHint(false);localStorage.setItem("playroom-install-dismissed","1")}}>Alles klar</button><small className="muted">Die Website kann die Installation nicht selbst auslösen. Du kannst diese Anleitung später in den Einstellungen erneut öffnen.</small></div></div>}
    {player&&<div className="player"><div className="player-bar"><b><Gamepad2 size={18}/> {player.name}</b><button className="secondary" onClick={()=>setPlayer(null)}><X size={16}/> Zurück zum Launcher</button></div><iframe title={player.name} src={URL.createObjectURL(player.blob)} sandbox="allow-scripts allow-forms allow-pointer-lock" allow="fullscreen; gamepad" referrerPolicy="no-referrer"/><div className="player-foot">Isolierter HTML-Player · Netzwerkzugriffe der importierten Seite können durch den Browser weiterhin möglich sein.</div></div>}
    <footer>PLAYROOM <span>•</span> Lokale Bibliothek <span>•</span> iPadOS optimiert</footer>
  </div>;
}
