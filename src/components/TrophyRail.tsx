"use client";

import type { Lang } from "@/lib/gameConfig";
import { PLUSHIES } from "@/lib/plushies";
import { plushieName, rarityLabel, t } from "@/lib/i18n";

interface TrophyRailProps {
  lang: Lang;
  collection: Record<string, number>;
  onOpen: () => void;
}

const RARITY_COLOR: Record<string, string> = {
  common: "var(--ink-dim)",
  rare: "var(--accent-2)",
  secret: "var(--gold)",
};

export function TrophyRail({ lang, collection, onOpen }: TrophyRailProps) {
  const owned = PLUSHIES.filter((p) => (collection[p.id] ?? 0) > 0).length;

  return (
    <div className="panel p-3.5">
      <button type="button" className="flex w-full items-center justify-between" onClick={onOpen}>
        <h2 className="text-[13px] font-extrabold">{t(lang, "collection")}</h2>
        <span className="chip num" data-testid="collection-progress">
          {owned}/{PLUSHIES.length}
        </span>
      </button>
      <div className="mt-2.5 grid grid-cols-6 gap-1.5">
        {PLUSHIES.map((def) => {
          const count = collection[def.id] ?? 0;
          return (
            <button
              key={def.id}
              type="button"
              onClick={onOpen}
              title={`${plushieName(def, lang)} · ${rarityLabel(def.rarity, lang)}`}
              aria-label={`${plushieName(def, lang)}${count > 0 ? ` ×${count}` : ` (${t(lang, "lock")})`}`}
              className="relative grid aspect-square place-items-center rounded-lg border text-[16px] transition-transform hover:scale-105"
              style={{
                borderColor: count > 0 ? `color-mix(in srgb, ${RARITY_COLOR[def.rarity]} 55%, transparent)` : "var(--edge)",
                background:
                  count > 0
                    ? `radial-gradient(circle at 50% 30%, color-mix(in srgb, ${RARITY_COLOR[def.rarity]} 26%, transparent), transparent 75%), var(--panel-soft)`
                    : "var(--panel-soft)",
                opacity: count > 0 ? 1 : 0.42,
                filter: count > 0 ? "none" : "grayscale(1)",
              }}
            >
              <span aria-hidden>{count > 0 ? def.glyph : "?"}</span>
              {count > 1 && (
                <span className="num absolute -right-1 -top-1 rounded-full px-1 text-[8px] font-bold" style={{ background: "var(--accent)", color: "var(--accent-ink)" }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
