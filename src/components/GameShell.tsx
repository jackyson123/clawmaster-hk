"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CollectionModal } from "./CollectionModal";
import { GameStage } from "./GameStage";
import { HudPanel } from "./HudPanel";
import { MobileDock } from "./MobileDock";
import { ModeSheet, ShopSheet, StartOverlay, SummaryOverlay, ToastStack } from "./Overlays";
import { ShopPanel } from "./ShopPanel";
import { TopBar } from "./TopBar";
import { TrophyRail } from "./TrophyRail";
import type { GameApi } from "./types";
import type { GameEvent, HudState, RunSummary } from "@/game/ClawGame";
import { EMPTY_BOOSTS, type BoostKey, type Lang, type ThemeId } from "@/lib/gameConfig";
import type { Mode, ViewPreset } from "@/lib/modeTypes";
import { modeName, t } from "@/lib/i18n";
import { clearSave, defaultSave, readSave, writeSave, type SaveState } from "@/lib/storage";

const DEFAULT_HUD: HudState = {
  phase: "ready",
  running: false,
  tokens: 5,
  tokensUsed: 0,
  score: 0,
  timeLeft: null,
  pity: 0,
  prizesLeft: 12,
  totalPrizes: 12,
  targetId: null,
  targetName: null,
  grip: null,
  swing: 0,
  boosts: { ...EMPTY_BOOSTS },
  combo: 0,
  cleared: false,
  view: "front",
  points: 0,
  collection: 0,
};

type Sheet = "none" | "shop" | "modes" | "collection";

