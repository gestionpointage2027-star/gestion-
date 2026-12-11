import React, {useEffect, useRef, useState} from 'react';
import {DoorClosed, DoorOpen, Maximize2, Pause, Play, RotateCcw, RotateCw, X, ZoomIn, ZoomOut} from 'lucide-react';

interface InteractiveOven3DBoxProps {
  width: number;
  depth: number;
  height: number;
  modelName?: string;
  lightSurface?: boolean;
  squareMode?: boolean;
  previewOnly?: boolean;
  onOpenFullScreen?: () => void;
}

interface OvenMeshProps {
  width: number;
  depth: number;
  height: number;
  rotX: number;
  rotY: number;
  scale?: number;
  doorOpen: boolean;
  smoothTransition?: boolean;
  onDoorClick?: (e: React.MouseEvent) => void;
}

const Oven3DMesh: React.FC<OvenMeshProps> = ({
  width,
  depth,
  height,
  rotX,
  rotY,
  scale = 1,
  doorOpen,
  smoothTransition = false,
  onDoorClick,
}) => {
  // Normalized proportions derived from real oven dimensions (width x depth x height)
  const wPx = Math.max(132, Math.min(184, Math.round((width / 80) * 154)));
  const dPx = Math.max(82, Math.min(126, Math.round((depth / 45) * 98)));
  const hPx = Math.max(100, Math.min(144, Math.round((height / 110) * 116)));

  const halfW = wPx / 2;
  const halfD = dPx / 2;
  const halfH = hPx / 2;

  return (
    <div
      className="preserve-3d relative select-none"
      style={{
        width: `${wPx}px`,
        height: `${hPx}px`,
        transform: `scale(${scale}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
        transition: smoothTransition ? 'transform 160ms ease-out' : undefined,
      }}
    >
      {/* INTERIOR CAVITY BACK WALL */}
      <div
        className="absolute inset-0 border-2 border-slate-500/80 bg-gradient-to-b from-slate-900 via-slate-950 to-orange-950/80 shadow-inner"
        style={{transform: `translateZ(${-halfD + 3}px)`}}
      >
        {/* Glowing burner flames strip inside oven */}
        <div className="absolute inset-x-3 bottom-3 h-3 rounded-full bg-gradient-to-r from-amber-500/85 via-red-500 to-amber-500/85 blur-[1px] shadow-[0_0_16px_rgba(249,115,22,0.9)]" />
        {/* Baking shelf lines */}
        <div className="absolute inset-x-3 top-1/2 h-1 rounded bg-slate-400/70" />
      </div>

      {/* INTERIOR BAKING RACK (visible in 3D when door swings open) */}
      <div
        className="absolute left-2 right-2 border border-amber-300/65 bg-amber-500/15"
        style={{
          height: `${dPx - 14}px`,
          top: `${halfH - (dPx - 14) / 2 + 8}px`,
          transform: 'rotateX(90deg)',
        }}
      />

      {/* BACK OUTER SHELL */}
      <div
        className="absolute inset-0 border-2 border-blue-400/60 bg-gradient-to-br from-[#0B1D42] to-[#050E24]"
        style={{transform: `rotateY(180deg) translateZ(${halfD}px)`}}
      />

      {/* RIGHT OUTER WALL + GAS MANIFOLD & ROBINET */}
      <div
        className="absolute inset-y-0 border-2 border-blue-400/75 bg-gradient-to-b from-[#122B5C] via-[#0B1B3B] to-[#061128] flex flex-col items-center justify-center"
        style={{
          width: `${dPx}px`,
          left: `${halfW - halfD}px`,
          transform: `rotateY(90deg) translateZ(${halfW}px)`,
        }}
      >
        {/* Copper gas rail + red robinet valve */}
        <div className="h-2 w-12 rounded-full bg-gradient-to-r from-amber-500 to-amber-300 shadow" />
        <div className="mt-1.5 flex items-center gap-1">
          <span className="h-3.5 w-3.5 rounded-full bg-red-600 border border-white/60 shadow" />
          <span className="font-mono text-[10px] font-extrabold text-blue-100 tabular-nums" dir="ltr">
            {depth}cm
          </span>
        </div>
      </div>

      {/* LEFT OUTER WALL */}
      <div
        className="absolute inset-y-0 border-2 border-blue-400/75 bg-gradient-to-b from-[#122B5C] via-[#0B1B3B] to-[#061128]"
        style={{
          width: `${dPx}px`,
          left: `${halfW - halfD}px`,
          transform: `rotateY(-90deg) translateZ(${halfW}px)`,
        }}
      />

      {/* TOP SHELL + CHIMNEY VENT */}
      <div
        className="absolute inset-x-0 border-2 border-red-400/80 bg-gradient-to-br from-[#16336B] to-[#0B1B3B] flex items-center justify-center"
        style={{
          height: `${dPx}px`,
          top: `${halfH - halfD}px`,
          transform: `rotateX(90deg) translateZ(${halfH}px)`,
        }}
      >
        <div className="h-7 w-12 rounded-md border border-slate-300/60 bg-slate-900/90 flex items-center justify-center">
          <div className="h-4 w-8 rounded-sm bg-slate-950 border border-red-400/40" />
        </div>
      </div>

      {/* BOTTOM SHELL */}
      <div
        className="absolute inset-x-0 border-2 border-white/25 bg-slate-950/95"
        style={{
          height: `${dPx}px`,
          top: `${halfH - halfD}px`,
          transform: `rotateX(-90deg) translateZ(${halfH}px)`,
        }}
      />

      {/* 4 METAL LEGS AT BOTTOM CORNERS */}
      {[
        {x: -halfW + 10, z: halfD - 10},
        {x: halfW - 10, z: halfD - 10},
        {x: -halfW + 10, z: -halfD + 10},
        {x: halfW - 10, z: -halfD + 10},
      ].map((leg, idx) => (
        <div
          key={idx}
          className="absolute w-3.5 h-8 bg-gradient-to-b from-slate-300 to-slate-600 border border-white/40 rounded-b"
          style={{
            left: `${halfW + leg.x - 7}px`,
            top: `${hPx - 2}px`,
            transform: `translateZ(${leg.z}px)`,
          }}
        />
      ))}

      {/* FRONT OVEN FRAME (Open Cavity Border) */}
      <div
        className="preserve-3d absolute inset-0 pointer-events-none"
        style={{transform: `translateZ(${halfD}px)`}}
      >
        {/* Steel frame surround */}
        <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-r from-red-700 via-red-600 to-red-700 border-b border-red-300/50" />
        <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 border-t border-white/20" />
        <div className="absolute inset-y-0 left-0 w-3 bg-slate-800 border-r border-white/20" />
        <div className="absolute inset-y-0 right-0 w-3 bg-slate-800 border-l border-white/20" />

        {/* HINGED FRONT OVEN DOOR (Opens / Closes smoothly on Left Hinge!) */}
        <div
          onClick={onDoorClick}
          className="pointer-events-auto absolute inset-[6px] cursor-pointer rounded-md border-2 border-red-400 bg-gradient-to-br from-[#0F244D] via-[#0A1833] to-[#190915] shadow-2xl flex flex-col items-center justify-between p-2.5"
          style={{
            transformOrigin: 'left center',
            transform: doorOpen ? 'rotateY(-118deg)' : 'rotateY(0deg)',
            transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
            backfaceVisibility: 'visible',
          }}
        >
          {/* Top Door Bar + Handle */}
          <div className="flex w-full items-center justify-between px-1">
            <span className="h-2 w-2 rounded-full bg-red-400" />
            <div className="h-2 w-14 rounded-full bg-gradient-to-r from-slate-200 via-white to-slate-300 shadow" />
          </div>

          {/* Viewing Window Glass */}
          <div className="w-full flex-1 my-1.5 rounded border border-red-400/60 bg-gradient-to-b from-amber-500/20 via-orange-600/25 to-red-900/40 flex items-center justify-center backdrop-blur-[2px]">
            <span className="font-mono text-[11px] font-extrabold text-amber-100 tabular-nums drop-shadow" dir="ltr">
              {width}×{depth}
            </span>
          </div>

          {/* Bottom Hinge Accent */}
          <div className="flex w-full items-center justify-between text-[9px] font-bold text-red-200/80 px-1">
            <span>FOUR</span>
            <span>{height}cm</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export const InteractiveOven3DBox: React.FC<InteractiveOven3DBoxProps> = ({
  width,
  depth,
  height,
  modelName,
  lightSurface = false,
  squareMode = false,
  previewOnly = false,
  onOpenFullScreen,
}) => {
  const [rotY, setRotY] = useState(-28);
  const [rotX, setRotX] = useState(-16);
  const [doorOpen, setDoorOpen] = useState(false);

  // Continuous smooth turntable rotation + gentle door open/close preview
  useEffect(() => {
    const spinId = window.setInterval(() => {
      setRotY((prev) => (prev + 0.55) % 360);
    }, 30);
    const doorId = window.setInterval(() => {
      setDoorOpen((prev) => !prev);
    }, 2800);
    return () => {
      window.clearInterval(spinId);
      window.clearInterval(doorId);
    };
  }, []);

  if (previewOnly) {
    return (
      <div className="perspective-800 relative flex h-full w-full items-center justify-center py-3">
        <Oven3DMesh
          width={width}
          depth={depth}
          height={height}
          rotX={rotX}
          rotY={rotY}
          scale={1.02}
          doorOpen={doorOpen}
        />
      </div>
    );
  }

  if (squareMode) {
    return (
      <button
        type="button"
        onClick={onOpenFullScreen}
        aria-label={`3D ${modelName ?? ''}`}
        className="neu-btn group relative flex h-full w-full flex-col items-center justify-between overflow-hidden rounded-[20px] p-4 text-slate-800 transition-all duration-300 active:scale-[0.99] focus-visible:outline-none"
      >
        <div className="flex w-full items-center justify-between gap-2 z-10">
          <span className="text-sm font-extrabold text-slate-800">3D</span>
          <span className="neu-btn-round flex h-9 w-9 items-center justify-center rounded-full text-red-600">
            <Maximize2 className="h-4 w-4" />
          </span>
        </div>

        <div className="perspective-800 relative flex flex-1 w-full items-center justify-center py-4">
          <Oven3DMesh
            width={width}
            depth={depth}
            height={height}
            rotX={rotX}
            rotY={rotY}
            scale={1.08}
            doorOpen={doorOpen}
          />
        </div>

        <div className="flex w-full items-center justify-between text-xs font-bold text-slate-600 z-10">
          <span className="inline-flex items-center gap-1.5 text-red-600">
            <RotateCw className="h-3.5 w-3.5" />
            <span>360°</span>
          </span>
          <span className="font-mono tabular-nums" dir="ltr">
            {width}×{depth}×{height} cm
          </span>
        </div>
      </button>
    );
  }

  // Backward-compatible standalone card (used in ModelsSection)
  return (
    <div
      className={`neu-card flex flex-col items-center justify-center rounded-[20px] p-4 text-slate-800 ${
        lightSurface ? '' : ''
      }`}
    >
      <div className="flex w-full items-center justify-between text-xs text-slate-600 mb-2">
        <span className="font-bold text-red-600">3D</span>
        <span className="font-mono tabular-nums" dir="ltr">
          {width}×{depth}×{height} cm
        </span>
      </div>

      <div
        onClick={() => {
          if (onOpenFullScreen) {
            onOpenFullScreen();
          } else {
            setDoorOpen((d) => !d);
            setRotX((prev) => (prev === -16 ? -10 : -16));
          }
        }}
        className="perspective-800 group relative flex h-52 w-full cursor-pointer items-center justify-center"
      >
        <Oven3DMesh
          width={width}
          depth={depth}
          height={height}
          rotX={rotX}
          rotY={rotY}
          doorOpen={doorOpen}
        />

        <span className="glass-btn-red absolute bottom-1 left-2 inline-flex items-center gap-1 rounded-[20px] px-3 py-1 text-[11px] font-bold">
          {doorOpen ? <DoorOpen className="h-3.5 w-3.5" /> : <DoorClosed className="h-3.5 w-3.5" />}
          <span>{doorOpen ? 'Ouvert' : 'Fermé'}</span>
        </span>
      </div>
    </div>
  );
};

interface InteractiveOven3DStageProps {
  width: number;
  depth: number;
  height: number;
  initialScale?: number;
}

export const InteractiveOven3DStage: React.FC<InteractiveOven3DStageProps> = ({
  width,
  depth,
  height,
  initialScale = 1.45,
}) => {
  const [rotY, setRotY] = useState(-32);
  const [rotX, setRotX] = useState(-15);
  const [scale, setScale] = useState(initialScale);
  const [doorOpen, setDoorOpen] = useState(false);
  const [autoSpin, setAutoSpin] = useState(false);

  const draggingRef = useRef(false);
  const lastPointRef = useRef<{x: number; y: number} | null>(null);

  useEffect(() => {
    if (!autoSpin) return;
    const id = window.setInterval(() => {
      setRotY((prev) => prev + 0.7);
    }, 30);
    return () => window.clearInterval(id);
  }, [autoSpin]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    draggingRef.current = true;
    setAutoSpin(false);
    lastPointRef.current = {x: e.clientX, y: e.clientY};
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !lastPointRef.current) return;
    const dx = e.clientX - lastPointRef.current.x;
    const dy = e.clientY - lastPointRef.current.y;
    lastPointRef.current = {x: e.clientX, y: e.clientY};
    setRotY((prev) => prev + dx * 0.65);
    setRotX((prev) => Math.max(-75, Math.min(60, prev - dy * 0.5)));
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
    lastPointRef.current = null;
  };

  return (
    <div className="flex h-full w-full flex-col justify-between select-none bg-[#E0E5EC]">
      {/* Interactive 360° Touch/Mouse Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="perspective-800 relative flex flex-1 min-h-[280px] items-center justify-center overflow-hidden touch-none cursor-grab active:cursor-grabbing"
      >
        <div className="neu-card pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[20px] px-4 py-1 text-xs font-bold text-slate-700">
          360°
        </div>

        <Oven3DMesh
          width={width}
          depth={depth}
          height={height}
          rotX={rotX}
          rotY={rotY}
          scale={scale}
          doorOpen={doorOpen}
          smoothTransition={!draggingRef.current}
          onDoorClick={(e) => {
            e.stopPropagation();
            setDoorOpen((d) => !d);
          }}
        />
      </div>

      {/* Bottom Floating Controls: Open/Close Door, Spin, Zoom, Reset */}
      <div className="flex flex-wrap items-center justify-center gap-3 px-3 py-4">
        <button
          type="button"
          onClick={() => setDoorOpen((d) => !d)}
          className="glass-btn-red flex h-11 items-center gap-2 rounded-[20px] px-4 text-xs sm:text-sm font-extrabold"
        >
          {doorOpen ? <DoorClosed className="h-4 w-4" /> : <DoorOpen className="h-4 w-4" />}
          <span>{doorOpen ? 'Fermer' : 'Ouvrir'}</span>
        </button>

        <button
          type="button"
          onClick={() => setAutoSpin((s) => !s)}
          className={`flex h-11 items-center gap-2 rounded-[20px] px-4 text-xs sm:text-sm font-extrabold ${
            autoSpin ? 'neu-pressed text-red-600' : 'neu-btn text-slate-800'
          }`}
        >
          {autoSpin ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          <span>{autoSpin ? 'Pause' : 'Rotation'}</span>
        </button>

        <button
          type="button"
          onClick={() => setScale((s) => Math.min(2.4, Number((s + 0.2).toFixed(2))))}
          aria-label="Zoom +"
          className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-slate-800 hover:text-red-600"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => setScale((s) => Math.max(0.85, Number((s - 0.2).toFixed(2))))}
          aria-label="Zoom -"
          className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-slate-800 hover:text-red-600"
        >
          <ZoomOut className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setRotY(-32);
            setRotX(-15);
            setScale(initialScale);
            setDoorOpen(false);
          }}
          aria-label="Réinitialiser"
          className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-slate-800 hover:text-red-600"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

interface InteractiveOven3DFullScreenModalProps {
  modelName: string;
  width: number;
  depth: number;
  height: number;
  onClose: () => void;
}

export const InteractiveOven3DFullScreenModal: React.FC<InteractiveOven3DFullScreenModalProps> = ({
  modelName,
  width,
  depth,
  height,
  onClose,
}) => {
  return (
    <div
      dir="ltr"
      className="fixed inset-0 z-[75] flex flex-col justify-between bg-[#E0E5EC] text-slate-800 select-none animate-fade-slide-up"
    >
      {/* Top Minimal Floating Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate text-base sm:text-xl font-extrabold text-slate-800" dir="auto">
            {modelName} · 3D
          </span>
          <span className="hidden sm:inline font-mono text-xs text-slate-600 tabular-nums" dir="ltr">
            {width}×{depth}×{height} cm
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="neu-btn-round flex h-11 w-11 items-center justify-center rounded-full text-red-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden">
        <InteractiveOven3DStage width={width} depth={depth} height={height} initialScale={1.55} />
      </div>
    </div>
  );
};
