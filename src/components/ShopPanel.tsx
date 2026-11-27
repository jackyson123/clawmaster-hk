"use client";

import { SHOP_ITEMS, type BoostKey, type BoostState, type Lang } from "@/lib/gameConfig";
import { t } from "@/lib/i18n";

interface ShopPanelProps {
  lang: Lang;
  points: number;
  boosts: BoostState;
  onBuy: (id: BoostKey) => void;
  dense?: boolean;
}

export function ShopPanel({ lang, points, boosts, onBuy, dense }: ShopPanelProps) {
  return (
    <div className={`panel ${dense ? "p-3" : "p-3.5"}`}>
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-extrabold">{t(lang, "shop")}</h2>
        <span className="chip num" data-testid="shop-points">
          <span aria-hidden>✦</span>
          {points}
        </span>
      </div>
      <div className="mt-2.5 flex flex-col gap-2">
        {SHOP_ITEMS.map((item) => {
          const owned = boosts[item.id];
          const affordable = points >= item.cost;
          return (
            <div
              key={item.id}
              className="panel-flat flex items-start gap-2.5 p-2.5"
              data-testid={`shop-item-${item.id}`}
            >
              <div className="thumb h-9 w-9 text-[17px]" aria-hidden>
                {item.glyph}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-bold">
                    {lang === "zh" ? item.nameZh : item.nameEn}
                  </span>
                  {owned > 0 && (
                    <span
                      className="num rounded px-1 py-[1px] text-[9px] font-bold"
                      style={{ background: "color-mix(in srgb, var(--accent-2) 22%, transparent)" }}
                    >
                      ×{owned}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[var(--ink-faint)]">
                  {lang === "zh" ? item.descZh : item.descEn}
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="num text-[11px] font-bold" style={{ color: affordable ? "var(--gold)" : "var(--ink-faint)" }}>
                    ✦ {item.cost}
                  </span>
                  <button
                    type="button"
                    className="btn px-2 py-1 text-[10px]"
                    disabled={!affordable}
                    onClick={() => onBuy(item.id)}
                    data-testid={`buy-${item.id}`}
                  >
                    {affordable ? t(lang, "buy") : t(lang, "notEnough")}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
