"use client";

import { useEffect, useState, useRef } from "react";
import ScheduleSheet from "@/components/ScheduleSheet";
import { clearTextileBackground, textileLayout, type Textile } from "@/lib/textile";
import Image from "next/image";
import { sheetCanvas } from "@/lib/sheetPdf";
import Link from "next/link";
import { kronor, selection, orientationOf, type Orientation, MAX_CART_LINES, priceCart, type PosterOffer, colors, frames, type Frame, hangers, type Hanger, MAX_QUANTITY, type Cut, type Color, kinds, type Kind, NOTEBOOK_PAGES } from "@/lib/posters";
import { markCheckout, type CartLine } from "@/components/PrintCart";
import { cleanState, paperOf, type SheetState } from "@/lib/sheetState";
import { storefront, type ShopItem } from "@/lib/storefront";

// Use the same variant as the catalogue and the personal product thumbnails.
const defaultColors: Partial<Record<Kind, Color>> = {};
for (const item of storefront) {
  const { kind, color } = selection(item.sizes[0])!.product;
  if (color) defaultColors[kind] = color;
}

// Undefined while rendering, null if capture failed.
type Preview = Partial<Record<Kind | Orientation, string | null>>;

function previewArt(preview: Preview, kind: Kind, landscape: boolean) {
  if (kind === "notebook") return preview[landscape ? "landscape" : "portrait"];
  // Use the customer's paper layout until the textile layout is ready.
  return preview[kind] ?? preview.poster;
}

/** Wall products show the sheet itself, dressed by CSS; the rest sit on a photo. */
/** The hanger rails as the catalogue pictures paint them. */
const RAILS: Record<Hanger, string> = { "natural-wood": "#c9a57a", white: "#f4f2ee", black: "#2b2a2a", "dark-wood": "#5f3d2a" };
const onWall = (kind: Kind) => kind === "poster" || kind === "hanger" || kind === "canvas";

function ProductPicture({ kind, color, preview, landscape, frame, hanger, back }: {
  frame?: Frame;
  hanger?: Hanger;
  back?: boolean;
  kind: Kind;
  color: Color;
  preview: Preview;
  landscape: boolean;
}) {
  const art = previewArt(preview, kind, landscape);
  return (
    <span aria-hidden data-frame={frame} data-hanger={hanger} data-back={back || undefined} className={`product-picture ${kind} ${landscape ? "wide" : "tall"}`}>
      {!onWall(kind) && (kind === "bag" || kind === "notebook" ? (
        <Image src="/tryck.png" alt="" width={1254} height={1254} sizes="480px"
          className="product-base" data-color={kind === "notebook" ? "white" : color} />
      ) : (
        <Image src="/plagg.webp" alt="" width={1536} height={1024} unoptimized
          className="garment-photo" data-color={color} />
      ))}
      {art && <span className="product-art" style={{ backgroundImage: `url("${art}")` }} />}
    </span>
  );
}

