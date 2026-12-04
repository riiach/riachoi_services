"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./guestbook.module.css";

const tools = [["pencil", "✎"], ["sticker", "✦"], ["tape", "▰"], ["note", "▤"]];
const storageKey = "studio-guestbook-v1";

export default function Guestbook() {
  const [entries, setEntries] = useState([]);
  const [name, setName] = useState("User1");
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tool, setTool] = useState(null);
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [fresh, setFresh] = useState(new Set());
  const [editing, setEditing] = useState(false);
  const dialog = useRef(null);
  const stroke = useRef(null);
  const revealed = useRef(false);
  const expand = useRef(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(saved?.entries)) setEntries(saved.entries);
      if (typeof saved?.name === "string") setName(saved.name);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey, JSON.stringify({entries, name})); } catch {}
  }, [entries, name, loaded]);

  useEffect(() => {
    if (expanded && !dialog.current.open) dialog.current.showModal();
  }, [expanded]);

  function select(id) {
    setSelected(id);
    setEditing(false);
  }

  function add(entry) {
    const id = crypto.randomUUID();
    setEntries(current => [...current, {...entry, id}]);
    setFresh(current => new Set(current).add(id));
    select(revealed.current ? null : id);
    revealed.current = true;
  }

  function position(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const clamp = value => Math.min(100, Math.max(0, value));
    return [clamp((event.clientX - box.left) * 100 / box.width), clamp((event.clientY - box.top) * 100 / box.height)];
  }

  function start(event) {
    if (!loaded || event.button !== 0 || event.target.closest("button, form")) return;
    select(null);
    if (!tool) return;
    const [x,y] = position(event);
    if (tool !== "pencil") {
      add({type:tool,x,y,text:""});
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    stroke.current = {type:"pencil", x, y, points:[[x,y],[x + .05,y]]};
    setDraft(stroke.current);
  }

  function move(event) {
    if (!stroke.current) return;
    stroke.current.points.push(position(event));
    setDraft({...stroke.current});
  }

  function finish(event) {
    if (stroke.current && event.type === "pointerup") add(stroke.current);
    stroke.current = null;
    setDraft(null);
  }

  function renderStroke(entry) {
    return <polyline points={entry.points.map(point => point.join(",")).join(" ")} vectorEffect="non-scaling-stroke" />;
  }

  function board() {
    const active = entries.find(entry => entry.id === selected);
    return <div className={styles.board} data-expanded={expanded}>
      <div className={styles.surface} data-tool={tool} onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} aria-label="Guestbook canvas">
        <svg className={styles.drawing} viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="Pencil drawings">
          {entries.filter(entry => entry.type === "pencil").map(entry =>
            <g key={entry.id} role="button" tabIndex={0} aria-label="Show drawing author"
              onPointerDown={event => event.stopPropagation()} onClick={() => select(entry.id)}
              onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(entry.id); } }}>
              {renderStroke(entry)}
            </g>)}
          {draft && renderStroke(draft)}
        </svg>
        {entries.filter(entry => entry.type !== "pencil").map(entry =>
          <button type="button" key={entry.id} className={styles.mark} data-kind={entry.type}
            data-fresh={fresh.has(entry.id)} style={{left:entry.x + "%",top:entry.y + "%"}}
            aria-label={entry.type === "note" ? entry.text || "Guestbook note" : "Show " + entry.type + " author"}
            onClick={() => select(entry.id)}>
            <span>{entry.type === "sticker" ? "✦" : entry.text}</span>
          </button>)}
        {active && <form className={styles.bubble} style={{left:Math.min(79,Math.max(21,active.x))+"%",top:Math.max(active.type === "note" ? 33 : 18,active.y)+"%"}}
          onSubmit={event => { event.preventDefault(); setEditing(false); }}>
          {editing ? <input aria-label="Display name" maxLength={24} defaultValue={name} autoFocus
            onBlur={event => { setName(event.target.value.trim() || "User1"); setEditing(false); }}
            onKeyDown={event => { if (event.key === "Enter") event.currentTarget.blur(); }} />
            : <div className={styles.author}><span>{name}</span><button type="button" aria-label="Edit display name" onClick={() => setEditing(true)}>✎</button></div>}
          {active.type === "note" && <textarea aria-label="Guestbook note" placeholder="Leave a note…" maxLength={120}
            value={active.text} onChange={event => {
              const text = event.target.value;
              setEntries(current => current.map(entry => entry.id === active.id ? {...entry,text} : entry));
            }} />}
        </form>}
      </div>
      <button type="button" className={styles.expand} ref={expanded ? null : expand}
        aria-label={expanded ? "Close expanded guestbook" : "Expand guestbook"}
        onClick={() => expanded ? dialog.current.close() : setExpanded(true)}>{expanded ? "×" : "⛶"}</button>
      <div className={styles.toolbar} role="group" aria-label="Guestbook tools">
        {tools.map(([value,icon]) => <button key={value} type="button" title={value} aria-label={value}
          aria-pressed={tool === value} onClick={() => { setTool(tool === value ? null : value); select(null); }}>{icon}</button>)}
      </div>
    </div>;
  }

  return <>
    {expanded ? <div className={styles.placeholder} /> : board()}
    <dialog ref={dialog} className={styles.dialog} aria-label="Expanded guestbook"
      onClose={() => { setExpanded(false); setTool(null); select(null); requestAnimationFrame(() => expand.current?.focus()); }}>
      {expanded && board()}
    </dialog>
  </>;
}
