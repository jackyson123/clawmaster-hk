"use client";

import type { GameEvent, RunSummary } from "@/game/ClawGame";
import { MODES, SHOP_ITEMS, type Lang, type ThemeId } from "@/lib/gameConfig";
import type { Mode } from "@/lib/modeTypes";
import { getPlushie, PLUSHIES } from "@/lib/plushies";
import { modeDesc, modeName, plushieName, t } from "@/lib/i18n";

/* ------------------------------------------------------------------ */

interface StartOverlayProps {
  lang: Lang;
  mode: Mode;
  onMode: (mode: Mode) => void;
  onStart: () => void;
}

export function StartOverlay({ lang, mode, onMode, onStart }: StartOverlayProps) {
  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-gradient-to-b from-black/55 via-black/40 to-black/70 p-3">
      <div className="panel w-full max-w-[440px] p-4 md:p-5">
        <div className="text-center">
          <div className="text-[9px] font-bold tracking-[0.38em] text-[var(--ink-faint)] num">CLAWMASTER HK</div>
          <h2 className="mt-1 text-[25px] font-extrabold leading-tight" style={{ letterSpacing: "-0.02em" }}>
            {t(lang, "brand")}
          </h2>
          <p className="mt-1 text-[11px] text-[var(--ink-dim)]">{t(lang, "tagline")}</p>
        </div>

        <div className="mt-3.5 flex flex-col gap-1.5">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onMode(item.id)}
              className="flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all"
              style={{
                borderColor: item.id === mode ? "var(--accent)" : "var(--edge)",
                background:
                  item.id === mode
                    ? "color-mix(in srgb, var(--accent) 15%, transparent)"
                    : "var(--panel-soft)",
              }}
              data-testid={`overlay-mode-${item.id}`}
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[13px] font-bold"
                style={{
                  background: `color-mix(in srgb, ${item.accent} 24%, transparent)`,
                  color: item.id === mode ? "var(--ink)" : "var(--ink-dim)",
                }}
                aria-hidden
              >
                {item.id === "classic" ? "🕹️" : item.id === "attack" ? "⏱️" : "📅"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-bold">{modeName(item.id, lang)}</span>
                <span className="block truncate text-[10px] text-[var(--ink-faint)]">{modeDesc(item.id, lang)}</span>
              </span>
              {item.id === mode && <span className="chip text-[9px]">{t(lang, "selected")}</span>}
            </button>
          ))}
        </div>

        <button type="button" className="btn btn-primary mt-3.5 h-11 w-full text-[15px]" onClick={onStart} data-testid="start-game">
          {t(lang, "start")}
        </button>

        <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
          <div className="panel-flat px-1 py-1.5 text-[9px] leading-tight text-[var(--ink-faint)]">
            <div className="text-[13px]" aria-hidden>⌨️</div>
            {t(lang, "howToMove")}
          </div>
          <div className="panel-flat px-1 py-1.5 text-[9px] leading-tight text-[var(--ink-faint)]">
            <div className="text-[13px]" aria-hidden>🔻</div>
            {t(lang, "howToDrop")}
          </div>
          <div className="panel-flat px-1 py-1.5 text-[9px] leading-tight text-[var(--ink-faint)]">
            <div className="text-[13px]" aria-hidden>🎥</div>
            {t(lang, "howToAlign")}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface SummaryOverlayProps {
  summary: RunSummary;
  lang: Lang;
  onAgain: () => void;
  onModes: () => void;
  onCollection: () => void;
}

