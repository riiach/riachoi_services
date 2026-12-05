"use client";

import { createContext, useContext, useRef, useState } from "react";
import Image from "next/image";
import { enabledBrandSections } from "../../lib/brandSystem";
import "./brand-system.css";

const FontContext = createContext([]);
function fontRules(fonts) {
  const imports = [], faces = [];
  for (const font of fonts || []) {
    if (!/^[\p{L}\p{N} _-]+$/u.test(font.family || "")) continue;
    if (font.source === "google") {
      const weights = [...new Set((font.weights || []).filter(w => Number.isInteger(w) && w >= 100 && w <= 900))].sort((a,b)=>a-b);
      imports.push('@import url("https://fonts.googleapis.com/css2?family='+encodeURIComponent(font.family)+':wght@'+(weights.length ? weights.join(";") : "400")+'&display=swap");');
    } else if (font.source === "file" && /^https:\/\/cdn\.sanity\.io\/files\/[a-zA-Z0-9_./-]+\.(woff2|woff|ttf|otf)$/i.test(font.url || "")) {
      const weight = Number.isInteger(font.weight) && font.weight >= 1 && font.weight <= 1000 ? font.weight : 400;
      faces.push('@font-face{font-family:'+JSON.stringify(font.family)+';src:url("'+font.url+'");font-weight:'+weight+';font-display:swap;}');
    }
  }
  return imports.join("\n")+ "\n"+faces.join("\n");
}
function CodeAsset({ html, css, name, logo = false, typography = false, className }) {
  const fonts = useContext(FontContext);
  // Opaque-origin sandbox; no scripts, forms, navigation permissions or network resources.
  const safeCss = (css || "").replace(/<\/style/gi, "<\\/style");
  const srcDoc = '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\' https://fonts.googleapis.com; img-src data:; font-src data: https://fonts.gstatic.com https://cdn.sanity.io; base-uri \'none\'; form-action \'none\'"><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+fontRules(fonts)+'\nhtml,body{margin:0;width:100%;height:100%;}body{display:grid;place-items:center;overflow:hidden;}*{box-sizing:border-box;}'+safeCss+'</style></head><body>'+(html || "")+'</body></html>';
  return <div style={typography ? {height:"100%"} : undefined} className={className ?? (typography ? undefined : logo ? "brand-system__logo" : "brand-system__asset")}><iframe className="brand-system__code-frame" title={name || "HTML and CSS specimen"} sandbox="" referrerPolicy="no-referrer" srcDoc={srcDoc} /></div>;
}

function Asset({ asset, name, logo = false }) {
  if (!asset?.url) return null;
  return <div className={logo ? "brand-system__logo" : "brand-system__asset"}>
    <Image src={asset.url} alt={asset.alt || name || ""} fill sizes={logo ? "180px" : "(max-width: 700px) 80vw, 360px"} style={{ objectFit: "contain" }} />
  </div>;
}

function TypographyExample({item,label,px}) {
  const fonts = useContext(FontContext);
  const registered = fonts.some(font => font.family === item.fontFamily);
  if (registered) {
    const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const css = "body{display:block!important;}p{margin:0;font-family:"+JSON.stringify(item.fontFamily)+";font-size:"+px(item.size,28)+"px;font-weight:"+px(item.weight,400)+";line-height:"+px(item.lineHeight,1.2)+";letter-spacing:"+px(item.letterSpacing,0)+"px;white-space:pre-wrap;overflow-wrap:anywhere;}";
    return <article className="brand-system__type"><div className="brand-system__token-meta"><strong>{label}</strong><span>{item.fontFamily} / {item.size || 28}px / {item.weight || 400}</span></div><div style={{margin:"18px 0 10px",height:Math.max(100,px(item.size,28)*px(item.lineHeight,1.2)*3)}}><CodeAsset html={"<p>"+escape(item.sample || label)+"</p>"} css={css} name={label} typography /></div>{item.description && <small>{item.description}</small>}</article>;
  }
  return <article className="brand-system__type">
    <div className="brand-system__token-meta"><strong>{label}</strong><span>{[item.fontFamily, item.size != null && item.size + "px", item.weight, item.lineHeight != null && "LH " + item.lineHeight, item.letterSpacing != null && item.letterSpacing + "px tracking"].filter(Boolean).join(" / ")}</span></div>
    <p style={{ fontFamily: item.fontFamily || undefined, fontSize: px(item.size, 28), fontWeight: item.weight ?? 400, lineHeight: item.lineHeight ?? 1.2, letterSpacing: item.letterSpacing ?? 0 }}>{item.sample || label}</p>
    {item.description && <small>{item.description}</small>}
  </article>;

}

