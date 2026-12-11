import React, {useMemo, useState} from 'react';
import {Check, Copy, MessageSquare, Printer, Scissors, Send, X} from 'lucide-react';
import {ProfileRole} from '../types';
import {
  CompteCostRow,
  CompteQuoteReport,
  CuttingPattern,
  formatCuttingSheetText,
} from '../utils/cuttingOptimizer';

interface CuttingOrderSheetModalProps {
  report: CompteQuoteReport;
  senderRole: ProfileRole;
  fullScreen?: boolean;
  hidePrices?: boolean;
  onSendAsNote?: (authorRole: ProfileRole, content: string) => void;
  onClose: () => void;
}

interface ExpandedCutSegment {
  label: string;
  lengthCm: number;
}

function parseBarLengthCm(row: CompteCostRow): number {
  const match = row.unitLabel.match(/(\d+)\s*cm/i);
  if (match) {
    const n = Number(match[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 600;
}

function isSheetMaterial(row: CompteCostRow): boolean {
  const name = row.materialName.toLowerCase();
  const id = row.materialId.toLowerCase();
  return id.includes('tola') || name.includes('tola') || name.includes('tôle');
}

export const CuttingOrderSheetModal: React.FC<CuttingOrderSheetModalProps> = ({
  report,
  senderRole,
  fullScreen = false,
  hidePrices = false,
  onSendAsNote,
  onClose,
}) => {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [selectedPatternIdx, setSelectedPatternIdx] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const selectedRow = useMemo(
    () => report.costRows.find((r) => r.materialId === selectedMaterialId) ?? null,
    [report.costRows, selectedMaterialId],
  );

  const materialPatterns = useMemo<CuttingPattern[]>(() => {
    if (!selectedRow) return [];
    return report.cuttingPatterns.filter(
      (p) => p.materialName === selectedRow.materialName,
    );
  }, [report.cuttingPatterns, selectedRow]);

  const materialCutSpecs = useMemo(() => {
    if (!selectedRow) return [];
    return report.cutSpecs.filter(
      (c) => c.materialName === selectedRow.materialName,
    );
  }, [report.cutSpecs, selectedRow]);

  const materialAssemblyItems = useMemo(() => {
    if (!selectedRow) return [];
    return report.assemblyItems.filter(
      (a) => a.materialName === selectedRow.materialName,
    );
  }, [report.assemblyItems, selectedRow]);

  const activePattern =
    materialPatterns[selectedPatternIdx] ?? materialPatterns[0] ?? null;

  const handlePrint = () => {
    window.print();
  };

  const handleShareOrCopy = async () => {
    const text = formatCuttingSheetText(report);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Découpe — ${report.model.name}`,
          text,
        });
        setStatusMsg('Envoyé');
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(text);
      setStatusMsg('Copié');
    } catch {
      setStatusMsg('Prêt');
    }
  };

  const handleSendToNotes = () => {
    if (!onSendAsNote) return;
    onSendAsNote(senderRole, formatCuttingSheetText(report));
    setStatusMsg('Envoyé');
  };

  // Render STEP 2: Full-Screen 100% White Paper + Black Hand-Drawn Lines + Red Cuts (NO 3D, NO Scroll, NO other colors)
  const renderWhitePaperDiagram = () => {
    if (!selectedRow) return null;

    const isBar =
      materialPatterns.length > 0 ||
      materialCutSpecs.some((c) => c.sizeCm > 0) ||
      selectedRow.unitLabel.toLowerCase().includes('bar');
    const isSheet = !isBar && isSheetMaterial(selectedRow);

    if (isBar) {
      const barLenCm = parseBarLengthCm(selectedRow);
      const segments: ExpandedCutSegment[] = [];

      if (activePattern) {
        activePattern.cuts.forEach((c) => {
          for (let i = 0; i < c.count; i++) {
            segments.push({label: c.label, lengthCm: c.lengthCm});
          }
        });
      } else {
        // Fallback pack from cutSpecs if pattern wasn't precomputed
        let acc = 0;
        for (const spec of materialCutSpecs) {
          for (let i = 0; i < spec.qtyPerFour; i++) {
            if (acc + spec.sizeCm <= barLenCm) {
              segments.push({label: spec.pieceName, lengthCm: spec.sizeCm});
              acc += spec.sizeCm;
            }
          }
        }
      }

      const usedSum = segments.reduce((sum, s) => sum + s.lengthCm, 0);
      const safeBarLen = Math.max(barLenCm, usedSum);
      const chuteCm = Math.max(0, Number((safeBarLen - usedSum).toFixed(1)));
      const metersLabel = Number((safeBarLen / 100).toFixed(2));

      // SVG geometry: tube spans x=50..1070 (total width 1020)
      const tubeX = 50;
      const tubeW = 1020;
      const tubeY = 122;
      const tubeH = 84;

      let cursorX = tubeX;
      const placedSegments = segments.map((seg, idx) => {
        const w = (seg.lengthCm / safeBarLen) * tubeW;
        const startX = cursorX;
        cursorX += w;
        return {
          ...seg,
          idx,
          x: startX,
          w,
          endX: cursorX,
        };
      });

      const chuteX = cursorX;
      const chuteW = Math.max(0, tubeX + tubeW - chuteX);

      // Cut boundaries (between segments, plus after last segment if chute > 0)
      const cutLines = placedSegments
        .filter((seg, i) => i < placedSegments.length - 1 || chuteCm > 0)
        .map((seg, i) => ({
          cutNum: i + 1,
          x: seg.endX,
          staggerHigh: i % 2 === 1,
        }));

      // Equation string matching "76 cm + 76 cm + 48 cm chute = TOTAL LENGTH 200 cm = 2m"
      const equationParts =
        segments.length <= 7
          ? segments.map((s) => `${s.lengthCm} cm`)
          : activePattern
            ? activePattern.cuts.map((c) =>
                c.count > 1 ? `${c.count}×${c.lengthCm} cm` : `${c.lengthCm} cm`,
              )
            : segments.map((s) => `${s.lengthCm} cm`);

      const equationText = `${equationParts.join(' + ')}${
        chuteCm > 0 ? ` + ${chuteCm} cm chute` : ''
      } = TOTAL LENGTH ${safeBarLen} cm = ${metersLabel}m`;

      return (
        <div className="fixed inset-0 z-[95] flex h-screen w-screen flex-col justify-between overflow-hidden bg-white p-4 sm:p-8 text-[#111111] select-none">
          {/* Top Row: Material Name + Pattern Switcher (if >1) + Small Red X */}
          <div className="flex shrink-0 items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <h2 className="truncate text-lg sm:text-2xl font-black tracking-tight text-[#111111]">
                {selectedRow.materialName}
              </h2>
              {activePattern && (
                <span className="border-2 border-[#111111] px-2.5 py-0.5 font-mono text-xs sm:text-sm font-black text-[#111111] tabular-nums">
                  {activePattern.barCount} × {metersLabel}m
                </span>
              )}
              {materialPatterns.length > 1 && (
                <div className="no-print flex items-center gap-1.5">
                  {materialPatterns.map((pat, idx) => (
                    <button
                      key={pat.patternKey}
                      type="button"
                      onClick={() => setSelectedPatternIdx(idx)}
                      className={`border-2 px-2.5 py-1 font-mono text-xs font-black transition-colors ${
                        selectedPatternIdx === idx
                          ? 'border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#111111] bg-white text-[#111111] hover:bg-neutral-100'
                      }`}
                    >
                      #{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="no-print flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                aria-label="Imprimer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#111111] bg-white text-[#111111] hover:bg-neutral-100"
              >
                <Printer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedMaterialId(null)}
                aria-label="Fermer"
                className="flex h-[35px] w-[35px] items-center justify-center rounded-full bg-white text-red-600 shadow-md"
              >
                <X className="h-4 w-4 stroke-[2.75]" />
              </button>
            </div>
          </div>

          {/* Center: Hand-Drawn Black Tube + Red Cut Lines (SVG scales 100% with zero scroll) */}
          <div className="flex flex-1 min-h-0 flex-col items-center justify-center py-2">
            <svg
              viewBox="0 0 1120 310"
              preserveAspectRatio="xMidYMid meet"
              className="h-full max-h-[58vh] w-full max-w-6xl"
              role="img"
              aria-label={selectedRow.materialName}
            >
              <defs>
                {/* Subtle hand-drawn pen wobble for black lines & red cut lines */}
                <filter id="hand-sketch" x="-5%" y="-10%" width="110%" height="120%">
                  <feTurbulence
                    type="turbulence"
                    baseFrequency="0.025"
                    numOctaves="2"
                    result="noise"
                    seed="7"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="1.6"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>

                {/* Pure black diagonal hatch pattern for chute */}
                <pattern
                  id="chute-hatch"
                  width="12"
                  height="12"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="12"
                    stroke="#111111"
                    strokeWidth="1.8"
                    strokeOpacity="0.22"
                  />
                </pattern>
              </defs>

              {/* Chute Hatch Fill (pure black thin lines on white) */}
              {chuteW > 2 && (
                <rect
                  x={chuteX}
                  y={tubeY}
                  width={chuteW}
                  height={tubeH}
                  fill="url(#chute-hatch)"
                />
              )}

              {/* Hand-Drawn Black Outer Tube */}
              <rect
                x={tubeX}
                y={tubeY}
                width={tubeW}
                height={tubeH}
                rx="3"
                fill="none"
                stroke="#111111"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter="url(#hand-sketch)"
              />

              {/* Segment Length Labels in Black */}
              {placedSegments.map((seg) => {
                const cx = seg.x + seg.w / 2;
                const isNarrow = seg.w < 78;
                return (
                  <g key={`seg-${seg.idx}`}>
                    {isNarrow ? (
                      <>
                        <text
                          x={cx}
                          y={tubeY + 37}
                          textAnchor="middle"
                          fill="#111111"
                          fontSize="17"
                          fontWeight="900"
                          fontFamily="ui-monospace, monospace"
                        >
                          {seg.lengthCm}
                        </text>
                        <text
                          x={cx}
                          y={tubeY + 56}
                          textAnchor="middle"
                          fill="#111111"
                          fontSize="12"
                          fontWeight="800"
                        >
                          cm
                        </text>
                      </>
                    ) : (
                      <text
                        x={cx}
                        y={tubeY + 50}
                        textAnchor="middle"
                        fill="#111111"
                        fontSize="22"
                        fontWeight="900"
                        fontFamily="ui-monospace, monospace"
                      >
                        {seg.lengthCm} cm
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Chute Label */}
              {chuteCm > 0 && chuteW > 2 && (
                <g>
                  {chuteW >= 64 ? (
                    <>
                      <text
                        x={chuteX + chuteW / 2}
                        y={tubeY + 38}
                        textAnchor="middle"
                        fill="#111111"
                        fontSize="16"
                        fontWeight="900"
                        fontFamily="ui-monospace, monospace"
                      >
                        {chuteCm} cm
                      </text>
                      <text
                        x={chuteX + chuteW / 2}
                        y={tubeY + 58}
                        textAnchor="middle"
                        fill="#111111"
                        fontSize="13"
                        fontWeight="800"
                      >
                        chute
                      </text>
                    </>
                  ) : (
                    <text
                      x={Math.min(1068, chuteX + chuteW / 2)}
                      y={tubeY + tubeH + 22}
                      textAnchor="end"
                      fill="#111111"
                      fontSize="13"
                      fontWeight="900"
                    >
                      {chuteCm} cm chute
                    </text>
                  )}
                </g>
              )}

              {/* RED ONLY Cut Lines + CUT 1, CUT 2 Labels */}
              {cutLines.map((cut) => {
                const labelY = cut.staggerHigh ? 48 : 80;
                return (
                  <g key={`cut-${cut.cutNum}`}>
                    <line
                      x1={cut.x}
                      y1={labelY + 8}
                      x2={cut.x}
                      y2={tubeY - 8}
                      stroke="#DC2626"
                      strokeWidth="1.6"
                    />
                    <line
                      x1={cut.x}
                      y1={tubeY - 12}
                      x2={cut.x}
                      y2={tubeY + tubeH + 14}
                      stroke="#DC2626"
                      strokeWidth="3.8"
                      strokeDasharray="9 5"
                      strokeLinecap="round"
                      filter="url(#hand-sketch)"
                    />
                    <text
                      x={cut.x}
                      y={labelY}
                      textAnchor="middle"
                      fill="#DC2626"
                      fontSize="16"
                      fontWeight="900"
                      letterSpacing="0.5"
                    >
                      CUT {cut.cutNum}
                    </text>
                  </g>
                );
              })}

              {/* Black Bottom Total Dimension Bracket */}
              <g filter="url(#hand-sketch)">
                <line
                  x1={tubeX}
                  y1={258}
                  x2={tubeX + tubeW}
                  y2={258}
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <line
                  x1={tubeX}
                  y1={246}
                  x2={tubeX}
                  y2={270}
                  stroke="#111111"
                  strokeWidth="2.5"
                />
                <line
                  x1={tubeX + tubeW}
                  y1={246}
                  x2={tubeX + tubeW}
                  y2={270}
                  stroke="#111111"
                  strokeWidth="2.5"
                />
              </g>
              <rect x="330" y="242" width="460" height="32" fill="#FFFFFF" />
              <text
                x="560"
                y="265"
                textAnchor="middle"
                fill="#111111"
                fontSize="19"
                fontWeight="900"
                fontFamily="ui-monospace, monospace"
              >
                TOTAL LENGTH {safeBarLen} cm = {metersLabel}m
              </text>
            </svg>

            {/* Hand-Written Black Equation */}
            <p className="mt-2 max-w-4xl px-2 text-center font-mono text-sm sm:text-xl font-black text-[#111111] tracking-tight">
              {equationText}
            </p>
          </div>

          {/* Bottom Black Workshop Notes */}
          <div className="shrink-0 border-t-2 border-[#111111] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-[#111111]">
            <div className="space-y-0.5 font-mono">
              <p>material: metal tube ({selectedRow.materialName})</p>
              <p>measure &amp; cut as shown</p>
              <p>
                use saw at <span className="text-[#DC2626]">red lines</span>
              </p>
            </div>
            <span className="font-mono text-xs sm:text-sm font-black text-[#111111] tabular-nums">
              {report.model.name} · {report.quantity}
            </span>
          </div>
        </div>
      );
    }

    if (isSheet) {
      const sheetW = 200;
      const sheetH = 100;
      const panelW = Math.min(sheetW, Math.max(20, report.model.dimensions.width));
      const panelH = Math.min(sheetH, Math.max(20, report.model.dimensions.depth));
      const colsFit = Math.max(1, Math.floor(sheetW / panelW));
      const rowsFit = Math.max(1, Math.floor(sheetH / panelH));

      const svgX = 150;
      const svgY = 55;
      const svgW = 720;
      const svgH = 220;

      const panelPxW = (panelW / sheetW) * svgW;
      const panelPxH = (panelH / sheetH) * svgH;

      const vCuts: number[] = [];
      for (let c = 1; c <= colsFit; c++) {
        const cx = svgX + c * panelPxW;
        if (cx < svgX + svgW - 2) vCuts.push(cx);
      }
      const hCuts: number[] = [];
      for (let r = 1; r <= rowsFit; r++) {
        const cy = svgY + r * panelPxH;
        if (cy < svgY + svgH - 2) hCuts.push(cy);
      }

      const chuteWcm = Math.max(0, sheetW - colsFit * panelW);
      const chuteHcm = Math.max(0, sheetH - rowsFit * panelH);

      let cutCounter = 0;

      return (
        <div className="fixed inset-0 z-[95] flex h-screen w-screen flex-col justify-between overflow-hidden bg-white p-4 sm:p-8 text-[#111111] select-none">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <h2 className="truncate text-lg sm:text-2xl font-black text-[#111111]">
                {selectedRow.materialName} · 200×100 cm
              </h2>
              <span className="border-2 border-[#111111] px-2.5 py-0.5 font-mono text-xs sm:text-sm font-black tabular-nums">
                {selectedRow.neededUnits} {selectedRow.unitLabel}
              </span>
            </div>

            <div className="no-print flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                aria-label="Imprimer"
                className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#111111] bg-white text-[#111111] hover:bg-neutral-100"
              >
                <Printer className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedMaterialId(null)}
                aria-label="Fermer"
                className="flex h-[35px] w-[35px] items-center justify-center rounded-full bg-white text-red-600 shadow-md"
              >
                <X className="h-4 w-4 stroke-[2.75]" />
              </button>
            </div>
          </div>

          <div className="flex flex-1 min-h-0 flex-col items-center justify-center py-2">
            <svg
              viewBox="0 0 1000 340"
              preserveAspectRatio="xMidYMid meet"
              className="h-full max-h-[58vh] w-full max-w-5xl"
              role="img"
              aria-label={selectedRow.materialName}
            >
              <defs>
                <filter id="sheet-sketch" x="-5%" y="-10%" width="110%" height="120%">
                  <feTurbulence
                    type="turbulence"
                    baseFrequency="0.025"
                    numOctaves="2"
                    result="noise"
                    seed="11"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="1.5"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
                <pattern
                  id="sheet-chute"
                  width="12"
                  height="12"
                  patternTransform="rotate(45 0 0)"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="12"
                    stroke="#111111"
                    strokeWidth="1.8"
                    strokeOpacity="0.2"
                  />
                </pattern>
              </defs>

              {/* Chute Hatch Right & Bottom */}
              {chuteWcm > 0 && (
                <rect
                  x={svgX + colsFit * panelPxW}
                  y={svgY}
                  width={svgW - colsFit * panelPxW}
                  height={svgH}
                  fill="url(#sheet-chute)"
                />
              )}
              {chuteHcm > 0 && (
                <rect
                  x={svgX}
                  y={svgY + rowsFit * panelPxH}
                  width={colsFit * panelPxW}
                  height={svgH - rowsFit * panelPxH}
                  fill="url(#sheet-chute)"
                />
              )}

              {/* Hand-Drawn Black 200x100cm Sheet */}
              <rect
                x={svgX}
                y={svgY}
                width={svgW}
                height={svgH}
                fill="none"
                stroke="#111111"
                strokeWidth="3.8"
                filter="url(#sheet-sketch)"
              />

              {/* Panel Measurements */}
              {Array.from({length: rowsFit}).map((_, r) =>
                Array.from({length: colsFit}).map((__, c) => (
                  <text
                    key={`p-${r}-${c}`}
                    x={svgX + c * panelPxW + panelPxW / 2}
                    y={svgY + r * panelPxH + panelPxH / 2 + 6}
                    textAnchor="middle"
                    fill="#111111"
                    fontSize="18"
                    fontWeight="900"
                    fontFamily="ui-monospace, monospace"
                  >
                    {panelW} × {panelH} cm
                  </text>
                )),
              )}

              {/* RED Vertical Cuts */}
              {vCuts.map((cx) => {
                cutCounter += 1;
                return (
                  <g key={`vc-${cutCounter}`}>
                    <line
                      x1={cx}
                      y1={svgY - 12}
                      x2={cx}
                      y2={svgY + svgH + 12}
                      stroke="#DC2626"
                      strokeWidth="3.5"
                      strokeDasharray="8 5"
                      filter="url(#sheet-sketch)"
                    />
                    <text
                      x={cx}
                      y={svgY - 20}
                      textAnchor="middle"
                      fill="#DC2626"
                      fontSize="16"
                      fontWeight="900"
                    >
                      CUT {cutCounter}
                    </text>
                  </g>
                );
              })}

              {/* RED Horizontal Cuts */}
              {hCuts.map((cy) => {
                cutCounter += 1;
                return (
                  <g key={`hc-${cutCounter}`}>
                    <line
                      x1={svgX - 12}
                      y1={cy}
                      x2={svgX + svgW + 12}
                      y2={cy}
                      stroke="#DC2626"
                      strokeWidth="3.5"
                      strokeDasharray="8 5"
                      filter="url(#sheet-sketch)"
                    />
                    <text
                      x={svgX + svgW + 22}
                      y={cy + 5}
                      textAnchor="start"
                      fill="#DC2626"
                      fontSize="15"
                      fontWeight="900"
                    >
                      CUT {cutCounter}
                    </text>
                  </g>
                );
              })}

              {/* Sheet Dimensions in Black */}
              <text
                x={svgX - 24}
                y={svgY + svgH / 2}
                textAnchor="middle"
                fill="#111111"
                fontSize="17"
                fontWeight="900"
                fontFamily="ui-monospace, monospace"
                transform={`rotate(-90 ${svgX - 24} ${svgY + svgH / 2})`}
              >
                100 cm
              </text>
              <text
                x={svgX + svgW / 2}
                y={svgY + svgH + 38}
                textAnchor="middle"
                fill="#111111"
                fontSize="19"
                fontWeight="900"
                fontFamily="ui-monospace, monospace"
              >
                TOTAL SHEET 200 cm × 100 cm
              </text>
            </svg>

            <p className="mt-2 px-2 text-center font-mono text-sm sm:text-xl font-black text-[#111111]">
              {colsFit * rowsFit}× ({panelW} × {panelH} cm)
              {chuteWcm > 0 || chuteHcm > 0 ? ' + chute' : ''} = TOTAL 200 × 100 cm
            </p>
          </div>

          <div className="shrink-0 border-t-2 border-[#111111] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-[#111111]">
            <div className="space-y-0.5 font-mono">
              <p>material: metal sheet ({selectedRow.materialName})</p>
              <p>measure &amp; cut as shown</p>
              <p>
                use saw at <span className="text-[#DC2626]">red lines</span>
              </p>
            </div>
            <span className="font-mono text-xs sm:text-sm font-black text-[#111111] tabular-nums">
              {report.model.name} · {report.quantity}
            </span>
          </div>
        </div>
      );
    }

    // Fallback for unit accessories (Robini, Sbagha, etc.): Pure White + Black + Red schematic
    return (
      <div className="fixed inset-0 z-[95] flex h-screen w-screen flex-col justify-between overflow-hidden bg-white p-4 sm:p-8 text-[#111111] select-none">
        <div className="flex shrink-0 items-center justify-between gap-3">
          <h2 className="truncate text-lg sm:text-2xl font-black text-[#111111]">
            {selectedRow.materialName}
          </h2>
          <button
            type="button"
            onClick={() => setSelectedMaterialId(null)}
            aria-label="Fermer"
            className="flex h-[35px] w-[35px] items-center justify-center rounded-full bg-white text-red-600 shadow-md"
          >
            <X className="h-4 w-4 stroke-[2.75]" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 flex-col items-center justify-center">
          <svg
            viewBox="0 0 800 280"
            preserveAspectRatio="xMidYMid meet"
            className="h-full max-h-[52vh] w-full max-w-3xl"
            role="img"
            aria-label={selectedRow.materialName}
          >
            <rect
              x="120"
              y="60"
              width="560"
              height="150"
              fill="none"
              stroke="#111111"
              strokeWidth="4"
            />
            <line
              x1="400"
              y1="40"
              x2="400"
              y2="230"
              stroke="#DC2626"
              strokeWidth="3.5"
              strokeDasharray="8 5"
            />
            <text
              x="260"
              y="142"
              textAnchor="middle"
              fill="#111111"
              fontSize="26"
              fontWeight="900"
              fontFamily="ui-monospace, monospace"
            >
              {selectedRow.neededUnits}
            </text>
            <text
              x="540"
              y="142"
              textAnchor="middle"
              fill="#111111"
              fontSize="22"
              fontWeight="900"
            >
              {selectedRow.unitLabel}
            </text>
          </svg>

          <p className="mt-2 text-center font-mono text-base sm:text-xl font-black text-[#111111]">
            {selectedRow.neededUnits} {selectedRow.unitLabel} ·{' '}
            {materialAssemblyItems.map((a) => `${a.pieceName} (${a.sizeLabel})`).join(' · ') ||
              report.model.name}
          </p>
        </div>

        <div className="shrink-0 border-t-2 border-[#111111] pt-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-[#111111]">
          <div className="space-y-0.5 font-mono">
            <p>material: {selectedRow.materialName}</p>
            <p>measure &amp; cut as shown</p>
            <p>
              use saw at <span className="text-[#DC2626]">red lines</span>
            </p>
          </div>
          <span className="font-mono text-xs sm:text-sm font-black text-[#111111] tabular-nums">
            {report.model.name} · {report.quantity}
          </span>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* STEP 1: MATERIALS LIST ONLY (100vh NO SCROLL, COMPACT SQUARES, 35px WHITE/RED X) */}
      <div
        className={`fixed inset-0 z-[80] flex h-screen w-screen items-center justify-center bg-[#E0E5EC]/85 backdrop-blur-sm overflow-hidden ${
          fullScreen ? 'p-0' : 'p-2 sm:p-4'
        }`}
      >
        <div
          dir="ltr"
          className={`print-only-sheet neu-card flex flex-col overflow-hidden animate-fade-slide-up ${
            fullScreen
              ? 'h-full w-full max-h-none max-w-none !rounded-none'
              : 'h-full max-h-[94vh] w-full max-w-4xl rounded-[20px]'
          }`}
        >
          {/* Header Bar */}
          <div className="no-print flex h-12 shrink-0 items-center justify-between px-4 text-slate-800">
            <div className="flex items-center gap-2 min-w-0">
              <Scissors className="h-4 w-4 text-red-600 shrink-0" />
              <span className="style-thermal-title truncate text-sm sm:text-base font-extrabold">
                Découpe — {report.model.name} ({report.quantity})
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleShareOrCopy}
                aria-label="Envoyer"
                className="glass-btn-red flex h-8 items-center gap-1.5 rounded-[20px] px-3 text-xs font-extrabold"
              >
                {typeof navigator !== 'undefined' && typeof navigator.share === 'function' ? (
                  <Send className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">Envoyer</span>
              </button>

              {!hidePrices && onSendAsNote && (
                <button
                  type="button"
                  onClick={handleSendToNotes}
                  aria-label="Notes"
                  className="neu-btn flex h-8 items-center gap-1.5 rounded-[20px] px-3 text-xs font-extrabold text-slate-800"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-red-600" />
                  <span className="hidden sm:inline">Notes</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Fermer"
                className="flex h-[35px] w-[35px] items-center justify-center rounded-full bg-white text-red-600 shadow-md transition-transform hover:scale-105 active:scale-95"
              >
                <X className="h-4 w-4 stroke-[2.75]" />
              </button>
            </div>
          </div>

          {statusMsg && (
            <div className="no-print neu-inset mx-4 mt-1 flex shrink-0 items-center gap-2 rounded-[16px] px-3 py-1.5 text-xs font-bold text-emerald-700">
              <Check className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Compact Squares Grid Only (NO SCROLL) */}
          <div className="flex flex-1 min-h-0 flex-col overflow-hidden p-3 sm:p-4">
            <div
              className={`grid flex-1 min-h-0 overflow-hidden auto-rows-fr gap-2.5 sm:gap-3.5 ${
                report.costRows.length > 4 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2'
              }`}
            >
              {report.costRows.map((row) => {
                const specs = report.cutSpecs.filter(
                  (c) => c.materialName === row.materialName,
                );
                const uniqueLengths = Array.from(new Set(specs.map((s) => s.sizeCm)));

                return (
                  <button
                    key={row.materialId}
                    type="button"
                    onClick={() => {
                      setSelectedPatternIdx(0);
                      setSelectedMaterialId(row.materialId);
                    }}
                    className="neu-btn group flex h-full min-h-0 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-[20px] p-2.5 sm:p-3.5 text-center transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <h3 className="w-full truncate text-xs sm:text-base font-black text-slate-800" dir="auto">
                      {row.materialName}
                    </h3>
                    <p className="neu-inset rounded-[14px] px-2.5 py-1 font-mono text-xs sm:text-base font-black text-red-600 tabular-nums">
                      {row.neededUnits} {row.unitLabel}
                    </p>
                    {uniqueLengths.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {uniqueLengths.slice(0, 3).map((len) => (
                          <span
                            key={len}
                            className="rounded-[12px] bg-[#E0E5EC]/70 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums"
                          >
                            {len}cm
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* STEP 2 & 3: FULL-SCREEN WHITE/BLACK/RED CUTTING PAPER DIAGRAM */}
      {renderWhitePaperDiagram()}
    </>
  );
};
