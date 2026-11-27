"use client";

import { useEffect, useRef, useState } from "react";
import { PLUSHIES, getPlushie } from "@/lib/plushies";
import type { Lang, ThemeId } from "@/lib/gameConfig";
import { TurntableViewer } from "@/lib/scene/sceneController";
import { plushieName, rarityLabel, t } from "@/lib/i18n";

interface CollectionModalProps {
  open: boolean;
  lang: Lang;
  theme: ThemeId;
  collection: Record<string, number>;
  activeId: string;
  onActive: (id: string) => void;
  onClose: () => void;
  onReset: () => void;
}

const RARITY_COLOR: Record<string, string> = {
  common: "var(--ink-dim)",
  rare: "var(--accent-2)",
  secret: "var(--gold)",
};

export function CollectionModal({
  open,
  lang,
  theme,
  collection,
  activeId,
  onActive,
  onClose,
  onReset,
}: CollectionModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const owned = PLUSHIES.filter((p) => (collection[p.id] ?? 0) > 0).length;
  const def = getPlushie(activeId || PLUSHIES[0].id);
  const isOwned = (collection[def.id] ?? 0) > 0;

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const viewer = new TurntableViewer(canvasRef.current, def.id, theme);
    const onResize = () => viewer.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      viewer.dispose();
    };
  }, [open, def.id, theme]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={t(lang, "collection")}>
      <button type="button" className="absolute inset-0 cursor-default" aria-label={t(lang, "close")} onClick={onClose} />
      <div className="sheet panel relative z-10 max-h-[92dvh] w-full max-w-4xl overflow-y-auto scroll-thin rounded-b-none rounded-t-[26px] p-4 md:max-h-[86vh] md:rounded-[26px] md:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-extrabold">{t(lang, "collection")}</h2>
            <p className="mt-0.5 text-[11px] text-[var(--ink-faint)]">
              {t(lang, "collectionProgress")} {owned}/{PLUSHIES.length}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={t(lang, "close")} data-testid="collection-close">
            <span aria-hidden>✕</span>
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[var(--edge)] bg-[var(--panel-flat)]">
              <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/30 px-2 py-1 text-[9px] text-white/80 md:text-[var(--ink-faint)] md:bg-transparent">
                {t(lang, "viewHint")}
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-center gap-2">
                <h3 className="text-[15px] font-extrabold">{plushieName(def, lang)}</h3>
                <span
                  className="chip num text-[9px]"
                  style={{ color: RARITY_COLOR[def.rarity], borderColor: `color-mix(in srgb, ${RARITY_COLOR[def.rarity]} 45%, transparent)` }}
                >
                  {rarityLabel(def.rarity, lang)}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                <div className="panel-flat px-2 py-1.5">
                  <div className="eyebrow text-[8px]">{t(lang, "weight")}</div>
                  <div className="num text-[12px] font-bold">{def.weight}g</div>
                </div>
                <div className="panel-flat px-2 py-1.5">
                  <div className="eyebrow text-[8px]">{t(lang, "points")}</div>
                  <div className="num text-[12px] font-bold" style={{ color: "var(--gold)" }}>
                    {def.points}
                  </div>
                </div>
                <div className="panel-flat px-2 py-1.5">
                  <div className="eyebrow text-[8px]">{t(lang, "won")}</div>
                  <div className="num text-[12px] font-bold">{collection[def.id] ?? 0}</div>
                </div>
              </div>
              <p className="mt-2 text-[10px] leading-snug text-[var(--ink-faint)]">
                {isOwned ? t(lang, "turntable") : t(lang, "lock")}
                {def.rarity === "secret" ? ` · ${t(lang, "secretHint")}` : ""}
              </p>
            </div>
          </div>

          <div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {PLUSHIES.map((p) => {
                const count = collection[p.id] ?? 0;
                const selected = p.id === def.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onActive(p.id)}
                    className="relative flex flex-col items-center gap-1 rounded-xl border p-2 transition-all"
                    style={{
                      borderColor: selected
                        ? "var(--accent)"
                        : count > 0
                          ? `color-mix(in srgb, ${RARITY_COLOR[p.rarity]} 40%, transparent)`
                          : "var(--edge)",
                      background: selected ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "var(--panel-soft)",
                      opacity: count > 0 ? 1 : 0.55,
                    }}
                    data-testid={`shelf-${p.id}`}
                  >
                    <span className="text-[22px]" aria-hidden style={{ filter: count > 0 ? "none" : "grayscale(1)" }}>
                      {count > 0 ? p.glyph : "🔒"}
                    </span>
                    <span className="line-clamp-1 text-[9px] font-bold leading-tight">{plushieName(p, lang)}</span>
                    {count > 1 && (
                      <span className="num absolute right-1 top-1 rounded-full px-1 text-[8px] font-bold" style={{ background: "var(--accent)", color: "var(--accent-ink)" }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] text-[var(--ink-faint)]">{t(lang, "secretHint")}</p>
              <button
                type="button"
                className="btn text-[10px]"
                style={{ color: confirmReset ? "var(--bad)" : "var(--ink-dim)" }}
                onClick={() => {
                  if (confirmReset) {
                    onReset();
                    setConfirmReset(false);
                  } else {
                    setConfirmReset(true);
                  }
                }}
                data-testid="reset-progress"
              >
                {confirmReset ? t(lang, "resetConfirm") : t(lang, "reset")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