// Lay out the opposite orientation separately so the timetable fills the
// cover without stretching the editor's image or changing the other prints.
function usePaperPreviews(state: SheetState, enabled: boolean, needOther: boolean) {
  const [capture, setCapture] = useState<{ state: SheetState; images: Preview }>();
  const otherSource = useRef<HTMLDivElement>(null);
  const orientation = orientationOf(state.paper);
  const other = orientation === "portrait" ? "landscape" : "portrait";
  const otherPaper = paperOf("a4-" + other);
  const images = capture?.state === state ? capture.images : {};
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const paper = paperOf(state.paper);
    sheetCanvas({ wMm: parseInt(paper.w), hMm: parseInt(paper.h) }, 180_000)
      .then(({ canvas }) => canvas.toDataURL("image/png"))
      .catch(() => null)
      .then(image => {
        if (active) setCapture({ state, images: { poster: image, [orientation]: image } });
      });
    return () => { active = false; };
  }, [enabled, state, orientation]);

  const renderOther = enabled && needOther && images.poster !== undefined && images[other] === undefined;
  useEffect(() => {
    if (!renderOther) return;
    let active = true;
    async function captureOther() {
      await document.fonts.ready;
      for (let i = 0; i < 6 && active; i++) await new Promise(requestAnimationFrame);
      if (!active || !otherSource.current) return;
      const { canvas } = await sheetCanvas({ wMm: parseInt(otherPaper.w), hMm: parseInt(otherPaper.h) }, 180_000, otherSource.current);
      return canvas.toDataURL("image/png");
    }
    captureOther().catch(() => null).then(image => {
      if (active) setCapture(prev => prev && { ...prev, images: { ...prev.images, [other]: image } });
    });
    return () => { active = false; };
  }, [renderOther, other, otherPaper, state]);

  const source = renderOther && (
    <div className="pdf-capture no-print" aria-hidden inert>
      <div ref={otherSource} className="sheet-theme textile-source"
        style={{ width: otherPaper.w, minHeight: otherPaper.h }}
        data-theme={state.theme || undefined} data-ink={state.ink ? "save" : undefined}>
        <ScheduleSheet schedule={state.schedule} glossary={state.glossary} icons={state.icons}
          theme={state.theme} illustration={state.illustration} caps={state.caps} details={state.details} />
      </div>
    </div>
  );
  return { images, source };
}

export function PersonalProducts({ state, selected, onPick, cover }: {
  state: SheetState; selected?: ShopItem; onPick: (item: ShopItem) => void; cover: Orientation;
}) {
  const [visible, setVisible] = useState(false);
  const { images, source } = usePaperPreviews(state, visible, cover !== orientationOf(state.paper));
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setVisible(true);
    }, { rootMargin: "200px" });
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  const items = selected ? [selected, ...storefront.filter(item => item.id !== selected.id)] : storefront;
  return <section ref={section} className="personal-products no-print">
    <h2>Ditt schema i tryck</h2>
    {source}
    {images.poster && <>
      <p>Välj en produkt för att se fler alternativ. Bilderna visar ungefär hur trycket blir.</p>
      <div className="personal-row">
        {items.map(item => {
          const variant = selection(item.sizes[0])!.product;
          return <button key={item.id} type="button" onClick={() => onPick(item)}>
            <ProductPicture kind={variant.kind} frame={variant.frame} hanger={variant.hanger} color={variant.color ?? "white"}
              landscape={(variant.kind === "notebook" ? cover : orientationOf(state.paper)) === "landscape"} preview={images} />
            <strong>{item.name}</strong><span>{item.priceLabel}</span>
          </button>;
        })}
      </div>
    </>}
    <Link href="/produkter">Läs mer om produkterna →</Link>
  </section>;
}

type Proof = { id: string; images: string[]; approval: string };

async function printRequest(payload: object) {
  const response = await fetch("/api/poster/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(45_000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Det gick inte att nå tryckeriet.");
  return result as Partial<Proof> & { url?: string };
}

