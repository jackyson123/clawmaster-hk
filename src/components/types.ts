"use client";

import type { BoostKey } from "@/lib/gameConfig";
import type { ViewPreset } from "@/lib/modeTypes";

export interface GameApi {
  start: () => void;
  restart: () => void;
  drop: () => void;
  setDirection: (dx: number, dz: number) => void;
  setView: (view: ViewPreset) => void;
  buyBoost: (id: BoostKey) => boolean;
}