export function SummaryOverlay({ summary, lang, onAgain, onModes, onCollection }: SummaryOverlayProps) {
  const accuracy = summary.grabs > 0 ? Math.round((summary.wins / summary.grabs) * 100) : 0;

  return (
    <div className="absolute inset-0 z-30 grid place-items-center overflow-y-auto bg-gradient-to-b from-black/60 via-black/45 to-black/75 p-3">
      <div className="panel w-full max-w-[420px] p-4 md:p-5" data-testid="summary">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="text-[9px] font-bold tracking-[0.3em] text-[var(--ink-faint)] num">
              {modeName(summary.mode, lang).toUpperCase()}
            </div>
            <h2 className="mt-1 text-[20px] font-extrabold leading-tight">
              {summary.cleared ? t(lang, "cleared") : t(lang, "summary")}
            </h2>
          </div>
          {(summary.bestAttack || summary.dailyBest) && (
            <span
              className="chip text-[9px]"
              style={{ color: "var(--gold)", borderColor: "color-mix(in srgb, var(--gold) 50%, transparent)" }}
            >
              ★ {t(lang, "newRecord")}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="panel-flat px-2 py-2 text-center">
            <div className="eyebrow text-[8px]">{t(lang, "score")}</div>
            <div className="num mt-0.5 text-[20px] font-bold" style={{ color: "var(--gold)" }} data-testid="summary-score">
              {summary.score}
            </div>
          </div>
          <div className="panel-flat px-2 py-2 text-center">
            <div className="eyebrow text-[8px]">{t(lang, "grabs")}</div>
            <div className="num mt-0.5 text-[20px] font-bold">{summary.grabs}</div>
          </div>
          <div className="panel-flat px-2 py-2 text-center">
            <div className="eyebrow text-[8px]">{t(lang, "accuracy")}</div>
            <div className="num mt-0.5 text-[20px] font-bold">{accuracy}%</div>
          </div>
        </div>

        <div className="mt-3">
          <div className="eyebrow text-[9px]">{t(lang, "prizeLog")}</div>
          {summary.prizes.length === 0 ? (
            <p className="mt-1 text-[11px] text-[var(--ink-faint)]">{t(lang, "noPrize")}</p>
          ) : (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {summary.prizes.map(({ id, count }) => {
                const def = getPlushie(id);
                return (
                  <span key={id} className="chip text-[10px]">
                    <span aria-hidden>{def.glyph}</span>
                    {plushieName(def, lang)}
                    {count > 1 ? ` ×${count}` : ""}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {summary.mode === "daily" && (
          <p className="mt-2 text-[10px] text-[var(--ink-faint)]">{plushieCountLine(summary, lang)}</p>
        )}

        <div className="mt-3.5 flex gap-2">
          <button type="button" className="btn btn-primary h-10 flex-1 text-[13px]" onClick={onAgain} data-testid="play-again">
            {t(lang, "again")}
          </button>
          <button type="button" className="btn h-10 px-3 text-[12px]" onClick={onModes} data-testid="back-modes">
            {t(lang, "backToModes")}
          </button>
          <button type="button" className="icon-btn h-10 w-10" onClick={onCollection} aria-label={t(lang, "collection")}>
            <span aria-hidden>🏆</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function plushieCountLine(summary: RunSummary, lang: Lang): string {
  const total = summary.prizes.reduce((sum, p) => sum + p.count, 0);
  const best = summary.dailyBest ? ` · ${t(lang, "dailyBest").replace("{n}", String(summary.tokensUsed))}` : "";
  return `${total}/${PLUSHIES.length} · ${t(lang, "tokensUsed").replace("{n}", String(summary.tokensUsed))}${best}`;
}

/* ------------------------------------------------------------------ */

interface ToastStackProps {
  toasts: GameEvent[];
  lang: Lang;
}

const KIND_ICON: Record<GameEvent["kind"], string> = {
  win: "🎉",
  slip: "💫",
  miss: "😅",
  pity: "🔒",
  info: "ℹ️",
  end: "🏁",
  refill: "🪙",
  start: "▶",
  clear: "✨",
  boost: "🎁",
};

export function ToastStack({ toasts }: ToastStackProps) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex flex-col items-center gap-1.5 px-3">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast flex items-center gap-2 rounded-full border px-3 py-1.5 shadow-lg backdrop-blur-md"
          style={{
            borderColor:
              toast.kind === "win" || toast.kind === "clear"
                ? "color-mix(in srgb, var(--gold) 55%, transparent)"
                : "var(--edge)",
            background: "color-mix(in srgb, var(--panel-solid) 92%, transparent)",
          }}
          data-testid={`toast-${toast.kind}`}
        >
          <span className="text-[13px]" aria-hidden>
            {KIND_ICON[toast.kind]}
          </span>
          <span className="text-[11.5px] font-bold">
            {toast.title}
            {toast.detail ? <span className="ml-1.5 font-normal text-[var(--ink-dim)]">{toast.detail}</span> : null}
          </span>
          {typeof toast.points === "number" && (
            <span className="num text-[10px] font-bold" style={{ color: "var(--gold)" }}>
              +{toast.points}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface ShopSheetProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  children: React.ReactNode;
}

export function ShopSheet({ open, lang, onClose, children }: ShopSheetProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm md:hidden" role="dialog" aria-modal="true" aria-label={t(lang, "shop")}>
      <button type="button" className="absolute inset-0" aria-label={t(lang, "close")} onClick={onClose} />
      <div className="sheet relative z-10 max-h-[80dvh] w-full overflow-y-auto scroll-thin rounded-t-[26px] p-3">
        {children}
        <p className="mt-2 text-center text-[10px] text-[var(--ink-faint)]">
          {SHOP_ITEMS.map((i) => (lang === "zh" ? i.nameZh : i.nameEn)).join(" · ")}
        </p>
        <button type="button" className="btn mt-2 h-10 w-full text-[12px]" onClick={onClose}>
          {t(lang, "close")}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

interface ModeSheetProps {
  open: boolean;
  lang: Lang;
  mode: Mode;
  theme: ThemeId;
  onMode: (mode: Mode) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onClose: () => void;
}

export function ModeSheet({ open, lang, mode, theme, onMode, onToggleTheme, onToggleLang, onClose }: ModeSheetProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={t(lang, "chooseMode")}>
      <button type="button" className="absolute inset-0" aria-label={t(lang, "close")} onClick={onClose} />
      <div className="sheet panel relative z-10 w-full max-w-[420px] p-4">
        <h2 className="text-[16px] font-extrabold">{t(lang, "chooseMode")}</h2>
        <div className="mt-3 flex flex-col gap-2">
          {MODES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onMode(item.id);
                onClose();
              }}
              className="rounded-xl border px-3 py-2.5 text-left"
              style={{
                borderColor: item.id === mode ? "var(--accent)" : "var(--edge)",
                background: item.id === mode ? "color-mix(in srgb, var(--accent) 14%, transparent)" : "var(--panel-soft)",
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold">{modeName(item.id, lang)}</span>
                {item.id === mode && <span className="chip text-[9px]">{t(lang, "selected")}</span>}
              </div>
              <p className="mt-0.5 text-[10px] text-[var(--ink-faint)]">{modeDesc(item.id, lang)}</p>
            </button>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn flex-1" onClick={onToggleTheme}>
            <span aria-hidden>{theme === "neon" ? "🌙" : "☀️"}</span>
            {t(lang, "theme")}
          </button>
          <button type="button" className="btn flex-1" onClick={onToggleLang}>
            {lang === "zh" ? "English" : "繁體中文"}
          </button>
        </div>
        <button type="button" className="btn mt-2 w-full" onClick={onClose}>
          {t(lang, "close")}
        </button>
      </div>
    </div>
  );
}
