"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Notify, VisionCategory, VisionItem } from "@/lib/types";
import { TiltCard } from "../interactions";
import { Icon } from "../icons";
import { CardHead, EmptyLine, FilterPills, PageHeading, Panel, Toggle, cx } from "../ui";

const CATEGORY_OPTIONS: Array<{ value: "all" | VisionCategory; label: string }> = [
  { value: "all", label: "Everything" }, { value: "Places", label: "Places" }, { value: "Home", label: "Home" },
  { value: "Growth", label: "Growth" }, { value: "Quotes", label: "Quotes" },
];
const IMAGE_CATEGORIES: VisionCategory[] = ["Places", "Home", "Growth"];

function VisionImage({ src, alt, title, tall, index }: { src: string; alt: string; title: string; tall?: boolean; index: number }) {
  const [failed, setFailed] = useState(false);
  const palettes = ["linear-gradient(150deg, #5F766B 0%, #2E4138 100%)", "linear-gradient(150deg, #B28B72 0%, #6E5546 100%)", "linear-gradient(150deg, #7C8D82 0%, #3E4B46 100%)", "linear-gradient(150deg, #C2B59D 0%, #7B6C59 100%)"];
  return (
    <div className={cx("relative w-full overflow-hidden", tall ? "aspect-[3/4.5]" : "aspect-[4/3.2]")} style={{ background: palettes[index % palettes.length] }}>
      {failed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-5 text-center text-[#F4F1EA]">
          <Icon name="image" className="h-8 w-8 opacity-70" />
          <p className="font-serif text-[1.2rem] leading-tight tracking-[-0.02em]">{title}</p>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] opacity-70">Image unavailable · showing tint</p>
        </div>
      ) : (
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.055]" />
      )}
    </div>
  );
}

