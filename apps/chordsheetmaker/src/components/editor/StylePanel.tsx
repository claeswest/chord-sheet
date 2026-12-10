"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ALL_FONTS, loadGoogleFont, loadStyleFonts, fontByStack, DEFAULT_STYLE, DEFAULT_BG_STYLE, STYLE_PRESETS, presetInUse } from "@/lib/songStyle";
import type { SongStyle, TextStyle } from "@/lib/songStyle";
import { compressImage } from "@clavos/core/image";
import { generateBackground } from "@/lib/generateBackground";
import { generateTextStyle } from "@/lib/generateTextStyle";

/** A background picture and where it came from. */
export interface Picture {
  image: string;
  source: SongStyle["backgroundSource"];
}

interface Props {
  style: SongStyle;
  onChange: (style: SongStyle) => void;
  /** Pictures this song had before the one it has now, newest first. */
  earlierPictures?: Picture[];
  songTitle?: string;
  songArtist?: string;
  lyricsText?: string;
  isLoggedIn?: boolean;
  activeTab?: "background" | "text";
  /** Styles the whole song — fonts, colours and a picture — in one go. */
  onStyleAll?: () => void;
  stylingAll?: boolean;
}

function TextSection({
  label,
  value,
  onChange,
}: {
  label: string;
  value: TextStyle;
  onChange: (v: TextStyle) => void;
}) {
  const currentFont = fontByStack(value.fontFamily ?? "");

  return (
    <div className="py-3 border-b border-zinc-100 last:border-0">
      <select
        value={currentFont.name}
        onChange={(e) => {
          const font = ALL_FONTS.find(f => f.name === e.target.value)!;
          loadGoogleFont(font.url);
          onChange({ ...value, fontFamily: font.stack });
        }}
        className="w-full text-xs border border-zinc-200 rounded px-2 py-1.5 outline-none focus:border-ink bg-white mb-2"
      >
        {ALL_FONTS.map(f => (
          <option key={f.name} value={f.name}>{f.name}</option>
        ))}
      </select>

      <div className="flex items-center gap-1.5">
        <label className="text-xs text-stone-500 shrink-0">Size</label>
        <input
          type="number"
          min={8}
          max={72}
          value={value.fontSize ?? 14}
          onChange={(e) => onChange({ ...value, fontSize: Number(e.target.value) })}
          className="w-14 text-xs border border-zinc-200 rounded px-2 py-1 outline-none focus:border-ink bg-white"
        />
        <button
          onClick={() => onChange({ ...value, bold: !value.bold })}
          className={`w-7 h-7 flex items-center justify-center rounded border text-xs font-bold transition-colors ${
            value.bold ? "bg-ink border-ink text-white" : "bg-white border-zinc-200 text-zinc-500 hover:border-ink/40"
          }`}
        >B</button>
        <button
          onClick={() => onChange({ ...value, italic: !value.italic })}
          className={`w-7 h-7 flex items-center justify-center rounded border text-xs italic transition-colors ${
            value.italic ? "bg-ink border-ink text-white" : "bg-white border-zinc-200 text-zinc-500 hover:border-ink/40"
          }`}
        >I</button>
        <span className="text-xs text-stone-500 ml-auto shrink-0">Color</span>
        <input
          type="color"
          value={value.color ?? "#000000"}
          onChange={(e) => onChange({ ...value, color: e.target.value })}
          className="w-7 h-7 rounded border border-zinc-200 cursor-pointer p-0.5"
          title={value.color ?? "#000000"}
        />
      </div>
    </div>
  );
}