export function GameShell() {
  const [lang, setLang] = useState<Lang>("zh");
  const [theme, setTheme] = useState<ThemeId>("neon");
  const [muted, setMuted] = useState(false);
  const [mode, setMode] = useState<Mode>("classic");
  const [view, setView] = useState<ViewPreset>("front");
  const [save, setSave] = useState<SaveState>(() => defaultSave());
  const [hud, setHud] = useState<HudState>(DEFAULT_HUD);
  const [toasts, setToasts] = useState<GameEvent[]>([]);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [sheet, setSheet] = useState<Sheet>("none");
  const [activePrize, setActivePrize] = useState("pineapple-bun");
  const [sessionKey, setSessionKey] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const apiRef = useRef<GameApi | null>(null);

  /* hydrate from localStorage after mount so SSR and first paint agree */
  useEffect(() => {
    const loaded = readSave();
    setSave(loaded);
    setLang(loaded.settings.lang);
    setTheme(loaded.settings.theme);
    setMuted(loaded.settings.muted);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  const persistSettings = useCallback((patch: Partial<SaveState["settings"]>) => {
    setSave((prev) => {
      const next = { ...prev, settings: { ...prev.settings, ...patch } };
      writeSave(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeId = prev === "neon" ? "pastel" : "neon";
      persistSettings({ theme: next });
      return next;
    });
  }, [persistSettings]);

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === "zh" ? "en" : "zh";
      persistSettings({ lang: next });
      return next;
    });
  }, [persistSettings]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      persistSettings({ muted: next });
      return next;
    });
  }, [persistSettings]);

  const onEvent = useCallback((event: GameEvent) => {
    setToasts((prev) => [...prev, event].slice(-3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== event.id));
    }, 2800);
  }, []);

  const onHud = useCallback((next: HudState) => {
    setHud(next);
  }, []);

  const onSave = useCallback((next: SaveState) => {
    setSave(next);
  }, []);

  const onOver = useCallback((next: RunSummary) => {
    setSummary(next);
  }, []);

  const onViewChange = useCallback((next: ViewPreset) => {
    setView(next);
  }, []);

  const start = () => {
    setSummary(null);
    apiRef.current?.start();
  };

  const again = () => {
    setSummary(null);
    apiRef.current?.restart();
  };

  const changeMode = (next: Mode) => {
    setSummary(null);
    setMode(next);
  };

  const buyBoost = (id: BoostKey) => {
    const ok = apiRef.current?.buyBoost(id);
    if (!ok) {
      onEvent({
        id: Date.now(),
        kind: "info",
        title: t(lang, "pointsShort"),
      });
    }
  };

  const resetProgress = () => {
    const fresh = clearSave();
    const kept: SaveState = { ...fresh, settings: save.settings };
    writeSave(kept);
    setSave(kept);
    setSessionKey((key) => key + 1);
    setToasts([]);
    setSummary(null);
  };

  const onDrop = () => apiRef.current?.drop();
  const onDirection = (dx: number, dz: number) => apiRef.current?.setDirection(dx, dz);
  const onView = (next: ViewPreset) => {
    setView(next);
    apiRef.current?.setView(next);
  };

  const running = hud.running && hud.phase !== "over";
  const overlay = summary && hud.phase === "over" ? (
    <SummaryOverlay
      summary={summary}
      lang={lang}
      onAgain={again}
      onModes={() => {
        setSummary(null);
        setSheet("modes");
      }}
      onCollection={() => setSheet("collection")}
    />
  ) : !running ? (
    <StartOverlay lang={lang} mode={mode} onMode={changeMode} onStart={start} />
  ) : null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden" data-theme={theme} data-hydrated={hydrated}>
      <TopBar
        lang={lang}
        theme={theme}
        muted={muted}
        mode={mode}
        onMode={changeMode}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onToggleMute={toggleMute}
        onOpenCollection={() => setSheet("collection")}
        onOpenShop={() => setSheet("shop")}
      />

      <div className="grid min-h-0 flex-1 gap-2.5 px-2.5 pb-2.5 md:grid-cols-[236px_minmax(0,1fr)] md:gap-3 md:px-3 md:pb-3 lg:grid-cols-[258px_minmax(0,1fr)_244px]">
        <aside data-testid="left-panel" className="hidden min-h-0 flex-col gap-2.5 overflow-y-auto scroll-thin md:flex">
          <HudPanel
            hud={hud}
            lang={lang}
            mode={mode}
            onDrop={onDrop}
            onView={onView}
            onOpenShop={() => setSheet("shop")}
            disabled={!running}
          />
          <TrophyRail lang={lang} collection={save.collection} onOpen={() => setSheet("collection")} />
          <div className="lg:hidden">
            <ShopPanel lang={lang} points={save.points} boosts={save.boosts} onBuy={buyBoost} dense />
          </div>
        </aside>

        <section data-testid="stage" className="relative flex min-h-0 flex-col overflow-hidden rounded-[22px] border border-[var(--edge)] bg-[color-mix(in_srgb,var(--bg-2)_70%,transparent)] shadow-[var(--shadow)] md:rounded-[26px]">
          <div className="flex shrink-0 items-center gap-1.5 border-b border-[var(--edge)] px-2.5 py-1.5 md:hidden">
            <button type="button" className="chip text-[10px]" onClick={() => setSheet("modes")} data-testid="mobile-mode">
              {modeName(mode, lang)}
            </button>
            <span className="chip num text-[10px]" data-testid="mobile-tokens">
              🪙 {hud.tokens === null ? "∞" : hud.tokens}
            </span>
            <span className="chip num text-[10px]" style={{ color: "var(--gold)" }}>
              ✦ {hud.score}
            </span>
            {hud.timeLeft !== null && (
              <span className="chip num text-[10px]">{Math.ceil(hud.timeLeft)}s</span>
            )}
            <span className="ml-auto flex items-center gap-1 text-[9px] text-[var(--ink-faint)]">
              {t(lang, "pity")}
              <span className="gauge h-[5px] w-10">
                <i style={{ width: `${Math.min(100, Math.round(hud.pity * 100))}%` }} />
              </span>
            </span>
          </div>

          <div className="relative min-h-0 flex-1">
            {hydrated && (
            <GameStage
              apiRef={apiRef}
              mode={mode}
              theme={theme}
              lang={lang}
              muted={muted}
              view={view}
              save={save}
              sessionKey={sessionKey}
              onHud={onHud}
              onEvent={onEvent}
              onSave={onSave}
              onOver={onOver}
              onViewChange={onViewChange}
            />
            )}
            <ToastStack toasts={toasts} lang={lang} />
            {overlay}
            <div className="pointer-events-none absolute bottom-2 left-3 hidden text-[9px] font-semibold tracking-wide text-[var(--ink-faint)] md:block">
              {t(lang, "howToMove")} · {t(lang, "howToDrop")} · V
            </div>
          </div>
        </section>

        <aside data-testid="right-panel" className="hidden min-h-0 flex-col gap-2.5 overflow-y-auto scroll-thin lg:flex">
          <ShopPanel lang={lang} points={save.points} boosts={save.boosts} onBuy={buyBoost} />
          <div className="panel p-3.5">
            <h2 className="text-[13px] font-extrabold">{t(lang, "howTo")}</h2>
            <ul className="mt-2 flex flex-col gap-1.5 text-[10.5px] leading-snug text-[var(--ink-dim)]">
              <li className="flex gap-1.5">
                <span aria-hidden>⌨️</span>
                {t(lang, "howToMove")}
              </li>
              <li className="flex gap-1.5">
                <span aria-hidden>🔻</span>
                {t(lang, "howToDrop")}
              </li>
              <li className="flex gap-1.5">
                <span aria-hidden>🎥</span>
                {t(lang, "howToView")}
              </li>
              <li className="flex gap-1.5">
                <span aria-hidden>🎯</span>
                {t(lang, "howToAlign")}
              </li>
            </ul>
            <p className="mt-3 border-t border-[var(--edge)] pt-2 text-[9px] tracking-[0.18em] text-[var(--ink-faint)] num">
              {t(lang, "credits")}
            </p>
          </div>
        </aside>
      </div>

      <MobileDock hud={hud} lang={lang} onDirection={onDirection} onDrop={onDrop} onView={onView} />

      <CollectionModal
        open={sheet === "collection"}
        lang={lang}
        theme={theme}
        collection={save.collection}
        activeId={activePrize}
        onActive={setActivePrize}
        onClose={() => setSheet("none")}
        onReset={resetProgress}
      />

      <ShopSheet open={sheet === "shop"} lang={lang} onClose={() => setSheet("none")}>
        <ShopPanel lang={lang} points={save.points} boosts={save.boosts} onBuy={buyBoost} dense />
      </ShopSheet>

      <ModeSheet
        open={sheet === "modes"}
        lang={lang}
        mode={mode}
        theme={theme}
        onMode={changeMode}
        onToggleTheme={toggleTheme}
        onToggleLang={toggleLang}
        onClose={() => setSheet("none")}
      />
    </div>
  );
}