function GelatoReview({ cartKey, id, descriptions, format, total, onBack, onClose }: {
  id: string;
  cartKey: string;
  descriptions: string[];
  format: string;
  total: number;
  onBack: () => void;
  onClose: () => void;
}) {
  const [proof, setProof] = useState<Proof | null>(null);
  const [seen, setSeen] = useState<Set<number>>(() => new Set());
  const loaded = seen.size === descriptions.length;
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (selected !== null) viewer.current?.showModal();
  }, [selected]);

  useEffect(() => {
    heading.current?.focus();
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const until = Date.now() + 120_000;
    const expires = setTimeout(() => {
      active = false;
      setError("Förhandsvisningen har gått ut. Gå tillbaka och skapa en ny.");
    }, 30 * 60_000);
    async function poll() {
      if (!active) return;
      try {
        const { images, approval } = await printRequest({ action: "poll", id });
        if (!active) return;
        if (approval && images?.length === descriptions.length && images.every(Boolean)) setProof({ id, images, approval });
        else if (Date.now() < until) timer = setTimeout(poll, 3500);
        else setError("Bilden dröjer. Gå tillbaka och försök igen om en stund.");
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Bilden kunde inte hämtas.");
      }
    }
    timer = setTimeout(poll, 2500);
    return () => { active = false; clearTimeout(timer); clearTimeout(expires); };
  }, [id, descriptions.length]);

  function leave(close: boolean) {
    if (busy) return;
    void printRequest({ action: "cancel", id }).catch(() => {});
    if (close) onClose();
    else onBack();
  }

  async function pay() {
    if (!proof || !loaded || !approved || busy || error) return;
    setBusy(true);
    try {
      const { url } = await printRequest({ action: "approve", id, approved: true, approval: proof.approval });
      if (!url) throw new Error("Det gick inte att öppna betalningen.");
      markCheckout(cartKey);
      window.location.assign(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Det gick inte att öppna betalningen.");
      setBusy(false);
    }
  }

  return (
    <div className="overlay no-print" onClick={() => leave(true)} onKeyDown={e => {
      if (e.key === "Escape") leave(true);
    }}>
      <div className="dialog poster gelato-review" role="dialog" aria-modal="true" aria-labelledby="review-title"
        onClick={e => e.stopPropagation()}>
        <h2 id="review-title" ref={heading} tabIndex={-1} className="panel-title">Granska trycket från Gelato</h2>
        <p>{format} · <strong>{kronor(total)}</strong> inklusive moms och frakt</p>
        {!loaded && !error && (
          <p className="gelato-loading" role="status">
            <span className="spinner" aria-hidden />
            Gelato skapar {descriptions.length === 1 ? "din förhandsbild" : "dina förhandsbilder"}. Det kan ta någon minut…
          </p>
        )}
        {proof && (
          <div className={descriptions.length > 1 ? "cart-proofs" : ""}>
            {proof.images.map((image, index) => (
              <div key={index}>
                <p><strong>{descriptions[index]}</strong></p>
                <button type="button" className="gelato-image" aria-haspopup="dialog"
                  disabled={!seen.has(index)} onClick={() => setSelected(index)}>
                  <Image unoptimized loading="eager" src={image} width={600} height={440}
                    alt={`Gelatos förhandsbild av ${descriptions[index]}`} referrerPolicy="no-referrer"
                    onLoad={() => setSeen(previous => new Set(previous).add(index))}
                    onError={() => setError("Bilden kunde inte visas. Gå tillbaka och försök igen.")} />
                  {seen.has(index) && "Öppna större bild"}
                </button>
              </div>
            ))}
          </div>
        )}
        <dialog ref={viewer} className="proof-viewer" aria-labelledby="proof-title"
          onKeyDown={e => e.stopPropagation()}
          onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
          onClose={() => { setSelected(null); setZoomed(false); }}>
          {proof && selected !== null && (
            <div className="proof-content">
              <div className="proof-toolbar">
                <strong id="proof-title">{descriptions[selected]}</strong>
                <button type="button" onClick={() => setZoomed(!zoomed)}>
                  {zoomed ? "Zooma ut" : "Zooma in"}
                </button>
                <button type="button" onClick={() => viewer.current?.close()}>Stäng</button>
              </div>
              <div className="proof-scroll" tabIndex={0} ref={node => {
                if (node && zoomed) {
                  node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
                  node.scrollTop = (node.scrollHeight - node.clientHeight) / 2;
                }
              }}>
                <Image unoptimized loading="eager" src={proof.images[selected]} width={1200} height={880}
                  className={zoomed ? "zoomed" : ""} referrerPolicy="no-referrer"
                  alt={`Gelatos förhandsbild av ${descriptions[selected]}`} />
              </div>
            </div>
          )}
        </dialog>
        {loaded && !error && (
          <>
            <p className="hint">Kontrollera innehåll, riktning och placering. Färger och placering kan variera något i tryck.</p>
            <label className="accept-print">
              <input type="checkbox" checked={approved} disabled={busy} onChange={e => setApproved(e.target.checked)} />
              {descriptions.length === 1 ? "Jag har granskat bilden och godkänner trycket." : "Jag har granskat alla bilder och godkänner samtliga tryck."}
            </label>
          </>
        )}
        {error && <p role="alert" className="error">{error}</p>}
        <div className="controls">
          <button disabled={busy} onClick={() => leave(false)}>Tillbaka</button>
          <button className="primary" disabled={!loaded || !approved || busy || !!error} onClick={pay}>
            {busy ? "Öppnar betalningen…" : `Till betalning – ${kronor(total)}`}
          </button>
          <button disabled={busy} onClick={() => leave(true)}>Avbryt</button>
        </div>
      </div>
    </div>
  );
}

