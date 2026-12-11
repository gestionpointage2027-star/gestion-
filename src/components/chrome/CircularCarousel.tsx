import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';

export interface CircularCarouselItem {
  id: string;
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  priceLabel?: string;
  materials?: {
    jaba: string;
    sabgha: string;
    tola: string;
    robini: string;
  };
}

export interface CircularCarouselProps {
  items: CircularCarouselItem[];
  preset?: 'cylinder' | 'ring';
  intro?: 'rise' | 'none';
  cardWidth?: number;
  aspectRatio?: number;
  speed?: number;
  captions?: boolean;
  gap?: number;
  tilt?: number;
  curve?: number;
  perspective?: number;
  autoplay?: 'drift' | 'interval' | false;
  interval?: number;
  direction?: 'left' | 'right';
  momentum?: number;
  snap?: boolean;
  pauseOnHover?: boolean;
  focusOnClick?: boolean;
  draggable?: boolean;
  parallax?: number;
  stretch?: number;
  fadeColor?: string;
  depthFade?: number;
  innerShade?: number;
  cornerRadius?: number;
  cleanCards?: boolean;
  selectedItemId?: string | null;
  onSelectItem?: (item: CircularCarouselItem, index: number) => void;
}

function hexToRgb(hex: string): {r: number; g: number; b: number} {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) || 0,
      g: parseInt(clean[1] + clean[1], 16) || 0,
      b: parseInt(clean[2] + clean[2], 16) || 0,
    };
  }
  const num = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(num)) return {r: 0, g: 0, b: 0};
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function normalizeDeg(deg: number): number {
  return (((deg % 360) + 540) % 360) - 180;
}