const BG_STYLES = [
  { id: "abstract",      label: "Abstract",      emoji: "🎨" },
  { id: "dreamy",        label: "Dreamy",        emoji: "🌙" },
  { id: "cinematic",     label: "Cinematic",     emoji: "🎬" },
  { id: "watercolor",    label: "Watercolor",    emoji: "🖌️" },
  { id: "minimal",       label: "Minimal",       emoji: "⬜" },
  { id: "vintage",       label: "Vintage",       emoji: "📷" },
  { id: "bokeh",         label: "Bokeh",         emoji: "✨" },
  { id: "dramatic",      label: "Dramatic",      emoji: "🎭" },
  { id: "neon",          label: "Neon",          emoji: "💡" },
  { id: "pastel",        label: "Pastel",        emoji: "🌸" },
  { id: "retro",         label: "Retro",         emoji: "📼" },
  { id: "warm",          label: "Warm",          emoji: "🌟" },
  { id: "photoreal",     label: "Photo Real",    emoji: "🏞️" },
  { id: "lofi",          label: "Lo-Fi",         emoji: "🎧" },
  { id: "darkacademia",  label: "Dark Academia", emoji: "📚" },
  { id: "anime",         label: "Anime",         emoji: "⛩️" },
  { id: "ghibli",        label: "Ghibli",        emoji: "🍃" },
  { id: "oilpainting",   label: "Oil Paint",     emoji: "🖼️" },
  { id: "impressionist", label: "Impressionist", emoji: "🌊" },
  { id: "jazz",          label: "Jazz",          emoji: "🎷" },
  { id: "surreal",       label: "Surreal",       emoji: "🌀" },
  { id: "cosmic",        label: "Cosmic",        emoji: "🌌" },
  { id: "vaporwave",     label: "Vaporwave",     emoji: "🌆" },
  { id: "cyberpunk",     label: "Cyberpunk",     emoji: "🤖" },
  { id: "grunge",        label: "Grunge",        emoji: "🎸" },
  { id: "tropical",      label: "Tropical",      emoji: "🌴" },
  { id: "inkwash",       label: "Ink Wash",      emoji: "🖋️" },
  { id: "stainedglass",  label: "Stained Glass", emoji: "🪟" },
  { id: "doubleexposure",label: "Double Exposure",emoji: "📸" },
  { id: "glitch",        label: "Glitch",        emoji: "⚡" },
] as const;

type BgStyleId = (typeof BG_STYLES)[number]["id"];