export default function VisionView({
  vision, onAddVision, onDeleteVision, notify,
}: {
  vision: VisionItem[]; onAddVision: (input: Omit<VisionItem, "id">) => void; onDeleteVision: (id: string) => void; notify: Notify;
}) {
  const [category, setCategory] = useState<"all" | VisionCategory>("all");
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"image" | "quote">("image");
  const [src, setSrc] = useState("");
  const [title, setTitle] = useState("");
  const [imgCategory, setImgCategory] = useState<VisionCategory>("Places");
  const [tall, setTall] = useState(false);
  const [quote, setQuote] = useState("");
  const [author, setAuthor] = useState("");
  const [shake, setShake] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const counts = useMemo(() => Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.value, c.value === "all" ? vision.length : vision.filter((v) => v.category === c.value).length])), [vision]);
  const filtered = useMemo(() => (category === "all" ? vision : vision.filter((v) => v.category === category)), [category, vision]);

  const fail = () => { setShake(true); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setShake(false), 360); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === "image") {
      let valid = false;
      try { const u = new URL(src.trim()); valid = u.protocol === "http:" || u.protocol === "https:"; } catch { valid = false; }
      if (!valid || !title.trim()) { fail(); return; }
      onAddVision({ type: "image", src: src.trim(), alt: title.trim(), title: title.trim(), category: imgCategory, tall });
      notify("Image added to your vision board.");
      setSrc(""); setTitle(""); setTall(false);
    } else {
      if (!quote.trim()) { fail(); return; }
      onAddVision({ type: "quote", quote: quote.trim(), author: author.trim() || "Plot note", category: "Quotes" });
      notify("Quote pinned to your vision board.");
      setQuote(""); setAuthor("");
    }
    setOpen(false);
  };

  return (
    <div className="animate-plot-in">
      <PageHeading kicker="Vision board" title="A wall of gentle reminders." description="Places to stand in, rooms to come home to, ideas worth growing into. Hover a card to feel it tilt toward you."
        actions={<button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="btn btn-primary"><Icon name={open ? "x" : "plus"} className="h-4 w-4" />{open ? "Close" : "Add a card"}</button>} />

      {open ? (
        <Panel className="animate-plot-pop mb-4 p-5 sm:p-6">
          <CardHead eyebrow="New vision card" title="Pin an image or a line worth keeping" action={<button type="button" onClick={() => setOpen(false)} aria-label="Close add card form" className="btn btn-ghost btn-icon h-8 w-8"><Icon name="x" className="h-4 w-4" /></button>} />
          <div className="mt-4 inline-flex items-center gap-1 rounded-full border border-line bg-recessed p-1" role="tablist" aria-label="Card kind">
            {(["image", "quote"] as const).map((k) => (
              <button key={k} type="button" role="tab" aria-selected={kind === k} onClick={() => setKind(k)}
                className={cx("flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12px] font-semibold capitalize transition-all", kind === k ? "bg-accent text-on-accent" : "text-muted hover:text-ink")}>
                <Icon name={k === "image" ? "image" : "quote"} className="h-3.5 w-3.5" />{k}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className={cx("mt-4 grid grid-cols-1 gap-3 md:grid-cols-12", shake && "shake")}>
            {kind === "image" ? (
              <>
                <label className="block md:col-span-6"><span className="field-label">Image URL</span><input type="url" value={src} onChange={(e) => setSrc(e.target.value)} placeholder="https://images.unsplash.com/…" className="field" /></label>
                <label className="block md:col-span-4"><span className="field-label">Title / alt text</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A quiet cabin by the lake" maxLength={70} className="field" /></label>
                <label className="block md:col-span-2"><span className="field-label">Category</span>
                  <select value={imgCategory} onChange={(e) => setImgCategory(e.target.value as VisionCategory)} className="field">{IMAGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
                </label>
                <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-12">
                  <div className="flex items-center gap-2.5"><Toggle checked={tall} onChange={setTall} label="Tall portrait card" /><span className="text-[12px] font-medium text-muted">Tall portrait card</span></div>
                  <button type="submit" className="btn btn-primary"><Icon name="plus" className="h-4 w-4" />Pin image</button>
                </div>
              </>
            ) : (
              <>
                <label className="block md:col-span-7"><span className="field-label">Quote</span><textarea value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="A line you want to bump into on a tired day…" maxLength={220} className="field min-h-[84px]" /></label>
                <div className="flex flex-col gap-3 md:col-span-5">
                  <label className="block"><span className="field-label">Author (optional)</span><input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Plot note" maxLength={50} className="field" /></label>
                  <div className="flex justify-end"><button type="submit" className="btn btn-primary"><Icon name="plus" className="h-4 w-4" />Pin quote</button></div>
                </div>
              </>
            )}
          </form>
          <p className="mt-3 text-[11.5px] font-medium text-muted">Images load from the URL you provide. If a link ever stops working, the card falls back to a calm tinted panel with its title.</p>
        </Panel>
      ) : null}

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <FilterPills options={CATEGORY_OPTIONS.map((c) => ({ value: c.value, label: `${c.label} · ${counts[c.value] ?? 0}` }))} value={category} onChange={setCategory} className="w-full sm:w-fit" />
        <p className="text-[11.5px] font-medium text-muted">Showing <span className="nums font-semibold text-ink">{filtered.length}</span> of <span className="nums">{vision.length}</span> cards</p>
      </div>

      {filtered.length === 0 ? (
        <Panel className="p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon name="image" className="h-5 w-5" /></span>
          <h2 className="mt-3 font-serif text-[1.5rem] tracking-[-0.02em] text-ink">{vision.length === 0 ? "Add your first card or quote" : "This part of the wall is still blank."}</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{vision.length === 0 ? "Pin an image that pulls you forward, or a line worth keeping — it will live here on your wall." : "Nothing in this category yet. Switch back to Everything to see the full board."}</p>
          {vision.length === 0 && !open ? (
            <button type="button" onClick={() => setOpen(true)} className="btn btn-primary mx-auto mt-4"><Icon name="plus" className="h-4 w-4" />Add a card</button>
          ) : null}
        </Panel>
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 xl:columns-3 2xl:columns-4">
          {filtered.map((item, i) => (
            item.type === "quote" ? (
              <TiltCard key={item.id} intensity={3.2} className="mb-4 break-inside-avoid">
                <figure className="ambient-sheen relative overflow-hidden rounded-[22px] p-5 shadow-[var(--shadow-card)] sm:p-6"
                  style={i % 3 === 0 ? { background: "radial-gradient(120% 130% at 100% 0%, color-mix(in srgb, var(--on-accent) 14%, transparent), transparent 55%), var(--accent)", color: "var(--on-accent)" } : { background: "var(--ink)", color: "var(--canvas)" }}>
                  <div className="relative flex items-start justify-between gap-3">
                    <Icon name="quote" className="h-6 w-6 opacity-65" />
                    <button type="button" onClick={() => onDeleteVision(item.id)} aria-label="Remove quote card" className="flex h-8 w-8 items-center justify-center rounded-full opacity-60 transition-all hover:bg-[#F4F1EA]/10 hover:opacity-100"><Icon name="trash" className="h-3.5 w-3.5" /></button>
                  </div>
                  <blockquote className="quote-hang relative mt-5 font-serif text-[clamp(1.3rem,2vw,1.65rem)] leading-[1.22] tracking-[-0.02em]">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="relative mt-5 flex items-center justify-between gap-3 border-t pt-3.5 text-[11px] font-semibold" style={{ borderColor: "color-mix(in srgb, currentColor 20%, transparent)" }}>
                    <span className="opacity-85">{item.author || "Plot note"}</span>
                    <span className="rounded-full px-2.5 py-1 uppercase tracking-[0.12em] opacity-80" style={{ background: "color-mix(in srgb, currentColor 12%, transparent)" }}>{item.category}</span>
                  </figcaption>
                </figure>
              </TiltCard>
            ) : (
              <TiltCard key={item.id} intensity={3.6} className="mb-4 break-inside-avoid">
                <figure className="group relative overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-card)]">
                  <VisionImage src={item.src ?? ""} alt={item.alt ?? item.title ?? "Vision board image"} title={item.title ?? "A place to remember"} tall={item.tall} index={i} />
                  <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to top, rgba(14,20,17,0.72) 0%, rgba(14,20,17,0.06) 48%, rgba(14,20,17,0.12) 100%)" }} />
                  <span className="absolute left-3 top-3 rounded-full border border-[#F4F1EA]/20 bg-[#181A17]/20 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#F4F1EA] backdrop-blur-md">{item.category}</span>
                  <button type="button" onClick={() => onDeleteVision(item.id)} aria-label={`Remove ${item.title ?? "image"} card`}
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-[#F4F1EA]/20 bg-[#181A17]/20 text-[#F4F1EA] backdrop-blur-md transition-all duration-200 hover:bg-[#181A17]/35 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
                    <Icon name="trash" className="h-3.5 w-3.5" />
                  </button>
                  <figcaption className="absolute inset-x-0 bottom-0 p-4 sm:p-5">
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[#DDE3DD]">On the board</p>
                    <p className="mt-1 font-serif text-[1.32rem] leading-[1.12] tracking-[-0.022em] text-[#F4F1EA]">{item.title}</p>
                  </figcaption>
                </figure>
              </TiltCard>
            )
          ))}
          <div className="mb-4 break-inside-avoid rounded-[22px] border border-dashed border-line bg-recessed/30 p-6 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-surface text-accent"><Icon name="plus" className="h-4 w-4" /></span>
            <p className="mt-3 font-serif text-[1.2rem] leading-snug tracking-[-0.02em] text-ink">Something you want to remember?</p>
            <p className="mx-auto mt-1 max-w-[220px] text-[11.5px] font-medium leading-relaxed text-muted">Pin another image or a line that feels like your future self.</p>
            <button type="button" onClick={() => setOpen(true)} className="btn btn-soft btn-sm mt-3.5">Add a card</button>
          </div>
        </div>
      )}
    </div>
  );
}