export const CircularCarousel: React.FC<CircularCarouselProps> = ({
  items,
  preset = 'cylinder',
  intro = 'rise',
  cardWidth = 220,
  aspectRatio = 1,
  speed = 14,
  captions = false,
  gap = 25,
  tilt = -5,
  curve = 1,
  perspective = 2500,
  autoplay = 'drift',
  interval = 3,
  direction = 'left',
  momentum = 0.6,
  snap = true,
  pauseOnHover = true,
  focusOnClick = true,
  draggable = true,
  parallax = 0.3,
  stretch = 0.5,
  fadeColor = '#000000',
  depthFade = 0.55,
  innerShade = 0.6,
  cornerRadius = 12,
  cleanCards = false,
  selectedItemId = null,
  onSelectItem,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageWidth, setStageWidth] = useState(960);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [isHoveringStage, setIsHoveringStage] = useState(false);
  const [entered, setEntered] = useState(intro !== 'rise');

  // Physics refs for silky 60fps RAF loop
  const rotationRef = useRef(0);
  const velocityRef = useRef(0);
  const targetRotationRef = useRef<number | null>(null);
  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const pointerLastXRef = useRef(0);
  const pointerDownXRef = useRef(0);
  const lastSampleTimeRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  const count = items.length;
  const isFiniteArc = count >= 2 && count <= 5;
  const thetaStep = count <= 1 ? 0 : isFiniteArc ? 52 : 360 / count;
  const minRot = isFiniteArc ? -(count - 1) * thetaStep : -Infinity;
  const maxRot = isFiniteArc ? 0 : Infinity;

  const clampRot = useCallback(
    (deg: number) => (isFiniteArc ? Math.max(minRot, Math.min(maxRot, deg)) : deg),
    [isFiniteArc, minRot, maxRot],
  );

  // Rise intro transition
  useEffect(() => {
    if (intro !== 'rise') {
      setEntered(true);
      return;
    }
    const id = window.requestAnimationFrame(() => {
      setEntered(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, [intro]);

  // Measure container width cleanly for mobile & desktop
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      setStageWidth(el.clientWidth || 960);
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const obs = new ResizeObserver(update);
      obs.observe(el);
      return () => obs.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const effectiveCardWidth = useMemo(() => {
    if (stageWidth < 460) {
      return Math.max(170, Math.min(cardWidth, Math.round(stageWidth * 0.56)));
    }
    if (stageWidth < 768) {
      return Math.max(210, Math.min(cardWidth, Math.round(stageWidth * 0.44)));
    }
    return cardWidth;
  }, [cardWidth, stageWidth]);

  const effectiveCardHeight = Math.round(effectiveCardWidth / Math.max(0.4, aspectRatio));

  const radius = useMemo(() => {
    if (count <= 1) return 0;
    const minCircumference = (effectiveCardWidth + gap) * Math.max(count, 7);
    const baseRadius = minCircumference / (2 * Math.PI);
    const stretchMultiplier = 0.85 + stretch * 0.55;
    return Math.round(baseRadius * stretchMultiplier);
  }, [count, effectiveCardWidth, gap, stretch]);

  const fadeRgb = useMemo(() => hexToRgb(fadeColor), [fadeColor]);

  // Sync rotation smoothly if parent selects a specific item externally
  useEffect(() => {
    if (!selectedItemId || count === 0) return;
    const idx = items.findIndex((item) => item.id === selectedItemId);
    if (idx >= 0) {
      if (isFiniteArc) {
        targetRotationRef.current = clampRot(-idx * thetaStep);
      } else {
        const desired = -idx * thetaStep;
        const diff = normalizeDeg(desired - rotationRef.current);
        targetRotationRef.current = rotationRef.current + diff;
      }
      velocityRef.current = 0;
    }
  }, [selectedItemId, items, count, thetaStep, isFiniteArc, clampRot]);

  // Interval autoplay support if user toggles preset/mode
  useEffect(() => {
    if (autoplay !== 'interval' || count <= 1) return;
    const dir = direction === 'left' ? -1 : 1;
    const id = window.setInterval(() => {
      if (isDraggingRef.current || (pauseOnHover && isHoveringStage)) return;
      const curTarget = targetRotationRef.current ?? rotationRef.current;
      targetRotationRef.current = clampRot(curTarget + dir * thetaStep);
    }, Math.max(1, interval) * 1000);
    return () => window.clearInterval(id);
  }, [autoplay, interval, direction, thetaStep, count, pauseOnHover, isHoveringStage, clampRot]);

  // Main animation loop (drift, momentum inertia, snap & smooth focus glide)
  useEffect(() => {
    if (count === 0) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const dirSign = direction === 'left' ? -1 : 1;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(0.05, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      let next = rotationRef.current;
      let changed = false;

      if (!isDraggingRef.current) {
        if (targetRotationRef.current !== null) {
          const diff = targetRotationRef.current - next;
          if (Math.abs(diff) < 0.08) {
            next = targetRotationRef.current;
            targetRotationRef.current = null;
          } else {
            next += diff * Math.min(1, dt * 8.5);
          }
          changed = true;
        } else if (Math.abs(velocityRef.current) > 0.4) {
          next = clampRot(next + velocityRef.current * dt);
          const decay = Math.pow(0.18 + (1 - Math.min(0.95, momentum)) * 0.4, dt * 3);
          velocityRef.current *= decay;
          changed = true;

          if (isFiniteArc && (next <= minRot || next >= maxRot)) {
            velocityRef.current = 0;
          }

          if (Math.abs(velocityRef.current) <= 0.45 && snap && thetaStep > 0) {
            velocityRef.current = 0;
            const snappedIndex = isFiniteArc
              ? Math.max(0, Math.min(count - 1, Math.round(-next / thetaStep)))
              : Math.round(-next / thetaStep);
            targetRotationRef.current = clampRot(-snappedIndex * thetaStep);
          }
        } else if (
          autoplay === 'drift' &&
          !isFiniteArc &&
          !prefersReduced &&
          !(pauseOnHover && (isHoveringStage || hoveredIdx !== null))
        ) {
          next += dirSign * speed * dt;
          changed = true;
        }
      }

      if (changed) {
        rotationRef.current = next;
        setRotationDeg(next);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    let rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [
    autoplay,
    clampRot,
    count,
    direction,
    hoveredIdx,
    isFiniteArc,
    isHoveringStage,
    maxRot,
    minRot,
    momentum,
    pauseOnHover,
    snap,
    speed,
    thetaStep,
  ]);

  const focusCardAtIndex = useCallback(
    (index: number) => {
      if (thetaStep === 0) return;
      if (isFiniteArc) {
        targetRotationRef.current = clampRot(-index * thetaStep);
      } else {
        const desiredBase = -index * thetaStep;
        const diff = normalizeDeg(desiredBase - rotationRef.current);
        targetRotationRef.current = rotationRef.current + diff;
      }
      velocityRef.current = 0;
    },
    [thetaStep, isFiniteArc, clampRot],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable) return;
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    targetRotationRef.current = null;
    velocityRef.current = 0;
    pointerDownXRef.current = e.clientX;
    pointerLastXRef.current = e.clientX;
    lastSampleTimeRef.current = performance.now();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggable || !isDraggingRef.current) return;
    const dx = e.clientX - pointerLastXRef.current;
    const totalDx = Math.abs(e.clientX - pointerDownXRef.current);
    if (totalDx > 6) {
      dragMovedRef.current = true;
    }

    const now = performance.now();
    const dt = Math.max(0.004, (now - lastSampleTimeRef.current) / 1000);
    const degDelta = dx * 0.28;

    rotationRef.current = clampRot(rotationRef.current + degDelta);
    setRotationDeg(rotationRef.current);

    velocityRef.current = (degDelta / dt) * Math.max(0.15, momentum);
    pointerLastXRef.current = e.clientX;
    lastSampleTimeRef.current = now;
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (Math.abs(velocityRef.current) < 4 && snap && thetaStep > 0) {
      const snappedIndex = isFiniteArc
        ? Math.max(0, Math.min(count - 1, Math.round(-rotationRef.current / thetaStep)))
        : Math.round(-rotationRef.current / thetaStep);
      targetRotationRef.current = clampRot(-snappedIndex * thetaStep);
    }
  };

  // Determine which card is currently closest to the center front
  const frontIndex = useMemo(() => {
    if (count === 0) return -1;
    let bestIdx = 0;
    let bestAbs = Infinity;
    for (let i = 0; i < count; i++) {
      const rel = Math.abs(normalizeDeg(i * thetaStep + rotationDeg));
      if (rel < bestAbs) {
        bestAbs = rel;
        bestIdx = i;
      }
    }
    return bestIdx;
  }, [count, rotationDeg, thetaStep]);

  if (count === 0) return null;

  return (
    <div
      ref={stageRef}
      dir="ltr"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onMouseEnter={() => setIsHoveringStage(true)}
      onMouseLeave={() => {
        setIsHoveringStage(false);
        setHoveredIdx(null);
        handlePointerUp();
      }}
      style={{
        perspective: `${perspective}px`,
        touchAction: draggable ? 'pan-y' : 'auto',
        transition: 'opacity 700ms cubic-bezier(0.22, 1, 0.36, 1), transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
        opacity: entered ? 1 : 0,
        transform: entered ? 'translateY(0)' : 'translateY(32px)',
      }}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden select-none ${
        draggable ? 'cursor-grab active:cursor-grabbing' : ''
      }`}
    >
      {/* 3D Cylinder Stage */}
      <div
        style={{
          width: `${effectiveCardWidth}px`,
          height: `${effectiveCardHeight}px`,
          transformStyle: 'preserve-3d',
          transform: `translateZ(${preset === 'cylinder' ? -Math.round(radius * 0.42) : -Math.round(radius * 0.55)}px) rotateX(${tilt}deg)`,
        }}
        className="relative"
      >
        {items.map((item, i) => {
          const cardAngle = i * thetaStep + rotationDeg;
          const relDeg = normalizeDeg(cardAngle);
          const rad = (relDeg * Math.PI) / 180;
          const cosA = Math.cos(rad);
          const absRel = Math.abs(relDeg);

          const isHovered = hoveredIdx === i;
          const isFront = i === frontIndex && absRel < Math.max(22, thetaStep * 0.52);
          const isExpanded = isHovered || (isFront && isHoveringStage);
          const isSelected = selectedItemId === item.id;

          // Center model big & clear; side models smaller & rotated
          const angleRatio = Math.min(1, absRel / 72);
          const fadeOverlayOpacity = isFront ? 0 : Math.min(0.65, angleRatio * depthFade * 0.85);
          const popZ = isFront ? (isHovered ? 56 : 40) : isHovered ? 18 : 0;
          const popScale = isFront
            ? isHovered
              ? 1.16
              : 1.1
            : Math.max(0.7, 0.86 - angleRatio * 0.14) * (isHovered ? 1.05 : 1);

          // Hide back-facing cards gently when completely behind cylinder if depthFade high
          const cardOpacity = cosA < -0.55 ? Math.max(0.25, 1 - depthFade * 0.85) : 1;

          // Inner image parallax proportional to horizontal angle
          const parallaxShiftX = Math.max(-18, Math.min(18, (-relDeg / 90) * parallax * 34));

          return (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx((prev) => (prev === i ? null : prev))}
              onClick={(e) => {
                if (dragMovedRef.current) {
                  e.stopPropagation();
                  return;
                }
                if (!isFront) {
                  if (focusOnClick) focusCardAtIndex(i);
                  return;
                }
                onSelectItem?.(item, i);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!isFront) {
                    if (focusOnClick) focusCardAtIndex(i);
                    return;
                  }
                  onSelectItem?.(item, i);
                }
              }}
              style={{
                width: `${effectiveCardWidth}px`,
                height: `${effectiveCardHeight}px`,
                borderRadius: `${Math.max(20, cornerRadius)}px`,
                opacity: cardOpacity,
                transform: `rotateY(${cardAngle * curve}deg) translateZ(${radius + popZ}px) scale(${popScale})`,
                transition:
                  isDraggingRef.current
                    ? 'box-shadow 0.35s ease'
                    : 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.5s ease, opacity 0.35s ease',
                zIndex: isFront ? 45 : isHovered ? 35 : Math.round((cosA + 1) * 10),
                backfaceVisibility: 'visible',
              }}
              className={`style-impressionist-card group absolute inset-0 overflow-hidden cursor-pointer ${
                isHovered || isSelected
                  ? 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF]'
                  : 'shadow-[8px_8px_16px_#B8BCC4,-8px_-8px_16px_#FFFFFF]'
              }`}
            >
              {/* Image with Parallax */}
              <img
                src={item.src}
                alt={item.alt}
                referrerPolicy="no-referrer"
                draggable={false}
                style={{
                  transform: `translateX(${parallaxShiftX}px) scale(${isHovered ? 1.12 : 1.06})`,
                  transition: 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="h-full w-full object-cover will-change-transform"
              />

              {/* Inner Shade Vignette */}
              <div
                style={{
                  background: `radial-gradient(circle at 50% 42%, transparent 32%, rgba(0,0,0,${Math.min(0.88, innerShade * 0.78)}) 100%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />

              {/* Depth Fade Tint */}
              <div
                style={{
                  backgroundColor: `rgba(${fadeRgb.r}, ${fadeRgb.g}, ${fadeRgb.b}, ${fadeOverlayOpacity})`,
                }}
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              />

              {/* Minimal Clean Label Mode - Centered Title with Strong Shadow */}
              {cleanCards && item.title && (
                <div
                  dir="ltr"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center px-3 text-center"
                >
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.16) 58%, transparent 82%)',
                    }}
                  />
                  <p
                    className="relative z-10 text-xl sm:text-2xl md:text-[28px] font-black tracking-tight text-white leading-tight break-words"
                    style={{
                      textShadow:
                        '0 2px 6px rgba(0,0,0,0.98), 0 4px 16px rgba(0,0,0,0.95), 0 8px 28px rgba(0,0,0,0.9)',
                    }}
                    dir="auto"
                  >
                    {item.title}
                  </p>
                </div>
              )}

              {/* Rich Overlay Mode (only when cleanCards is false) */}
              {!cleanCards && (item.title || item.priceLabel || item.materials) && (
                <div
                  dir="ltr"
                  style={{
                    transition: 'all 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  className={`pointer-events-none absolute inset-0 flex flex-col justify-between p-2.5 text-left ${
                    isExpanded || isSelected
                      ? 'opacity-100 translate-y-0 bg-gradient-to-t from-[#03091B]/95 via-[#071530]/60 to-red-900/20'
                      : isFront
                        ? 'opacity-95 translate-y-0 bg-gradient-to-t from-[#03091B]/90 via-transparent to-transparent'
                        : 'opacity-0 translate-y-2'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    {item.priceLabel && (
                      <span className="rounded-lg bg-red-600/95 px-2 py-0.5 text-[10px] font-extrabold text-white shadow tabular-nums">
                        {item.priceLabel}
                      </span>
                    )}
                    <span className="rounded-lg border border-white/25 bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-md">
                      3D
                    </span>
                  </div>

                  <div className="space-y-1">
                    {item.title && (
                      <h3 className="truncate text-xs sm:text-sm font-extrabold text-white drop-shadow" dir="auto">
                        {item.title}
                      </h3>
                    )}

                    {item.materials && (isExpanded || isSelected) && (
                      <div className="grid grid-cols-2 gap-1 text-[9px] font-bold">
                        <div className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 backdrop-blur-md truncate">
                          <span className="text-blue-200">Jaaba: </span>
                          <span className="text-white tabular-nums">{item.materials.jaba}</span>
                        </div>
                        <div className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 backdrop-blur-md truncate">
                          <span className="text-red-300">Sbagha: </span>
                          <span className="text-white tabular-nums">{item.materials.sabgha}</span>
                        </div>
                        <div className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 backdrop-blur-md truncate">
                          <span className="text-blue-200">Tola: </span>
                          <span className="text-white tabular-nums">{item.materials.tola}</span>
                        </div>
                        <div className="rounded-md border border-white/15 bg-white/10 px-1.5 py-0.5 backdrop-blur-md truncate">
                          <span className="text-red-300">Robini: </span>
                          <span className="text-white tabular-nums">{item.materials.robini}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Optional captions prop when explicitly enabled */}
              {captions && item.title && (
                <div
                  dir="ltr"
                  className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-2 text-left"
                >
                  <p className="truncate text-xs font-extrabold text-white">{item.title}</p>
                  {item.subtitle && (
                    <p className="truncate text-[10px] text-blue-200/80">{item.subtitle}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