export default function StylePanel({ style, onChange, earlierPictures = [], songTitle, songArtist, lyricsText, isLoggedIn = false, activeTab = "background", onStyleAll, stylingAll = false }: Props) {
  const tab = activeTab;
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [theme, setTheme] = useState("");
  const [showStylePopup, setShowStylePopup] = useState(false);
  const [bgLoading, setBgLoading] = useState(false);
  const [bgError, setBgError] = useState("");
  const [bgPrompt, setBgPrompt] = useState("");
  const [showBgPopup, setShowBgPopup] = useState(false);
  const [bgStyle, setBgStyle] = useState<BgStyleId>(DEFAULT_BG_STYLE);
  const [showStylePicker, setShowStylePicker] = useState(false);
  const [editingElement, setEditingElement] = useState<"title"|"artist"|"lyrics"|"chords"|"sections"|null>(null);
  const [imageSource, setImageSource] = useState<"ai"|"upload"|null>(null);
  const [bgMode, setBgMode] = useState<"ai"|"upload">("ai");
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const applyUploadedImage = async (dataUrl: string) => {
    const compressed = await compressImage(dataUrl);
    onChange({ ...style, backgroundImage: compressed, backgroundSource: "upload", overlayOpacity: style.overlayOpacity ?? 0.5 });
    setImageSource("upload");
  };

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (ev) => applyUploadedImage(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  // Paste image anywhere on the background tab
  const handlePaste = (e: React.ClipboardEvent) => {
    const item = Array.from(e.clipboardData.items).find(i => i.type.startsWith("image/"));
    if (item) { const file = item.getAsFile(); if (file) handleImageFile(file); }
  };

  const handleAiStyle = async () => {
    setAiLoading(true);
    setAiError("");
    setTheme("");
    const result = await generateTextStyle({ title: songTitle ?? "", artist: songArtist ?? "", lyrics: lyricsText ?? "" });
    setAiLoading(false);
    if (!result.ok) { setAiError(result.error); return; }
    onChange({ ...style, ...result.style, aiStyled: true });
    setTheme(result.theme);
    setShowStylePopup(true);
  };

  const handleAiBackground = async () => {
    setBgLoading(true);
    setBgError("");
    setBgPrompt("");
    const result = await generateBackground({
      title: songTitle ?? "", artist: songArtist ?? "", lyrics: lyricsText ?? "", bgStyle,
    });
    setBgLoading(false);
    if (!result.ok) { setBgError(result.error); return; }
    onChange({ ...style, backgroundImage: result.image, backgroundSource: "ai", overlayOpacity: style.overlayOpacity ?? 0.5 });
    setImageSource("ai");
    setBgPrompt(result.prompt);
    setShowBgPopup(true);
  };

  const removeBackground = () => { onChange({ ...style, backgroundImage: undefined, backgroundSource: undefined }); setBgPrompt(""); setImageSource(null); };
  const reset = () => { onChange(DEFAULT_STYLE); setTheme(""); setBgPrompt(""); };

  const bg = style.background ?? "#ffffff";
  const overlayOpacity = style.overlayOpacity ?? 0.5;
  const hasPicture = !!style.backgroundImage;
  const pictureSource = hasPicture ? (style.backgroundSource ?? imageSource) : null;

  // The presets show themselves in their own type; have it ready when the tab opens.
  useEffect(() => {
    if (tab === "text") STYLE_PRESETS.forEach((p) => loadStyleFonts(p.style));
  }, [tab]);

  return (
    <div className="flex-1 overflow-y-auto relative bg-paper">

      {/* ── Background style picker modal ── */}
      {showStylePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between" style={{ background: "#f2ecdf" }}>
              <div>
                <h2 className="text-sm font-semibold text-ink">Choose a background style</h2>
                <p className="text-xs mt-0.5 text-stone-600">AI will generate an image in this style</p>
              </div>
              <button onClick={() => setShowStylePicker(false)} aria-label="Close" className="text-stone-500 hover:text-ink transition-colors text-xl leading-none">×</button>
            </div>
            <div className="p-4 grid grid-cols-4 gap-2 max-h-[60vh] overflow-y-auto">
              {BG_STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => { setBgStyle(s.id); setShowStylePicker(false); }}
                  className={`flex flex-col items-center gap-1 px-2 py-3 rounded-xl border text-xs transition-colors ${
                    bgStyle === s.id
                      ? "border-ink bg-paper text-chord font-semibold"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-ink/40 hover:bg-paper"
                  }`}
                >
                  <span className="text-2xl leading-none">{s.emoji}</span>
                  <span className="leading-tight text-center">{s.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Style with AI popup ── */}
      {showStylePopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs overflow-hidden">
            {/* Colour preview strip using generated background + text colours */}
            <div
              className="w-full h-14 flex items-center justify-center gap-3 px-4"
              style={{ background: style.background ?? "#ffffff" }}
            >
              <span style={{ color: style.title?.color ?? "#18181b", fontFamily: style.title?.fontFamily, fontSize: 15, fontWeight: "bold" }}>
                {songTitle || "Title"}
              </span>
              <span style={{ color: style.lyrics?.color ?? "#27272a", fontFamily: style.lyrics?.fontFamily, fontSize: 12 }}>
                {songArtist || "Artist"}
              </span>
            </div>
            {/* Content */}
            <div className="px-4 py-4 space-y-3">
              {theme && (
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1">Style theme</p>
                  <p className="text-xs text-zinc-600 leading-relaxed italic">"{theme}"</p>
                </div>
              )}
              <div className="bg-paper border border-rule rounded-lg px-3 py-2.5">
                <p className="text-xs font-semibold text-chord mb-0.5">Fonts & colours updated</p>
                <p className="text-xs text-chord leading-snug">Head to the <span className="font-semibold">Text tab</span> to fine-tune fonts, sizes and colours to your liking.</p>
              </div>
              <button
                onClick={() => setShowStylePopup(false)}
                className="w-full bg-ink hover:bg-stone-700 text-white text-sm font-semibold py-2 rounded-xl transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Background generated popup ── */}
      {showBgPopup && style.backgroundImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xs overflow-hidden">
            {/* Image preview */}
            <div className="w-full h-32 overflow-hidden">
              <img src={style.backgroundImage} alt="Generated background" className="w-full h-full object-cover" />
            </div>
            {/* Content */}
            <div className="px-4 py-4 space-y-3">
              {bgPrompt && (
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wide mb-1.5">Background description</p>
                  <p className="text-sm text-zinc-600 leading-relaxed italic">"{bgPrompt}"</p>
                </div>
              )}
              <div className="bg-paper border border-rule rounded-lg px-3 py-3">
                <div className="flex justify-between items-center mb-1.5">
                  <p className="text-xs font-semibold text-chord">Dim background</p>
                  <span className="text-xs text-chord font-mono">{Math.round(overlayOpacity * 100)}%</span>
                </div>
                <input
                  type="range" min={0} max={100}
                  value={Math.round(overlayOpacity * 100)}
                  onChange={(e) => onChange({ ...style, overlayOpacity: Number(e.target.value) / 100 })}
                  className="w-full accent-ink"
                />
                <div className="flex justify-between mt-1.5">
                  <span className="text-xs text-chord">← Background visible</span>
                  <span className="text-xs text-chord">Text readable →</span>
                </div>
              </div>
              <button
                onClick={() => setShowBgPopup(false)}
                className="w-full bg-ink hover:bg-stone-700 text-white text-sm font-semibold py-2 rounded-xl transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── The whole look, from either tab ──
          Each tab's own AI button does half the job: fonts and colours here,
          a picture there. A picture alone, behind the default black type, is
          why first results looked washed out. */}
      {onStyleAll && (
        <div className="mx-4 mt-3 rounded-xl border border-rule bg-white px-3 py-2.5 flex items-center gap-3">
          <p className="flex-1 min-w-0 text-[11px] leading-snug text-stone-600">
            <strong className="font-semibold text-ink">Want the whole look?</strong>{" "}
            Fonts, colours and a picture together, made from your lyrics.
          </p>
          <button
            onClick={onStyleAll}
            disabled={stylingAll}
            className="shrink-0 text-xs font-semibold bg-ink text-paper hover:bg-stone-700 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50 disabled:cursor-wait"
          >
            {stylingAll ? "Styling…" : "Style it"}
          </button>
        </div>
      )}

      {/* ── Style with AI — shown on Text tab ── */}
      {tab === "text" && (
        <div className="px-4 pt-3 pb-1">
          <button
            onClick={handleAiStyle}
            disabled={aiLoading}
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-ink bg-white border border-ink/25 hover:border-ink/60 px-3 py-2.5 rounded-xl transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {aiLoading ? (
              <><svg className="w-3 h-3 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Styling…</>
            ) : "Restyle fonts & colours with AI"}
          </button>
          <p className="text-[11px] text-stone-500 leading-snug mt-1.5 text-center">
            The AI reads your lyrics and picks fonts, sizes &amp; colours to match the song&apos;s mood.
          </p>
          {aiError && <p className="text-xs text-red-500 mt-2">{aiError}</p>}
          <div className="flex items-center gap-2 mt-3">
            <div className="flex-1 h-px bg-zinc-200" />
            <span className="text-[10px] text-stone-500">or customise below</span>
            <div className="flex-1 h-px bg-zinc-200" />
          </div>
        </div>
      )}

      {/* ── Background tab ── */}
      <div
        className={tab !== "background" ? "hidden" : "px-4 py-3 space-y-4"}
        onPaste={handlePaste}
      >

          {/* ── Page color ── */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm px-3.5 py-3">
            <div className="flex items-center mb-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 flex-1">Page color</p>
              <span className="text-[11px] text-stone-500 font-mono">{bg}</span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {/* One-tap presets — paper tones first, stage-dark tones after */}
              {["#ffffff", "#faf6ee", "#f4f4f5", "#fdf2f8", "#e8eef7", "#1a1a2e", "#0f0c29", "#18181b"].map((c) => {
                const active = bg.toLowerCase() === c;
                return (
                  <button
                    key={c}
                    onClick={() => onChange({ ...style, background: c })}
                    title={c}
                    className={`w-7 h-7 rounded-full border transition-all hover:scale-110 ${
                      active ? "ring-2 ring-ink ring-offset-2 border-transparent" : "border-zinc-200"
                    }`}
                    style={{ background: c }}
                  />
                );
              })}
              {/* Custom — opens the native picker */}
              <button
                onClick={() => (document.getElementById("bg-color-input") as HTMLInputElement)?.click()}
                title="Custom color"
                className="w-7 h-7 rounded-full border border-zinc-200 transition-all hover:scale-110 shrink-0"
                style={{ background: "conic-gradient(#f87171, #fbbf24, #34d399, #60a5fa, #a78bfa, #f87171)" }}
              />
              <input id="bg-color-input" type="color" value={bg} onChange={(e) => onChange({ ...style, background: e.target.value })} className="sr-only" />
            </div>
          </div>

          {/* ── The picture the song has, and the ones it had before ──
              Its own card: preview, Dim and remove are about the picture that
              is there, not steps on the way to a new one. */}
          {(hasPicture || earlierPictures.length > 0) && (
            <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm px-3.5 py-3">
              {hasPicture && (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 mb-2">This picture</p>
                  <div className="relative overflow-hidden rounded-lg" style={{ height: 88 }}>
                    <img src={style.backgroundImage} alt="The song's background picture" className="w-full h-full object-cover" />
                    <button onClick={removeBackground} aria-label="Remove picture" title="Remove picture" className="absolute top-1.5 right-1.5 w-6 h-6 flex items-center justify-center bg-black/60 hover:bg-black/80 text-white rounded-lg text-base leading-none transition-colors">×</button>
                  </div>
                  <div className="mt-2.5 bg-zinc-50 rounded-lg px-3 py-2.5">
                    <div className="flex items-center mb-1.5">
                      <label htmlFor="bg-dim" className="text-xs text-zinc-500 flex-1">Dim</label>
                      <span className="text-xs font-mono text-zinc-500 tabular-nums">{Math.round(overlayOpacity * 100)}%</span>
                    </div>
                    <input id="bg-dim" type="range" min={0} max={100} value={Math.round(overlayOpacity * 100)} onChange={(e) => onChange({ ...style, overlayOpacity: Number(e.target.value) / 100 })} className="w-full accent-ink" />
                    <div className="flex justify-between mt-1">
                      <span className="text-[10px] text-stone-500">← Show image</span>
                      <span className="text-[10px] text-stone-500">Readable text →</span>
                    </div>
                  </div>
                </>
              )}

              {/* A new picture replaces the one in use, and Undo does not reach
                  the look, so the ones it replaced wait here. */}
              {earlierPictures.length > 0 && (
                <div className={hasPicture ? "mt-3 pt-3 border-t border-zinc-100" : ""}>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 mb-2">Earlier pictures</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {earlierPictures.map((picture, i) => (
                      <button
                        key={i}
                        onClick={() => onChange({ ...style, backgroundImage: picture.image, backgroundSource: picture.source, overlayOpacity: style.overlayOpacity ?? 0.5 })}
                        aria-label={`Bring back earlier picture ${i + 1}`}
                        title="Bring this picture back"
                        className="h-12 overflow-hidden rounded-md border border-zinc-200 hover:border-ink/60 hover:scale-105 transition-all"
                      >
                        <img src={picture.image} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                  <p className="text-[10px] text-stone-500 mt-1.5">Click one to bring it back. Kept until you leave this page.</p>
                </div>
              )}
            </div>
          )}

          {/* ── A new picture: made by AI, or their own ── */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm overflow-hidden">
            <div className="px-3.5 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500 mb-2">{hasPicture ? "New picture" : "Add a picture"}</p>
              <div className="flex rounded-xl border border-zinc-200 bg-zinc-100 p-1">
                <button onClick={() => setBgMode("ai")} aria-pressed={bgMode === "ai"}
                  className={`flex-1 text-xs font-semibold py-1.5 rounded-lg transition-all ${bgMode === "ai" ? "bg-white text-chord shadow-sm" : "text-zinc-500 hover:text-zinc-700"}`}
                >Generate with AI</button>
                <button onClick={() => setBgMode("upload")} aria-pressed={bgMode === "upload"}
                  className={`flex-1 text-xs font-semibold py-1.5 rounded-lg transition-all ${bgMode === "upload" ? "bg-white text-chord shadow-sm" : "text-zinc-500 hover:text-zinc-700"}`}
                >
                  <span className="flex items-center justify-center gap-1">
                    <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M13.5 12h.008v.008H13.5V12zm-4.5 4.5h.008v.008H9V16.5zM3.75 20.25h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12.75c0 .828.672 1.5 1.5 1.5z" />
                    </svg>
                    Upload image
                  </span>
                </button>
              </div>
            </div>

            {bgMode === "ai" && (
              <>
                {/* Step 1 — choose a style */}
                <div className="px-3.5 pt-3 pb-1.5 flex items-center gap-1.5">
                  <span className="w-4 h-4 rounded-full bg-paper-deep text-chord text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                  <span className="text-[11px] font-medium text-zinc-500">Choose a look for your background</span>
                </div>
                <button onClick={() => setShowStylePicker(true)}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 mb-1 hover:bg-paper transition-colors text-left"
                >
                  <span className="text-lg leading-none shrink-0">{BG_STYLES.find(s => s.id === bgStyle)?.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[10px] uppercase tracking-wide text-stone-500">Image style</span>
                    <span className="block text-sm font-semibold text-zinc-800">{BG_STYLES.find(s => s.id === bgStyle)?.label}</span>
                  </span>
                  <svg className="w-4 h-4 text-stone-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" /></svg>
                </button>

                {/* Step 2 — generate (primary action) */}
                <div className="border-t border-zinc-100 px-3.5 pt-2 pb-3">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-4 h-4 rounded-full bg-paper-deep text-chord text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                    <span className="text-[11px] font-medium text-zinc-500">
                      {hasPicture ? "Generate it — the current one is kept" : "Generate it with AI"}
                    </span>
                  </div>
                  <button onClick={handleAiBackground} disabled={bgLoading}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-ink/25 hover:border-ink/60 text-ink text-sm font-semibold transition-colors disabled:opacity-40"
                  >
                    {bgLoading
                      ? <><svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/></svg>Generating…</>
                      : pictureSource === "upload" ? "Replace with an AI picture"
                      : hasPicture ? "Generate a new picture"
                      : "Generate background image"}
                  </button>
                </div>
              </>
            )}

            {bgMode === "upload" && (
              <>
                <div
                  onClick={() => (document.getElementById("bg-upload-input") as HTMLInputElement)?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); const file = e.dataTransfer.files[0]; if (file) handleImageFile(file); }}
                  className={`mx-3.5 my-3 rounded-xl border-2 border-dashed cursor-pointer transition-all flex items-center gap-3 px-4 py-3 ${
                    dragOver ? "border-ink bg-paper scale-[0.98]" : "border-zinc-200 hover:border-ink/40 hover:bg-paper"
                  }`}
                >
                  <svg className={`w-5 h-5 shrink-0 ${dragOver ? "text-chord" : "text-stone-400"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    {dragOver
                      ? <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                      : <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909M13.5 12h.008v.008H13.5V12zm-4.5 4.5h.008v.008H9V16.5zM3.75 20.25h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12.75c0 .828.672 1.5 1.5 1.5z" />
                    }
                  </svg>
                  <div>
                    <p className="text-xs font-semibold text-zinc-600">
                      {dragOver ? "Drop to use this image" : hasPicture ? "Replace with your own image" : "Drop or click to browse"}
                    </p>
                    <p className="text-[10px] text-stone-500 mt-0.5">
                      {hasPicture ? "The one you have is kept above. " : ""}Also supports Ctrl+V paste
                    </p>
                  </div>
                </div>
                <input id="bg-upload-input" type="file" accept="image/*" className="sr-only"
                  onChange={(e) => { const file = e.target.files?.[0]; if (file) handleImageFile(file); e.target.value = ""; }}
                />
              </>
            )}
          </div>

          {bgError && <p className="text-xs text-red-500">{bgError}</p>}

          {/* Guest notice — harmonized with the rest of the signup nudges */}
          {!isLoggedIn && (
            <div className="rounded-xl border border-rule bg-paper px-3 py-3">
              <div className="flex items-start gap-2 mb-2.5">
                <svg className="w-4 h-4 text-chord shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2ZM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5Z"/>
                </svg>
                <div>
                  <p className="text-xs font-semibold text-ink leading-snug">Your picture is saved on this device only</p>
                  <p className="text-[11px] text-stone-600 leading-snug mt-0.5">Create a free account to keep it, and your songs, everywhere.</p>
                </div>
              </div>
              <Link
                href="/login?next=/songs&from=save"
                className="flex items-center justify-center gap-1 w-full bg-ink hover:bg-stone-700 text-white text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors"
              >
                Create free account
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 12h12" /></svg>
              </Link>
            </div>
          )}
      </div>

      {/* ── Text tab ── */}
      {tab === "text" && (() => {
        const ELEMENTS = [
          { key: "title"    as const, label: "Title",    value: style.title,                          set: (v: TextStyle) => onChange({ ...style, title: v }) },
          { key: "artist"   as const, label: "Artist",   value: style.artist ?? DEFAULT_STYLE.artist!, set: (v: TextStyle) => onChange({ ...style, artist: v }) },
          { key: "lyrics"   as const, label: "Lyrics",   value: style.lyrics,                         set: (v: TextStyle) => onChange({ ...style, lyrics: v }) },
          { key: "chords"   as const, label: "Chords",   value: style.chords,                         set: (v: TextStyle) => onChange({ ...style, chords: v }) },
          { key: "sections" as const, label: "Sections", value: style.section ?? DEFAULT_STYLE.section!, set: (v: TextStyle) => onChange({ ...style, section: v }) },
        ];
        const active = ELEMENTS.find(e => e.key === editingElement);
        return (
          <>
            {/* ── Text style editor modal ── */}
            {editingElement && active && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
                  {/* Header */}
                  <div className="px-5 py-4 flex items-center justify-between" style={{ background: "#f2ecdf" }}>
                    <h2 className="text-sm font-semibold text-ink">{active.label}</h2>
                    <button onClick={() => setEditingElement(null)} aria-label="Close" className="text-stone-500 hover:text-ink transition-colors text-xl leading-none">×</button>
                  </div>
                  {/* Controls */}
                  <div className="px-5 py-4">
                    <TextSection label={active.label} value={active.value} onChange={active.set} />
                    {editingElement === "title" && (
                      <div className="mt-3 pt-3 border-t border-zinc-100">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-stone-500 shrink-0">Align</span>
                          <div className="flex rounded border border-zinc-200 overflow-hidden">
                            {(["left", "center"] as const).map((a) => (
                              <button key={a} onClick={() => onChange({ ...style, titleAlign: a })}
                                className={`px-2.5 py-1 text-xs transition-colors ${(style.titleAlign ?? "center") === a ? "bg-ink text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                              >{a === "left" ? "Left" : "Center"}</button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {editingElement === "chords" && (
                      <div className="mt-3 pt-3 border-t border-zinc-100">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-medium text-zinc-600">Real Book style</span>
                            <p className="text-[11px] text-stone-500 mt-0.5">Jazz lead-sheet look — raised superscript extensions (E♭<sup>ma7</sup>)</p>
                          </div>
                          <button onClick={() => onChange({ ...style, jazzChords: !style.jazzChords })}
                            className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${style.jazzChords ? "bg-ink" : "bg-zinc-200"}`}
                          >
                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${style.jazzChords ? "translate-x-4" : "translate-x-0"}`} />
                          </button>
                        </div>
                      </div>
                    )}
                    {editingElement === "sections" && (
                      <div className="mt-3 pt-3 border-t border-zinc-100 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-stone-500 shrink-0">Align</span>
                          <div className="flex rounded border border-zinc-200 overflow-hidden">
                            {(["left", "center"] as const).map((a) => (
                              <button key={a} onClick={() => onChange({ ...style, sectionAlign: a })}
                                className={`px-2.5 py-1 text-xs transition-colors ${(style.sectionAlign ?? "left") === a ? "bg-ink text-white" : "bg-white text-zinc-500 hover:bg-zinc-50"}`}
                              >{a === "left" ? "Left" : "Center"}</button>
                            ))}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-stone-500 shrink-0">Divider line</span>
                          <button onClick={() => onChange({ ...style, sectionDivider: !(style.sectionDivider ?? true) })}
                            className={`w-9 h-5 rounded-full transition-colors relative shrink-0 ${(style.sectionDivider ?? true) ? "bg-ink" : "bg-zinc-200"}`}
                          >
                            <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${(style.sectionDivider ?? true) ? "translate-x-4" : "translate-x-0"}`} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="px-5 pb-4">
                    <button onClick={() => setEditingElement(null)}
                      className="w-full bg-ink hover:bg-stone-700 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors"
                    >Done</button>
                  </div>
                </div>
              </div>
            )}

            {/* ── Presets ── */}
            <div className="px-4 pt-3 pb-1">
              <p className="text-[11px] font-semibold text-stone-500 uppercase tracking-widest mb-2">Presets</p>
              <div className="grid grid-cols-3 gap-2">
                {STYLE_PRESETS.map((p) => {
                  const inUse = presetInUse(style, p);
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        // Pre-load any web fonts the preset uses so the preview updates instantly.
                        loadStyleFonts(p.style);
                        onChange({ ...style, ...p.style });
                      }}
                      aria-pressed={inUse}
                      className={`group flex flex-col items-stretch gap-1.5 rounded-xl border bg-white p-1.5 transition-all ${
                        inUse ? "border-chord ring-2 ring-chord/25" : "border-zinc-200/80 hover:border-ink/40 hover:-translate-y-0.5 hover:shadow-sm"
                      }`}
                      title={`Apply the ${p.label} style`}
                    >
                      {/* A specimen: the preset's title face and colour on its
                          page colour, with a chord beside it. */}
                      <span
                        aria-hidden
                        className="relative h-12 rounded-md border flex items-center justify-center gap-1.5"
                        style={{ background: p.style.background ?? "#ffffff", borderColor: "rgba(28,25,23,0.12)" }}
                      >
                        <span style={{
                          fontFamily: p.style.title?.fontFamily,
                          color: p.style.title?.color ?? "#18181b",
                          fontWeight: p.style.title?.bold === false ? 400 : 700,
                          fontStyle: p.style.title?.italic ? "italic" : "normal",
                          fontSize: 20,
                          lineHeight: 1,
                        }}>Aa</span>
                        <span style={{
                          fontFamily: p.style.chords?.fontFamily,
                          color: p.style.chords?.color ?? "#1c4a94",
                          fontWeight: 700,
                          fontSize: 12,
                          lineHeight: 1,
                        }}>G7</span>
                        {/* The one the song is wearing, said with more than a border. */}
                        {inUse && (
                          <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-chord text-white text-[9px] font-bold shadow-sm">✓</span>
                        )}
                      </span>
                      <span className={`text-xs font-semibold text-center ${inUse ? "text-chord" : "text-stone-700"}`}>{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Compact preview rows ── */}
            <div className="px-4 py-2">
              <div className="rounded-2xl border border-zinc-200/80 bg-white shadow-sm overflow-hidden">
                {ELEMENTS.map(e => {
                  const font = fontByStack(e.value.fontFamily ?? "");
                  const color = e.value.color ?? "#000000";
                  return (
                    <button key={e.key} onClick={() => setEditingElement(e.key)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 border-b border-zinc-100 last:border-0 hover:bg-paper transition-colors group text-left"
                    >
                      {/* "Aa" chip — the font and colour on the song's own page colour.
                          It used to sit on white, or on a stock dark navy for
                          light colours, so it showed a pairing the song never
                          had; this one also shows when a colour won't read. */}
                      <span
                        className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                        style={{ background: bg, borderColor: "rgba(28,25,23,0.14)" }}
                      >
                        <span style={{
                          fontFamily: e.value.fontFamily,
                          fontSize: 15,
                          color,
                          fontWeight: e.value.bold ? "700" : "400",
                          fontStyle: e.value.italic ? "italic" : "normal",
                          lineHeight: 1,
                        }}>Aa</span>
                      </span>
                      <span className="flex-1 min-w-0">
                        <span
                          className="block truncate text-sm font-semibold text-zinc-800"
                          style={{
                            fontFamily: e.value.fontFamily,
                            fontStyle: e.value.italic ? "italic" : "normal",
                          }}
                        >{e.label}</span>
                        <span className="block text-[10px] text-stone-500 truncate mt-0.5">{font.name} · {e.value.fontSize ?? 14}px</span>
                      </span>
                      <span className="text-[10px] text-stone-500 font-mono shrink-0">{color}</span>
                      <span className="text-sm text-stone-500 group-hover:text-ink group-hover:translate-x-0.5 transition-all shrink-0 px-1">›</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-4 pb-4 pt-2">
              {confirmReset ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-xs text-stone-600">Back to the default look? This also removes the background.</span>
                  <button
                    onClick={() => { reset(); setConfirmReset(false); }}
                    className="text-xs font-semibold text-white bg-red-500 hover:bg-red-600 transition-colors px-3 py-1.5 rounded-lg shrink-0"
                  >Reset</button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="text-xs text-stone-500 hover:text-zinc-600 transition-colors shrink-0"
                  >Cancel</button>
                </div>
              ) : (
                <button onClick={() => setConfirmReset(true)} className="text-xs text-stone-500 hover:text-zinc-600 transition-colors">
                  Restore the default look
                </button>
              )}
            </div>
          </>
        );
      })()}
    </div>
  );
}
