"use client";

import type { Lang, ThemeId } from "@/lib/gameConfig";
import type { Mode } from "@/lib/modeTypes";
import { modeName, t } from "@/lib/i18n";

interface TopBarProps {
  lang: Lang;
  theme: ThemeId;
  muted: boolean;
  mode: Mode;
  onMode: (mode: Mode) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onOpenCollection: () => void;
  onOpenShop: () => void;
}

const MODE_ORDER: Mode[] = ["classic", "attack", "daily"];

export function TopBar({
  lang,
  theme,
  muted,
  mode,
  onMode,
  onToggleTheme,
  onToggleLang,
  onToggleMute,
  onOpenCollection,
  onOpenShop,
}: TopBarProps) {
  return (
    <header data-testid="top-bar" className="relative z-20 flex shrink-0 items-center gap-2 px-3 py-2.5 md:gap-4 md:px-5 md:py-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="grid h-10 w-10 shrink-0 place-items-center rounded-[13px] border border-[var(--edge)] text-[19px] shadow-[0_10px_26px_-14px_var(--accent)]"
          style={{
            background:
              "radial-gradient(circle at 30% 25%, color-mix(in srgb, var(--accent) 55%, transparent), transparent 70%), var(--panel)",
          }}
          aria-hidden
        >
          🕹️
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-extrabold leading-tight tracking-tight md:text-[17px]">
            {t(lang, "brand")}
          </h1>
          <div className="mt-0.5 hidden truncate text-[8.5px] font-bold tracking-[0.3em] text-[var(--ink-faint)] sm:block num">
            CLAWMASTER&nbsp;HK
          </div>
        </div>
      </div>

      <nav
        className="mx-auto hidden items-center gap-1 rounded-full border border-[var(--edge)] bg-[var(--panel-soft)] p-1 md:flex"
        aria-label={t(lang, "mode")}
      >
        {MODE_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            className="rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-all"
            style={
              id === mode
                ? {
                    background: "linear-gradient(135deg, var(--accent), color-mix(in srgb, var(--accent-3) 60%, var(--accent)))",
                    color: "var(--accent-ink)",
                    boxShadow: "0 8px 20px -10px var(--accent)",
                  }
                : { color: "var(--ink-dim)" }
            }
            onClick={() => onMode(id)}
            data-testid={`mode-${id}`}
          >
            {modeName(id, lang)}
          </button>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenShop}
          title={t(lang, "shop")}
          aria-label={t(lang, "shop")}
          data-testid="open-shop"
        >
          <span aria-hidden>🎁</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onOpenCollection}
          title={t(lang, "collection")}
          aria-label={t(lang, "collection")}
          data-testid="open-collection"
        >
          <span aria-hidden>🏆</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleMute}
          title={muted ? t(lang, "soundOff") : t(lang, "soundOn")}
          aria-label={muted ? t(lang, "soundOff") : t(lang, "soundOn")}
          data-testid="toggle-sound"
        >
          <span aria-hidden>{muted ? "🔇" : "🔊"}</span>
        </button>
        <button
          type="button"
          className="icon-btn hidden sm:inline-flex"
          onClick={onToggleTheme}
          title={t(lang, "theme")}
          aria-label={t(lang, "theme")}
          data-testid="toggle-theme"
        >
          <span aria-hidden>{theme === "neon" ? "🌙" : "☀️"}</span>
        </button>
        <button
          type="button"
          className="btn hidden h-[34px] min-w-[42px] px-2 text-[11px] sm:inline-flex"
          onClick={onToggleLang}
          aria-label={t(lang, "langLabel")}
          data-testid="toggle-lang"
        >
          {lang === "zh" ? "EN" : "中"}
        </button>
      </div>
    </header>
  );
}