function Example({ item, kind }) {
  const label = item.name || "";
  const px = (value, fallback) => Number.isFinite(value) ? value : fallback;
  if (kind === "typography") return <TypographyExample item={item} label={label} px={px} />;
  let visual;

  if (kind === "colors") visual = <div className="brand-system__swatch" style={{ backgroundColor: item.hex || "transparent" }} />;
  if (kind === "buttons") {
    const dark = item.darkPreview ?? (item.previewTheme === "dark");
    visual = <div className={"brand-system__demo" + (dark ? " brand-system__demo--dark" : "")}>
      {item.visualMode === "code" && item.html?.trim()
        ? <CodeAsset html={item.html} css={item.css} name={label} className="brand-system__button-code" />
        : <span className="brand-system__button" style={{ backgroundColor: item.background || "#fff", color: item.foreground || "#181818", borderColor: item.border || "transparent", borderRadius: px(item.radius, 8), padding: px(item.paddingY, 12) + "px " + px(item.paddingX, 24) + "px" }}>{item.sample || label}</span>}
    </div>;
  }
  if (kind === "spacing") visual = <div className="brand-system__demo brand-system__spacing"><span style={{ width: Math.min(px(item.value, 0), 500) }} /></div>;
  if (kind === "radius") visual = <div className="brand-system__demo"><span className="brand-system__shape" style={{ borderRadius: px(item.value, 0) }} /></div>;
  if (kind === "shadows") {
    if (item.visualMode === "code") visual = <CodeAsset html={item.html} css={item.css} name={label} />;
    else if (item.image?.url) visual = <Asset asset={item.image} name={label} />;
    else visual = <div className="brand-system__demo"><span className="brand-system__shape" style={{ boxShadow: item.shadow || "none", background: "#fff" }} /></div>;
  }
  if (kind === "images") visual = item.visualMode === "code" ? <CodeAsset html={item.html} css={item.css} name={label} /> : item.image?.url ? <Asset asset={item.image} name={label} /> : null;
  if (kind === "breakpoints") return <article className="brand-system__breakpoint"><strong>{label}</strong><span>{item.range || (item.value != null ? item.value + "px+" : "")}</span><span>{item.description}</span></article>;
  return <article className={"brand-system__example brand-system__example--" + kind}>
    <div className="brand-system__example-visual">{visual}</div>
    <div className="brand-system__example-caption"><strong>{label}</strong>
      {kind === "images" && item.sample && <p className="brand-system__sample">{item.sample}</p>}
      {kind === "colors" && item.hex && <code>{item.hex.toUpperCase()}</code>}
      {(kind === "radius" || kind === "spacing") && item.value != null && <code>{item.value}px</code>}
      {kind === "shadows" && item.shadow && <code>{item.shadow}</code>}
      {item.description && <small>{item.description}</small>}
    </div>
  </article>;
}

function Samples({ section, kind }) {
  const items = section.items || [];
  if (!items.length) return null;
  if (kind === "colors") {
    const groups = Array.from(new Set(items.map((item) => item.group?.trim() || "")));
    return groups.map((group) => <div className="brand-system__color-group" key={group}>
      {group && <h4>{group}</h4>}
      <div className="brand-system__examples">{items.filter((item) => (item.group?.trim() || "") === group).map((item, index) => <Example key={item._key || index} item={item} kind={kind} />)}</div>
    </div>);
  }
  return <div className={["typography", "breakpoints"].includes(kind) ? "brand-system__stack" : "brand-system__examples"}>
    {items.map((item, index) => <Example key={item._key || index} item={item} kind={kind} />)}
  </div>;
}

