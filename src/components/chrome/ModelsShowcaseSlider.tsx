import React, {useMemo, useState} from 'react';
import {COMPTE_METAL_FRAMES_IMAGE} from '../../data/initialData';
import {OvenModel, StockMaterial} from '../../types';
import {calculateCompteQuote} from '../../utils/cuttingOptimizer';

interface ModelsShowcaseSliderProps {
  models: OvenModel[];
  stock: StockMaterial[];
  onSelectModel?: (model: OvenModel) => void;
}

interface SliderCard {
  slotId: string;
  model: OvenModel;
  displayName: string;
  displayPhoto: string;
}

function findMaterialSummary(
  costRows: ReturnType<typeof calculateCompteQuote>['costRows'],
  matcher: (id: string, name: string) => boolean,
): string {
  const row = costRows.find((r) => matcher(r.materialId, r.materialName.toLowerCase()));
  if (!row) return '—';
  return `${row.neededUnits} ${row.unitLabel}`;
}

export const ModelsShowcaseSlider: React.FC<ModelsShowcaseSliderProps> = ({
  models,
  stock,
  onSelectModel,
}) => {
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);

  // Always show 5 model images in a row without altering store.models data
  const sliderCards = useMemo<SliderCard[]>(() => {
    if (models.length === 0) return [];
    const base: SliderCard[] = models.slice(0, 5).map((m) => ({
      slotId: m.id,
      model: m,
      displayName: m.name,
      displayPhoto: m.photo,
    }));

    while (base.length < 5) {
      const refModel = models[base.length % models.length];
      base.push({
        slotId: `${refModel.id}-showcase-${base.length}`,
        model: refModel,
        displayName: refModel.name,
        displayPhoto:
          base.length === 4 ? COMPTE_METAL_FRAMES_IMAGE : refModel.photo,
      });
    }
    return base;
  }, [models]);

  const quotesBySlot = useMemo(() => {
    const map = new Map<
      string,
      {
        price: number;
        jaba: string;
        sabgha: string;
        tola: string;
        robini: string;
      }
    >();

    sliderCards.forEach((card) => {
      const q = calculateCompteQuote(card.model, 1, stock);
      map.set(card.slotId, {
        price: q.pricePerFour,
        jaba: findMaterialSummary(
          q.costRows,
          (id, name) => id.includes('jaaba') || name.includes('jaaba'),
        ),
        sabgha: findMaterialSummary(
          q.costRows,
          (id, name) => id.includes('sbagha') || name.includes('sbagha'),
        ),
        tola: findMaterialSummary(
          q.costRows,
          (id, name) => id.includes('tola') || name.includes('tola'),
        ),
        robini: findMaterialSummary(
          q.costRows,
          (id, name) => id.includes('robini') || name.includes('robini'),
        ),
      });
    });

    return map;
  }, [sliderCards, stock]);

  if (sliderCards.length === 0) return null;

  return (
    <section
      dir="ltr"
      className="glass-card rounded-[20px] p-3 sm:p-4"
      aria-label="Modèles"
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="text-sm sm:text-base font-extrabold text-slate-800">
          Modèles
        </h2>
      </div>

      {/* 5 Model Images in a Row: compact by default, hovered/touched expands to 25%+ width while others shrink (0.5s smooth) */}
      <div
        onMouseLeave={() => setActiveSlotId(null)}
        className="flex w-full items-stretch justify-center gap-2.5 sm:gap-3 overflow-x-auto pb-2 sm:overflow-visible"
      >
        {sliderCards.map((card) => {
          const isExpanded = activeSlotId === card.slotId;
          const hasAnyActive = activeSlotId !== null;
          const info = quotesBySlot.get(card.slotId);

          // Exact 500ms width expansion: small by default (~16%), expands to 25% (or wider on mobile touch) while others shrink (~14%)
          const desktopWidthClass = isExpanded
            ? 'min-w-[210px] sm:min-w-0 sm:w-[25%]'
            : hasAnyActive
              ? 'min-w-[56px] sm:min-w-0 sm:w-[14%] opacity-85'
              : 'min-w-[60px] sm:min-w-0 sm:w-[16.5%]';

          return (
            <div
              key={card.slotId}
              role="button"
              tabIndex={0}
              onMouseEnter={() => setActiveSlotId(card.slotId)}
              onClick={() => {
                if (!isExpanded) {
                  setActiveSlotId(card.slotId);
                } else {
                  onSelectModel?.(card.model);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!isExpanded) {
                    setActiveSlotId(card.slotId);
                  } else {
                    onSelectModel?.(card.model);
                  }
                }
              }}
              style={{transition: 'all 0.5s cubic-bezier(0.22, 1, 0.36, 1)'}}
              className={`group relative h-52 sm:h-60 shrink-0 sm:shrink overflow-hidden rounded-[20px] bg-[#E0E5EC] cursor-pointer select-none ${
                isExpanded
                  ? 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF] scale-[1.01]'
                  : 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF]'
              } ${desktopWidthClass}`}
            >
              <img
                src={card.displayPhoto}
                alt={card.displayName}
                referrerPolicy="no-referrer"
                draggable={false}
                style={{transition: 'transform 0.5s ease'}}
                className={`h-full w-full object-cover ${
                  isExpanded ? 'scale-105 brightness-75' : 'scale-100 brightness-90'
                }`}
              />

              {/* Glass dark blue + red gradient scrim */}
              <div
                className={`absolute inset-0 transition-opacity duration-500 ${
                  isExpanded
                    ? 'bg-gradient-to-t from-[#03091B]/95 via-[#091834]/75 to-red-900/20 opacity-100'
                    : 'bg-gradient-to-t from-[#03091B]/90 via-transparent to-transparent opacity-90'
                }`}
              />

              {/* Compact Bottom Label when NOT expanded */}
              <div
                className={`absolute inset-x-0 bottom-0 p-2 text-center transition-all duration-300 ${
                  isExpanded ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100'
                }`}
              >
                <p className="truncate text-[11px] font-extrabold text-white drop-shadow" dir="auto">
                  {card.displayName}
                </p>
              </div>

              {/* Expanded Overlay Inside Image: Name, Price, Materials (jaba, sabgha, tola, robini) */}
              <div
                className={`absolute inset-0 flex flex-col justify-between p-3 text-left transition-all duration-500 ${
                  isExpanded
                    ? 'opacity-100 translate-y-0'
                    : 'opacity-0 translate-y-3 pointer-events-none'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-lg bg-red-600/90 px-2 py-0.5 text-[11px] font-extrabold text-white shadow tabular-nums">
                    {info?.price.toLocaleString('fr-FR') ?? 0} DH
                  </span>
                  <span className="rounded-lg border border-white/25 bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                    Ouvrir
                  </span>
                </div>

                <div className="space-y-1.5">
                  <h3 className="truncate text-sm font-extrabold text-white" dir="auto">
                    {card.displayName}
                  </h3>

                  {info && (
                    <div className="grid grid-cols-2 gap-1 text-[10px] font-bold">
                      <div className="rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 backdrop-blur-md">
                        <span className="text-blue-200">Jaaba: </span>
                        <span className="text-white tabular-nums">{info.jaba}</span>
                      </div>
                      <div className="rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 backdrop-blur-md">
                        <span className="text-red-300">Sbagha: </span>
                        <span className="text-white tabular-nums">{info.sabgha}</span>
                      </div>
                      <div className="rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 backdrop-blur-md">
                        <span className="text-blue-200">Tola: </span>
                        <span className="text-white tabular-nums">{info.tola}</span>
                      </div>
                      <div className="rounded-lg border border-white/15 bg-white/10 px-1.5 py-1 backdrop-blur-md">
                        <span className="text-red-300">Robini: </span>
                        <span className="text-white tabular-nums">{info.robini}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
