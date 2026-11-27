"use client";

import { useRef } from "react";
import type { HudState } from "@/game/ClawGame";
import type { Lang } from "@/lib/gameConfig";
import type { ViewPreset } from "@/lib/modeTypes";
import { t } from "@/lib/i18n";

interface MobileDockProps {
  hud: HudState;
  lang: Lang;
  onDirection: (dx: number, dz: number) => void;
  onDrop: () => void;
  onView: (view: ViewPreset) => void;
}

type Dir = "left" | "right" | "up" | "down";

export function MobileDock({ hud, lang, onDirection, onDrop, onView }: MobileDockProps) {
  const pressed = useRef<Set<Dir>>(new Set());

  const sync = () => {
    const p = pressed.current;
    const dx = (p.has("right") ? 1 : 0) - (p.has("left") ? 1 : 0);
    const dz = (p.has("down") ? 1 : 0) - (p.has("up") ? 1 : 0);
    onDirection(dx, dz);
  };

  const bind = (dir: Dir) => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      pressed.current.add(dir);
      event.currentTarget.setPointerCapture(event.pointerId);
      sync();
    },
    onPointerUp: () => {
      pressed.current.delete(dir);
      sync();
    },
    onPointerCancel: () => {
      pressed.current.delete(dir);
      sync();
    },
    onLostPointerCapture: () => {
      pressed.current.delete(dir);
      sync();
    },
  });

  const views: ViewPreset[] = ["front", "side", "iso"];
  const canDrop = hud.tokens === null || hud.tokens > 0;

  return (
    <div data-testid="mobile-dock" className="relative z-20 shrink-0 border-t border-[var(--edge)] bg-[color-mix(in_srgb,var(--panel-solid)_92%,transparent)] px-3 pb-3 pt-2 backdrop-blur-xl md:hidden">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex flex-1 gap-1 rounded-xl border border-[var(--edge)] bg-[var(--panel-soft)] p-1">
          {views.map((view) => (
            <button
              key={view}
              type="button"
              className="seg py-1 text-[10px]"
              data-active={hud.view === view}
              onClick={() => onView(view)}
              data-testid={`mobile-view-${view}`}
            >
              {view === "front" ? t(lang, "viewFront") : view === "side" ? t(lang, "viewSide") : t(lang, "viewIso")}
            </button>
          ))}
        </div>
        <span className="chip num text-[10px]">
          🪙 {hud.tokens === null ? "∞" : hud.tokens}
        </span>
        <span className="chip num text-[10px]" style={{ color: "var(--gold)" }}>
          ✦ {hud.score}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="dpad" role="group" aria-label={t(lang, "howToMove")}>
          <span />
          <button type="button" className="dpad-btn" aria-label="up" data-testid="dpad-up" {...bind("up")}>
            <span aria-hidden>▲</span>
          </button>
          <span />
          <button type="button" className="dpad-btn" aria-label="left" data-testid="dpad-left" {...bind("left")}>
            <span aria-hidden>◀</span>
          </button>
          <div className="grid place-items-center rounded-[14px] border border-[var(--edge)] text-[15px]" aria-hidden>
            🕹️
          </div>
          <button type="button" className="dpad-btn" aria-label="right" data-testid="dpad-right" {...bind("right")}>
            <span aria-hidden>▶</span>
          </button>
          <span />
          <button type="button" className="dpad-btn" aria-label="down" data-testid="dpad-down" {...bind("down")}>
            <span aria-hidden>▼</span>
          </button>
          <span />
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            {(["strongGrip", "antiSwing", "laser"] as const).map((key) =>
              hud.boosts[key] > 0 ? (
                <span key={key} className="chip num text-[9px]" style={{ color: "var(--accent-2)" }}>
                  {key === "strongGrip" ? "✊" : key === "antiSwing" ? "🎯" : "🔻"} {hud.boosts[key]}
                </span>
              ) : null,
            )}
          </div>
          <button
            type="button"
            className="drop-btn h-[84px] w-[84px] text-[15px]"
            onClick={onDrop}
            disabled={!canDrop}
            data-testid="mobile-drop"
          >
            {t(lang, "drop")}
          </button>
        </div>
      </div>
    </div>
  );
}
