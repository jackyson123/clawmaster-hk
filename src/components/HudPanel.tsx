"use client";

import type { HudState } from "@/game/ClawGame";
import type { Lang } from "@/lib/gameConfig";
import type { ViewPreset } from "@/lib/modeTypes";
import { modeName, t } from "@/lib/i18n";
import type { Mode } from "@/lib/modeTypes";

interface HudPanelProps {
  hud: HudState;
  lang: Lang;
  mode: Mode;
  onDrop: () => void;
  onView: (view: ViewPreset) => void;
  onOpenShop: () => void;
  disabled?: boolean;
}

function formatTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${rest.toString().padStart(2, "0")}`;
}

const VIEWS: ViewPreset[] = ["front", "side", "iso"];

export function HudPanel({ hud, lang, mode, onDrop, onView, onOpenShop, disabled }: HudPanelProps) {
  const pityPct = Math.round(Math.min(1, hud.pity) * 100);
  const pityFull = hud.pity >= 1;
  const gripPct = hud.grip === null ? null : Math.round(hud.grip * 100);
  const aligned = hud.grip !== null && hud.grip >= 0.62;
  const canDrop = !disabled && (hud.tokens === null || hud.tokens > 0);

  return (
    <div className="panel flex flex-col gap-3 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <span className="eyebrow">{modeName(mode, lang)}</span>
        <span className="chip num text-[10px]">
          {mode === "attack" ? t(lang, "attackDouble") : mode === "daily" ? t(lang, "dailyShared") : t(lang, "classicFree")}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="panel-flat px-2.5 py-2">
          <div className="eyebrow text-[9px]">{t(lang, "tokens")}</div>
          <div className="num mt-1 text-[20px] font-bold leading-none" data-testid="hud-tokens">
            {hud.tokens === null ? "∞" : hud.tokens}
          </div>
        </div>
        <div className="panel-flat px-2.5 py-2">
          <div className="eyebrow text-[9px]">{t(lang, "score")}</div>
          <div
            className="num mt-1 text-[20px] font-bold leading-none"
            style={{ color: "var(--gold)" }}
            data-testid="hud-score"
          >
            {hud.score}
          </div>
        </div>
      </div>

      {hud.timeLeft !== null && (
        <div className="panel-flat flex items-center justify-between px-3 py-2">
          <span className="eyebrow text-[9px]">{t(lang, "time")}</span>
          <span
            className="num text-[18px] font-bold leading-none"
            style={{ color: hud.timeLeft <= 10 ? "var(--bad)" : "var(--ink)" }}
            data-testid="hud-time"
          >
            {formatTime(hud.timeLeft)}
          </span>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="eyebrow">{t(lang, "pity")}</span>
          <span
            className="num text-[10px] font-bold"
            style={{ color: pityFull ? "var(--gold)" : "var(--ink-faint)" }}
            data-testid="hud-pity"
          >
            {pityFull ? t(lang, "pityReady") : `${pityPct}%`}
          </span>
        </div>
        <div className="gauge" data-full={pityFull} role="progressbar" aria-valuenow={pityPct} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${pityPct}%` }} />
        </div>
        <p className="mt-1.5 text-[10px] leading-snug text-[var(--ink-faint)]">{t(lang, "pityHint")}</p>
      </div>

      <div className="panel-flat px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="eyebrow text-[9px]">{t(lang, "grip")}</div>
            <div className="mt-0.5 truncate text-[13px] font-bold" data-testid="hud-target">
              {hud.targetName ?? t(lang, "noTarget")}
            </div>
          </div>
          <div className="text-right">
            <div className="num text-[15px] font-bold" style={{ color: aligned ? "var(--good)" : "var(--ink-dim)" }}>
              {gripPct === null ? "—" : `${gripPct}%`}
            </div>
            <div className="text-[9px] text-[var(--ink-faint)]">{aligned ? t(lang, "targetReady") : t(lang, "viewHint")}</div>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="gauge h-[6px] flex-1">
            <i style={{ width: `${gripPct ?? 0}%`, background: aligned ? "var(--good)" : undefined }} />
          </div>
          <span className="text-[9px] text-[var(--ink-faint)]">SWING {Math.round(hud.swing * 100)}</span>
        </div>
      </div>

      <button
        type="button"
        className="drop-btn h-[58px] w-full text-[17px]"
        onClick={onDrop}
        disabled={!canDrop}
        data-testid="hud-drop"
      >
        {t(lang, "drop")}
        <span className="ml-2 text-[10px] font-bold opacity-70">{t(lang, "dropKey")}</span>
      </button>

      <div>
        <div className="mb-1 flex items-center justify-between">
          <span className="eyebrow text-[9px]">{t(lang, "view")}</span>
          <span className="text-[9px] text-[var(--ink-faint)]">V</span>
        </div>
        <div className="flex gap-1 rounded-xl border border-[var(--edge)] bg-[var(--panel-soft)] p-1">
          {VIEWS.map((view) => (
            <button
              key={view}
              type="button"
              className="seg"
              data-active={hud.view === view}
              onClick={() => onView(view)}
              data-testid={`view-${view}`}
            >
              {view === "front" ? t(lang, "viewFront") : view === "side" ? t(lang, "viewSide") : t(lang, "viewIso")}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="btn w-full justify-between" onClick={onOpenShop} data-testid="hud-shop">
        <span className="flex items-center gap-1.5">
          <span aria-hidden>🎁</span>
          {t(lang, "shop")}
        </span>
        <span className="flex items-center gap-1">
          {(["strongGrip", "antiSwing", "laser"] as const).map((key) =>
            hud.boosts[key] > 0 ? (
              <span
                key={key}
                className="num rounded-md px-1.5 py-0.5 text-[9px] font-bold"
                style={{ background: "color-mix(in srgb, var(--accent) 22%, transparent)", color: "var(--ink)" }}
              >
                {hud.boosts[key]}
              </span>
            ) : null,
          )}
        </span>
      </button>
    </div>
  );
}