export default function BrandSystemPreview({ system, projectTitle }) {
  const sections = enabledBrandSections(system);
  const navigation = [{ key: "overview", title: "Overview" }, ...sections];
  const scrollRef = useRef(null);
  const pendingScroll = useRef(null);
  const cancelJump = () => { pendingScroll.current = null; };
  const [active, setActive] = useState("overview");
  const jump = (key) => {
    const container = scrollRef.current;
    const target = container?.querySelector('[data-brand-section="' + key + '"]');
    if (!container || !target) return;
    const top = Math.max(0, Math.min(container.scrollHeight - container.clientHeight, target.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pendingScroll.current = !reduced && Math.abs(container.scrollTop - top) > 2 ? top : null;
    setActive(key);
    container.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
  };
  const onScroll = () => {
    const container = scrollRef.current;
    if (!container) return;
    if (pendingScroll.current !== null) {
      if (Math.abs(container.scrollTop - pendingScroll.current) <= 2) pendingScroll.current = null;
      return;
    }
    const nodes = Array.from(container.querySelectorAll("[data-brand-section]"));
    const edge = container.getBoundingClientRect().top + 75;
    const current = nodes.filter((node) => node.getBoundingClientRect().top <= edge).at(-1);
    const bottom = container.scrollHeight - container.clientHeight - container.scrollTop <= 2 && container.scrollTop > 0;
    setActive((bottom ? nodes.at(-1) : current)?.dataset.brandSection || "overview");
  };
  return <FontContext.Provider value={system?.fontAssets || []}><div className="brand-system">
    <header className="brand-system__header">
      {system?.logoVisualMode === "code" ? <CodeAsset html={system.logoHtml} css={system.logoCss} name={projectTitle} logo /> : system?.logo?.url ? <Asset asset={system.logo} name={projectTitle} logo /> : <span className="brand-system__wordmark">{projectTitle}</span>}
      <span className="brand-system__header-label">Brand guidelines</span>
    </header>
    <div className="brand-system__body">
      <aside className="brand-system__sidebar" aria-label="Brand system sections">
        <p className="brand-system__eyebrow">DESIGN SYSTEM</p>
        <nav>{navigation.map(({ key, title }, index) => <button key={key} type="button" aria-current={active === key ? "location" : undefined} onClick={() => jump(key)}>
          <span>{String(index).padStart(2, "0")}</span>{title}
        </button>)}</nav>
      </aside>
      <div className="brand-system__mobile-nav"><label htmlFor="brand-section-select">Section</label><select id="brand-section-select" value={active} onChange={(e) => jump(e.target.value)}>{navigation.map(({ key, title }) => <option key={key} value={key}>{title}</option>)}</select></div>
      <main ref={scrollRef} className="brand-system__content" onScroll={onScroll} onWheel={cancelJump} onTouchStart={cancelJump} onPointerDown={cancelJump} onKeyDown={cancelJump} aria-label="Brand guidelines content" tabIndex={0}>
        <section data-brand-section="overview" className="brand-system__section brand-system__overview">
          <p className="brand-system__eyebrow">BRAND SYSTEM / OVERVIEW</p>
          <h2>{system?.heading || projectTitle + " Brand System"}</h2>
          {system?.description && <p className="brand-system__description">{system.description}</p>}
          {!system && <p className="brand-system__description">Brand guidelines have not been published yet.</p>}
          {system && !sections.length && <p className="brand-system__description">No additional sections have been published yet.</p>}
        </section>
        {sections.map(({ key, title, kind }, index) => {
          const section = system[key];
          return <section data-brand-section={key} className="brand-system__section" key={key}>
            <p className="brand-system__eyebrow">{String(index + 1).padStart(2, "0")} / {title.toUpperCase()}</p>
            <h3>{section.heading || title}</h3>
            {section.description && <p className="brand-system__description">{section.description}</p>}
            <Samples section={section} kind={kind} />
          </section>;
        })}
      </main>
    </div>
  </div></FontContext.Provider>;
}