function PurchaseInfo() {
  return <div className="purchase-info">
    <span><svg viewBox="0 0 24 24" aria-hidden><path d="M2 17V5h13v12H9m6-9h4l3 5v4h-1M2 17h2m11 0h2"/><circle cx="6.5" cy="17" r="2.5"/><circle cx="19" cy="17" r="2.5"/></svg>Fri frakt i Sverige</span>
    <span><svg viewBox="0 0 24 24" aria-hidden><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/></svg>Säker betalning via Stripe</span>
    <span><svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>Godkänn trycket före betalning</span>
  </div>;
}

export default function PosterPanel({
  standalone = false,
  initialSize,
  directPick,
  cover,
  setCover,
  offer,
  cart,
  setCart,
  state,
  triedStyle,
  onClose,
}: {
  offer: PosterOffer;
  standalone?: boolean;
  initialSize?: string;
  directPick?: boolean;
  cover: Orientation;
  setCover: (value: Orientation) => void;
  cart: CartLine[];
  setCart: (lines: CartLine[]) => boolean;
  state: SheetState;
  /** A Plus style someone not on Plus is trying. It is included on a poster, and the dialog says so. */
  triedStyle: string | null;
  onClose: () => void;
}) {
  const orientation = orientationOf(state.paper);
  const landscape = orientation === "landscape";
  const lines = cart.map(line => {
    const product = offer.find(o => o.size === line.size)!;
    const layout = product.cover ?? orientationOf(line.state.paper);
    const { heading, title } = line.state.schedule;
    const name = [...new Set([heading, title].filter(Boolean))].join(" · ") || "Schema";
    return { ...line, product, layout, caption: name + (layout === "portrait" ? " · stående" : " · liggande") };
  });
  const formats = new Set(lines.map(line => line.layout));
  const format = formats.size > 1 ? "Stående och liggande schema" : formats.has("portrait") ? "Stående schema" : "Liggande schema";
  const { images, source: coverSource } = usePaperPreviews(state, !standalone, cover !== orientation);
  const [textiles, setPreview] = useState<Preview>({});
  const preview = { ...images, ...textiles };
  const [pending, setPending] = useState<Textile | null>(standalone ? null : "shirt");
  const layout = pending && textileLayout(pending, state.paper);
  const source = useRef<HTMLDivElement>(null);

  // Render each layout once, one at a time to limit memory on phones.
  useEffect(() => {
    if (!pending) return;
    let active = true;
    async function capture(id: Textile) {
      await document.fonts.ready;
      for (let i = 0; i < 6 && active; i++) await new Promise(requestAnimationFrame);
      if (!active || !source.current) return;
      const { canvas, paperColor } = await sheetCanvas(textileLayout(id, state.paper), 180_000, source.current);
      if (!active) return;
      const ctx = canvas.getContext("2d");
      if (ctx && paperColor === "rgb(255, 255, 255)") {
        const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
        clearTextileBackground(image.data, canvas.width, canvas.height);
        ctx.putImageData(image, 0, 0);
      }
      const url = canvas.toDataURL("image/png");
      setPreview(p => ({ ...p, [id]: url, ...(id === "shirt" && { sweatshirt: url }) }));
    }
    capture(pending).catch(() => {
      if (active) setPreview(p => ({ ...p, [pending]: null, ...(pending === "shirt" && { sweatshirt: null }) }));
    }).finally(() => {
      if (active) setPending(pending === "shirt" ? "hoodie" : pending === "hoodie" ? "bag" : null);
    });
    return () => { active = false; };
  }, [pending, state.paper]);
  const initial = offer.find(o => o.size === initialSize);
  const [size, setSize] = useState(initial?.kind === "poster" ? initial.size : "a3");
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "poster");
  const [productColors, setProductColors] = useState(defaultColors);
  const [hanger, setHanger] = useState<Hanger>("natural-wood");
  const [cut, setCut] = useState<Cut>(initial?.cut ?? "kids");
  const [garment, setGarment] = useState(initial?.cut ? initial.name : "M");
  const [back, setBack] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const options = offer.filter(o => o.kind === kind);
  const selectedColor = productColors[kind] ?? "white";
  const model = kind === "sweatshirt" ? "unisex" : cut;
  const variants = options.filter(o => o.cut === model && o.color === selectedColor && !!o.back === back);
  const chosen = options.find(o => {
    if (kind === "poster") return o.size === size;
    if (kind === "bag") return o.color === selectedColor;
    if (kind === "canvas") return true;
    if (kind === "hanger") return o.hanger === hanger;
    if (kind === "notebook") return o.cover === cover;
    return variants.includes(o) && o.name === garment;
  }) ?? variants.find(o => o.name === "M") ?? options[0];
  const availableColors = [...new Set(options.map(o => o.color).filter((c): c is Color => !!c))];
  const [showCart, setShowCart] = useState(cart.length > 0 && !directPick);
  const dialog = useRef<HTMLDivElement>(null);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const chosenLandscape = (chosen.cover ?? orientation) === "landscape";
  const art = previewArt(preview, kind, chosenLandscape);
  const snapshot = cleanState(state);
  const existingIndex = cart.findIndex(line => line.size === chosen.size && JSON.stringify(line.state) === JSON.stringify(snapshot));
  const existing = cart[existingIndex]?.quantity ?? 0;

  function switchView(show: boolean) {
    setError(null);
    setShowCart(show);
    dialog.current?.scrollTo(0, 0);
  }

  function save(lines: CartLine[]) {
    setError(null);
    if (setCart(lines)) return true;
    setError("Varukorgen kunde inte sparas. Kontrollera att webbläsaren tillåter lagring och har ledigt utrymme.");
    return false;
  }

  function update(index: number, quantity: number) {
    return save(cart.map((line, i) => i === index ? { ...line, quantity } : line).filter(line => line.quantity > 0));
  }

  function addToCart() {
    if (existing + quantity > MAX_QUANTITY) return;
    if (!snapshot) return setError("Kontrollera schemat innan du lägger till varan.");
    if (!existing && cart.length >= MAX_CART_LINES) return setError("Varukorgen är full.");
    const saved = existing ? update(existingIndex, existing + quantity)
      : save([...cart, { size: chosen.size, quantity, state: snapshot, image: art ?? undefined }]);
    if (!saved) return;
    setQuantity(1);
    switchView(true);
  }

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);

  useEffect(() => {
    if (draft || standalone) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, busy, draft, standalone]);

  async function order() {
    setBusy(true);
    setError(null);
    try {
      const { id } = await printRequest({ action: "preview", items: cart.map(({ size, quantity, state }) => ({ size, quantity, state })), total });
      if (!id) throw new Error("Gelato kunde inte skapa bilden.");
      setDraft(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Förhandsvisningen misslyckades.");
    } finally {
      setBusy(false);
    }
  }

  if (draft) return (
    <GelatoReview id={draft} total={total} onClose={onClose} onBack={() => setDraft(null)}
      cartKey={priceCart(cart, cart.map(line => orientationOf(line.state.paper)))!.key}
      descriptions={lines.map(line => line.quantity + " × " + line.product.label + " · " + line.caption)}
      format={format} />
  );

  return (
    <div className={standalone ? "no-print" : "overlay no-print"} onClick={() => !standalone && !busy && onClose()}>
      {coverSource}
      {pending && layout && (
        <div className="pdf-capture" aria-hidden inert>
          <div key={pending} ref={source} className="sheet-theme textile-source"
            style={{ width: layout.wMm + "mm", minHeight: layout.hMm + "mm" }}
            data-theme={state.theme || undefined} data-ink={state.ink ? "save" : undefined}>
            <ScheduleSheet textile schedule={state.schedule} glossary={state.glossary} icons={state.icons}
              theme={state.theme} illustration={state.illustration} caps={state.caps} details={state.details} />
          </div>
        </div>
      )}
      <div
        ref={dialog}
        className="dialog poster"
        role={standalone ? "region" : "dialog"}
        aria-modal={standalone ? undefined : true}
        aria-labelledby="poster-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cart-heading">
          <h1 className="panel-title" id="poster-title">{showCart ? "Din varukorg" : "Beställ ditt schema"}</h1>
          {!showCart && count > 0 && (
            <button type="button" onClick={() => switchView(true)}>Varukorg ({count})</button>
          )}
        </div>
        {showCart ? (
          <>
            {cart.length > 0 ? (
              <>
                <p className="hint">Varje vara behåller schemat som du lade till, även om du ändrar eller byter schema.</p>
                {!busy && <Link href="/">Lägg till ett annat schema</Link>}
                <ul className="print-cart">
                  {lines.map(({ quantity, product, image, layout, caption }, index) => {
                    return (
                      <li key={index}>
                        {image ? <ProductPicture kind={product.kind} color={product.color ?? "white"} preview={{ [product.kind]: image, [layout]: image }} landscape={layout === "landscape"} back={product.back} frame={product.frame} hanger={product.hanger} /> : <span className="cart-missing">Bild visas vid granskning</span>}
                        <div>
                          <strong>{product.label}</strong>
                          <div className="hint">{caption}</div>
                          <div className="hint">{kronor(product.price)} per styck</div>
                          <button type="button" className="linklike" disabled={busy}
                            aria-label={"Ta bort " + product.label + " " + caption} onClick={() => update(index, 0)}>Ta bort</button>
                        </div>
                        <select aria-label={"Antal " + product.label + " " + caption} value={quantity} disabled={busy}
                          onChange={e => update(index, Number(e.target.value))}>
                          {Array.from({ length: MAX_QUANTITY }, (_, i) => <option key={i}>{i + 1}</option>)}
                        </select>
                        <strong>{kronor(quantity * product.price)}</strong>
                      </li>
                    );
                  })}
                </ul>
                <div className="cart-summary" aria-live="polite">
                  <div className="cart-heading"><strong>Totalt ({count} st)</strong><strong>{kronor(total)}</strong></div>
                  <span>Inklusive moms · Leverans om cirka 2–3 veckor</span>
                </div>
                <PurchaseInfo />
                <p className="hint">Produkterna kan komma i olika paket. När du förhandsgranskar skickas varje schema till Gelato.
                  Vi trycker efter ditt schema, så ångerrätt gäller inte.
                  Blir något fel trycker vi på nytt. <Link href="/affisch#villkor" target="_blank">Villkor</Link>
                </p>
              </>
            ) : <p>Varukorgen är tom.</p>}
            {error && <p className="error" role="alert">{error}</p>}
            <div className="controls cart-actions">
              {standalone ? <button disabled={busy} onClick={onClose}>Se fler produkter</button> :
                <button type="button" disabled={busy} onClick={() => switchView(false)}>Fortsätt handla</button>}
              {cart.length > 0 && <button className="primary" onClick={order} disabled={busy}>
                {busy ? "Skapar utkast…" : count === 1 ? "Förhandsgranska trycket" : "Förhandsgranska trycken"}
              </button>}
              {!standalone && <button disabled={busy} onClick={onClose}>Stäng</button>}
            </div>
          </>
        ) : (
          <>

        <div className="print-types" role="group" aria-label="Produkt">
          {(Object.keys(kinds) as Kind[]).map(id => (
            <button type="button" key={id} aria-pressed={kind === id} disabled={busy}
              onClick={() => { setKind(id); setError(null); }}>
              <ProductPicture kind={id} color={productColors[id] ?? "white"} hanger={id === "hanger" ? hanger : undefined} preview={preview} landscape={id === "notebook" ? cover === "landscape" : landscape} back={back && ["shirt", "sweatshirt", "hoodie"].includes(id)} />
              <span>{kinds[id]}</span>
            </button>
          ))}
        </div>
        <div className="product-config">
          <figure>
            <ProductPicture kind={kind} color={selectedColor} preview={preview} landscape={chosenLandscape} back={chosen.back} frame={chosen.frame} hanger={chosen.hanger} />
            <figcaption aria-live="polite">
              {art ? "Ungefärlig förhandsvisning"
                : art === null ? "Förhandsvisningen kunde inte skapas."
                : "Skapar förhandsvisning av ditt schema…"}
            </figcaption>
          </figure>
          <div>
        {kind === "notebook" ? (
          <>
            <p className="share-lead">Spiralbunden A5 med schemat på framsidan och {NOTEBOOK_PAGES - 4} linjerade sidor för anteckningar.</p>
            <strong>Schema på omslaget</strong>
            <div className="shirt-fields" role="group" aria-label="Schema på omslaget">
              <button type="button" disabled={busy} aria-pressed={cover === "portrait"} onClick={() => setCover("portrait")}>Stående</button>
              <button type="button" disabled={busy} aria-pressed={cover === "landscape"} onClick={() => setCover("landscape")}>Liggande</button>
            </div>
            <p className="hint" aria-live="polite">{chosenLandscape
              ? "Vrid boken ett kvarts varv för att läsa schemat."
              : "Läs schemat med spiralen till vänster."}</p>
          </>
        ) : kind === "hanger" ? (
          <>
            <p className="share-lead">Schemat trycks {landscape ? "liggande" : "stående"} på matt affischpapper i A3 (30 × 42 cm) och hängs upp mellan två trälister med ett snöre.
              Listerna täcker en smal remsa upptill och nedtill, så vi lämnar lite extra luft där.</p>
            <div className="shirt-colors" role="group" aria-label="Färg på listerna">
              {(Object.keys(hangers) as Hanger[]).map(id => (
                <button key={id} type="button" disabled={busy} aria-pressed={hanger === id} onClick={() => setHanger(id)}>
                  <span style={{ backgroundColor: RAILS[id] }} />{hangers[id]}
                </button>
              ))}
            </div>
          </>
        ) : kind === "canvas" ? (
          <p className="share-lead">Schemat trycks {landscape ? "liggande" : "stående"} på canvasduk, spänd på en träram och klar att hänga upp.
            Framsidan är 30 × 45 cm. Kanterna får schemats bakgrundsfärg, så inget av schemat viks runt ramen.</p>
        ) : kind !== "poster" ? (
          <>
            <p className="share-lead">Schemat trycks {landscape ? "liggande" : "stående"} på {chosen.back ? "ryggen" : "framsidan"}. Kontrollera gärna att du vill visa alla uppgifter på {kind === "bag" ? "kassen" : "tröjan"}.</p>
            {chosen.cut && (<>
            <div className="shirt-fields" role="group" aria-label="Placering av tryck">
              <button type="button" disabled={busy} aria-pressed={!back} onClick={() => setBack(false)}>Framsida</button>
              <button type="button" disabled={busy} aria-pressed={back} onClick={() => setBack(true)}>Rygg</button>
            </div>
            <div className="shirt-fields">
              <label>Modell
                <select value={model} disabled={busy || kind === "sweatshirt"} onChange={(e) => {
                  const next = e.target.value as Cut;
                  setCut(next);
                  if (!options.some(o => o.cut === next && o.name === garment)) setGarment("M");
                }}>
                  {kind !== "sweatshirt" && <option value="kids">Barn</option>}
                  <option value="unisex">Vuxen (unisex)</option>
                </select>
              </label>
              <label>Storlek
                <select value={chosen.name} disabled={busy} onChange={e => setGarment(e.target.value)}>
                  {variants.map(o => <option key={o.size}>{o.name}</option>)}
                </select>
              </label>
            </div>
            {chosen.w && chosen.h && <p className="hint">Plaggets bredd × längd i cm: {(chosen.w / 10).toLocaleString("sv-SE")} × {(chosen.h / 10).toLocaleString("sv-SE")}</p>}
            </>)}
            <div className="shirt-colors" role="group" aria-label="Färg">
              {availableColors.map(id => (
                <button key={id} type="button" disabled={busy} aria-pressed={selectedColor === id} onClick={() => setProductColors(prev => ({ ...prev, [kind]: id }))}>
                  <span style={{ backgroundColor: id === "natural" ? "#dfcda6" : id === "red" ? "#be2536" : id }} />{colors[id]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="share-lead">Vi trycker schemat på tjockt affischpapper och skickar hem det.</p>
            <div className="poster-sizes-pick" role="group" aria-label="Storlek">
              {options.filter(o => !o.frame || o.frame === (chosen.frame ?? "black")).map(o => (
                <button key={o.size} type="button" disabled={busy} aria-pressed={size === o.size}
                  className="poster-size" onClick={() => setSize(o.size)}>
                  <span className={`poster-shape ${o.frame ? "a4 framed" : o.size}${landscape ? " landscape" : ""}`} aria-hidden />
                  <span className="poster-size-name">{o.frame ? "A4 med ram" : o.name}</span>
                  <span className="poster-size-dim">{o.size === "a2" ? "42 × 59,4 cm" : o.size === "a3" ? "30 × 42 cm" : "21 × 30 cm"}
                    {landscape ? ", liggande" : ", stående"}</span>
                  <span className="poster-size-price">{kronor(o.price)}</span>
                </button>
              ))}
            </div>
            {chosen.frame && <label className="frame-choice">Träram med plexiglas, färdigmonterad
              <select value={size} disabled={busy} onChange={e => setSize(e.target.value)}>
                {options.map(o => o.frame && <option key={o.size} value={o.size}>{frames[o.frame]}</option>)}
              </select>
            </label>}
          </>
        )}
          </div>
        </div>
        <div className="print-count">
          <label>Antal
            <select value={quantity} disabled={busy} onChange={e => setQuantity(Number(e.target.value))}>
              {Array.from({ length: MAX_QUANTITY }, (_, i) => <option key={i}>{i + 1}</option>)}
            </select>
          </label>
          <strong aria-live="polite">{quantity} × {kronor(chosen.price)} = {kronor(quantity * chosen.price)}</strong>
        </div>
        <p className="hint">Moms ingår. {triedStyle && `Stilen ${triedStyle} ingår i beställningen.`}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <PurchaseInfo />
        {existing > 0 && <p className="hint" role="status">{existing} st med det här schemat i varukorgen. Högst {MAX_QUANTITY} st per variant och schema.</p>}
        <div className="controls cart-actions">
          <button type="button" className="primary" onClick={addToCart} disabled={art === undefined || existing + quantity > MAX_QUANTITY}>
            Lägg i varukorgen
          </button>
          <button onClick={onClose}>Stäng</button>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
