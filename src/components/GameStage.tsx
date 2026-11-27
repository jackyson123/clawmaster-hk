"use client";

import { useEffect, useRef } from "react";
import { ClawGame, type GameEvent, type HudState, type RunSummary } from "@/game/ClawGame";
import type { Lang, ThemeId } from "@/lib/gameConfig";
import type { Mode, ViewPreset } from "@/lib/modeTypes";
import type { SaveState } from "@/lib/storage";
import type { GameApi } from "./types";

interface GameStageProps {
  apiRef: React.RefObject<GameApi | null>;
  mode: Mode;
  theme: ThemeId;
  lang: Lang;
  muted: boolean;
  view: ViewPreset;
  save: SaveState;
  sessionKey: number;
  onHud: (hud: HudState) => void;
  onEvent: (event: GameEvent) => void;
  onSave: (save: SaveState) => void;
  onOver: (summary: RunSummary) => void;
  onViewChange: (view: ViewPreset) => void;
}

export function GameStage(props: GameStageProps) {
  const { apiRef, mode, theme, lang, muted, view, sessionKey } = props;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef<ClawGame | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const saveRef = useRef(props.save);
  saveRef.current = props.save;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const game = new ClawGame({
      canvas,
      mode,
      theme: propsRef.current.theme,
      lang: propsRef.current.lang,
      muted: propsRef.current.muted,
      view: propsRef.current.view,
      save: saveRef.current,
      onHud: (hud) => propsRef.current.onHud(hud),
      onEvent: (event) => propsRef.current.onEvent(event),
      onSave: (save) => propsRef.current.onSave(save),
      onOver: (summary) => propsRef.current.onOver(summary),
      onViewChange: (next) => propsRef.current.onViewChange(next),
    });
    gameRef.current = game;
    apiRef.current = {
      start: () => game.start(),
      restart: () => game.restart(),
      drop: () => game.drop(),
      setDirection: (dx, dz) => game.setDirection(dx, dz),
      setView: (next) => game.setView(next),
      buyBoost: (id) => game.buyBoost(id),
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") game.setDirection(0, 0);
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      game.dispose();
      gameRef.current = null;
      apiRef.current = null;
    };
  }, [mode, sessionKey, apiRef]);

  useEffect(() => {
    gameRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    gameRef.current?.setLang(lang);
  }, [lang]);

  useEffect(() => {
    gameRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    gameRef.current?.setView(view);
  }, [view]);

  return (
    <canvas
      ref={canvasRef}
      className="block h-full w-full touch-none"
      data-testid="game-canvas"
      aria-label="3D claw machine play field"
    />
  );
}
