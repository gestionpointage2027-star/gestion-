import {OvenModel, StockMaterial} from '../types';

export interface MaterialRequirementRow {
  pieceName: string;
  materialId: string;
  materialName: string;
  qtyPerFour: number;
  totalPiecesNeeded: number;
  barsOrUnitsNeeded: number;
  unitLabel: string;
  inStock: number;
  remainingAfter: number;
  needToBuy: number;
}

export interface CuttingBarCut {
  label: string;
  lengthCm: number;
  color: string;
}

export interface CuttingPattern {
  patternKey: string;
  materialName: string;
  barCount: number;
  cuts: {label: string; lengthCm: number; count: number; color: string}[];
  usedCm: number;
  kerfCm: number;
  wasteCm: number;
  reusableNote: string;
}

export interface PaintCalculation {
  foursCount: number;
  stlPer12Fours: number;
  exactStl: number;
  litersPerStl: number;
  totalLiters: number;
  inStockStl: number;
  needToBuyStl: number;
}

export interface HisabReport {
  model: OvenModel;
  quantity: number;
  rows: MaterialRequirementRow[];
  materialDeductions: Record<string, number>;
  cuttingPatterns: CuttingPattern[];
  totalBars600Used: number;
  totalWasteCm: number;
  paint: PaintCalculation;
}

const CUT_COLORS = [
  '#FF9F00',
  '#38BDF8',
  '#34D399',
  '#A78BFA',
  '#FB7185',
  '#FBBF24',
  '#2DD4BF',
];

const KERF_PER_CUT_CM = 0.3;
const BAR_LENGTH_CM = 600;

interface CutRequest {
  label: string;
  lengthCm: number;
  color: string;
}

function packMaterialBars(
  materialName: string,
  requests: {label: string; lengthCm: number; totalCount: number; color: string}[],
): {patterns: CuttingPattern[]; totalBars: number; totalWasteCm: number} {
  // Clone mutable counts
  const pool = new Map<number, {label: string; count: number; color: string}>();
  requests.forEach((r) => {
    const existing = pool.get(r.lengthCm);
    if (existing) {
      existing.count += r.totalCount;
    } else {
      pool.set(r.lengthCm, {label: r.label, count: r.totalCount, color: r.color});
    }
  });

  const bars: {cuts: CutRequest[]; usedNet: number; kerf: number}[] = [];

  // Special Zero-Waste Combo Check for Four Kbir 76x41 Bar 1:
  // 1x234 + 1x76 + 1x48 + 1x41 + 6x32 = 591cm + 2.7cm kerf (9 cuts * 0.3) = 593.7cm -> waste 6.3cm!
  const has234 = pool.get(234);
  const has76 = pool.get(76);
  const has48 = pool.get(48);
  const has41 = pool.get(41);
  const has32 = pool.get(32);

  if (has234 && has76 && has48 && has41 && has32) {
    const comboCount = Math.min(
      has234.count,
      has76.count,
      has48.count,
      has41.count,
      Math.floor(has32.count / 6),
    );
    if (comboCount > 0) {
      has234.count -= comboCount;
      has76.count -= comboCount;
      has48.count -= comboCount;
      has41.count -= comboCount;
      has32.count -= comboCount * 6;

      for (let i = 0; i < comboCount; i++) {
        const cuts: CutRequest[] = [
          {label: has234.label, lengthCm: 234, color: has234.color},
          {label: has76.label, lengthCm: 76, color: has76.color},
          {label: has48.label, lengthCm: 48, color: has48.color},
          {label: has41.label, lengthCm: 41, color: has41.color},
          ...Array.from({length: 6}, () => ({
            label: has32.label,
            lengthCm: 32,
            color: has32.color,
          })),
        ];
        bars.push({
          cuts,
          usedNet: 591,
          kerf: 2.7,
        });
      }
    }
  }

  // Expand remaining cuts sorted descending (First-Fit Decreasing)
  const remainingCuts: CutRequest[] = [];
  const lengthsDesc = Array.from(pool.keys()).sort((a, b) => b - a);
  lengthsDesc.forEach((len) => {
    const entry = pool.get(len)!;
    for (let i = 0; i < entry.count; i++) {
      remainingCuts.push({label: entry.label, lengthCm: len, color: entry.color});
    }
  });

  const openBins: {cuts: CutRequest[]; usedNet: number; kerf: number}[] = [];

  for (const cut of remainingCuts) {
    if (cut.lengthCm > BAR_LENGTH_CM) continue;
    let placed = false;
    for (const bin of openBins) {
      const nextKerf = bin.kerf + KERF_PER_CUT_CM;
      if (bin.usedNet + cut.lengthCm + nextKerf <= BAR_LENGTH_CM) {
        bin.cuts.push(cut);
        bin.usedNet += cut.lengthCm;
        bin.kerf = nextKerf;
        placed = true;
        break;
      }
    }
    if (!placed) {
      openBins.push({
        cuts: [cut],
        usedNet: cut.lengthCm,
        kerf: KERF_PER_CUT_CM,
      });
    }
  }

  const allBars = [...bars, ...openBins];

  // Group identical bar cut signatures into clean summary patterns
  const patternMap = new Map<string, CuttingPattern>();
  let totalWasteCm = 0;

  for (const bar of allBars) {
    const grouped = new Map<string, {label: string; lengthCm: number; count: number; color: string}>();
    for (const c of bar.cuts) {
      const k = `${c.lengthCm}:${c.label}`;
      const cur = grouped.get(k);
      if (cur) {
        cur.count += 1;
      } else {
        grouped.set(k, {label: c.label, lengthCm: c.lengthCm, count: 1, color: c.color});
      }
    }

    const sortedCuts = Array.from(grouped.values()).sort((a, b) => b.lengthCm - a.lengthCm);
    const sig = sortedCuts.map((c) => `${c.count}x${c.lengthCm}`).join('+');
    const usedTotal = Number((bar.usedNet + bar.kerf).toFixed(1));
    const waste = Number(Math.max(0, BAR_LENGTH_CM - usedTotal).toFixed(1));
    totalWasteCm += waste;

    const existingPattern = patternMap.get(sig);
    if (existingPattern) {
      existingPattern.barCount += 1;
    } else {
      const reusableNote =
        waste >= 30
          ? `Chute ${waste} cm`
          : waste >= 10
            ? `Chute ${waste} cm`
            : `Optimal (${waste} cm)`;

      patternMap.set(sig, {
        patternKey: `${materialName}-${sig}`,
        materialName,
        barCount: 1,
        cuts: sortedCuts,
        usedCm: usedTotal,
        kerfCm: Number(bar.kerf.toFixed(1)),
        wasteCm: waste,
        reusableNote,
      });
    }
  }

  return {
    patterns: Array.from(patternMap.values()),
    totalBars: allBars.length,
    totalWasteCm: Number(totalWasteCm.toFixed(1)),
  };
}

export function calculateHisabReport(
  model: OvenModel,
  quantity: number,
  stock: StockMaterial[],
): HisabReport {
  const safeQty = Math.max(1, Math.floor(quantity));
  const stockById = new Map(stock.map((m) => [m.id, m]));

  // Group bar cuts by materialId so we know exact bars needed per material
  const barRequestsByMat = new Map<
    string,
    {label: string; lengthCm: number; totalCount: number; color: string}[]
  >();

  model.pieces.forEach((piece, idx) => {
    const mat = stockById.get(piece.materialId);
    if (mat && mat.barLengthCm > 0 && piece.sizeCm > 0) {
      const list = barRequestsByMat.get(mat.id) ?? [];
      list.push({
        label: piece.name,
        lengthCm: piece.sizeCm,
        totalCount: piece.quantity * safeQty,
        color: CUT_COLORS[idx % CUT_COLORS.length],
      });
      barRequestsByMat.set(mat.id, list);
    }
  });

  const cuttingPatterns: CuttingPattern[] = [];
  const barsNeededByMat = new Map<string, number>();
  let totalBars600Used = 0;
  let totalWasteCm = 0;

  barRequestsByMat.forEach((reqs, matId) => {
    const mat = stockById.get(matId);
    if (!mat) return;
    const packed = packMaterialBars(mat.name, reqs);
    cuttingPatterns.push(...packed.patterns);
    barsNeededByMat.set(matId, packed.totalBars);
    totalBars600Used += packed.totalBars;
    totalWasteCm += packed.totalWasteCm;
  });

  // Track cumulative deductions per material for accurate Remaining / Need to Buy
  const materialDeductions: Record<string, number> = {};
  const matTotalLengthPerFour = new Map<string, number>();

  model.pieces.forEach((p) => {
    const mat = stockById.get(p.materialId);
    if (mat && mat.barLengthCm > 0 && p.sizeCm > 0) {
      matTotalLengthPerFour.set(
        mat.id,
        (matTotalLengthPerFour.get(mat.id) ?? 0) + p.quantity * p.sizeCm,
      );
    }
  });

  const rows: MaterialRequirementRow[] = model.pieces.map((piece) => {
    const mat = stockById.get(piece.materialId);
    const totalPiecesNeeded = piece.quantity * safeQty;
    const inStock = mat ? mat.quantity : 0;

    if (mat && mat.barLengthCm > 0 && piece.sizeCm > 0) {
      const totalMatBars = barsNeededByMat.get(mat.id) ?? 0;
      materialDeductions[mat.id] = totalMatBars;

      const matTotalLen = matTotalLengthPerFour.get(mat.id) ?? 1;
      const shareRatio = (piece.quantity * piece.sizeCm) / matTotalLen;
      const pieceBarsApprox = Number((totalMatBars * shareRatio).toFixed(1));
      const remainingAfter = Math.max(0, inStock - totalMatBars);
      const needToBuy = Math.max(0, totalMatBars - inStock);

      return {
        pieceName: piece.name,
        materialId: piece.materialId,
        materialName: mat.name,
        qtyPerFour: piece.quantity,
        totalPiecesNeeded,
        barsOrUnitsNeeded: pieceBarsApprox,
        unitLabel: 'Barres',
        inStock,
        remainingAfter,
        needToBuy,
      };
    }

    // Unit-based piece (Robini, Tola, etc.)
    const prevDeduct = materialDeductions[piece.materialId] ?? 0;
    const newDeduct = prevDeduct + totalPiecesNeeded;
    materialDeductions[piece.materialId] = newDeduct;

    const remainingAfter = Math.max(0, inStock - newDeduct);
    const needToBuy = Math.max(0, newDeduct - inStock);

    return {
      pieceName: piece.name,
      materialId: piece.materialId,
      materialName: mat ? mat.name : 'Matériau',
      qtyPerFour: piece.quantity,
      totalPiecesNeeded,
      barsOrUnitsNeeded: totalPiecesNeeded,
      unitLabel: 'Pièces',
      inStock,
      remainingAfter,
      needToBuy,
    };
  });

  // Paint calculation: 1 stl = 12 four, 15L per stl
  const paintMat = stock.find(
    (s) => s.id === 'mat-sbagha' || s.name.toLowerCase().includes('sbagha'),
  );
  const exactStl = Number((safeQty / 12).toFixed(2));
  const stlPer12Fours = Math.ceil(safeQty / 12);
  const litersPerStl = 15;
  const totalLiters = Number((exactStl * litersPerStl).toFixed(1));
  const inStockStl = paintMat ? paintMat.quantity : 0;
  const needToBuyStl = Math.max(0, stlPer12Fours - inStockStl);

  if (paintMat) {
    materialDeductions[paintMat.id] = stlPer12Fours;
  }

  return {
    model,
    quantity: safeQty,
    rows,
    materialDeductions,
    cuttingPatterns,
    totalBars600Used,
    totalWasteCm: Number(totalWasteCm.toFixed(1)),
    paint: {
      foursCount: safeQty,
      stlPer12Fours,
      exactStl,
      litersPerStl,
      totalLiters,
      inStockStl,
      needToBuyStl,
    },
  };
}

export interface CompteCostRow {
  materialId: string;
  materialName: string;
  materialPhoto?: string;
  neededUnits: number;
  exactUnits: number;
  unitLabel: string;
  unitPrice: number;
  totalPrice: number;
  inStock: number;
  shortage: number;
  autoFromCuts: boolean;
}

export interface CutPieceSpec {
  pieceName: string;
  materialName: string;
  materialPhoto?: string;
  sizeCm: number;
  sizeLabel: string;
  qtyPerFour: number;
  totalCount: number;
}

export interface CompteQuoteReport {
  model: OvenModel;
  quantity: number;
  costRows: CompteCostRow[];
  grandTotalPrice: number;
  pricePerFour: number;
  cutSpecs: CutPieceSpec[];
  assemblyItems: CutPieceSpec[];
  cuttingPatterns: CuttingPattern[];
  totalBars600Used: number;
  totalWasteCm: number;
}

function getDefaultUnitLabel(mat?: StockMaterial): string {
  if (!mat) return 'Unité';
  if (mat.barLengthCm > 0) return `Barres (${mat.barLengthCm}cm)`;
  const lower = mat.name.toLowerCase();
  if (mat.id === 'mat-sbagha' || lower.includes('sbagha')) return 'Seaux';
  if (mat.id === 'mat-tola' || lower.includes('tola')) return 'Feuilles';
  if (mat.id === 'mat-robini-nhas' || lower.includes('robini')) return 'Pièces';
  return 'Pièces';
}

export function deriveModelRecipe(model: OvenModel, stock: StockMaterial[]) {
  if (model.recipe && model.recipe.length > 0) return model.recipe;
  const stockById = new Map(stock.map((m) => [m.id, m]));
  const seen = new Set<string>();
  const derived: {
    id: string;
    materialId: string;
    qtyPerBatch: number;
    batchFours: number;
    autoFromCuts?: boolean;
  }[] = [];

  for (const p of model.pieces) {
    if (seen.has(p.materialId)) continue;
    seen.add(p.materialId);
    const mat = stockById.get(p.materialId);
    const isBar = Boolean(mat && mat.barLengthCm > 0 && p.sizeCm > 0);
    const isPaint = mat?.id === 'mat-sbagha' || mat?.name.toLowerCase().includes('sbagha');
    derived.push({
      id: `der-${p.materialId}`,
      materialId: p.materialId,
      qtyPerBatch: isPaint ? 1 : p.quantity,
      batchFours: isPaint ? 12 : 1,
      autoFromCuts: isBar,
    });
  }

  return derived;
}

export function calculateCompteQuote(
  model: OvenModel,
  quantity: number,
  stock: StockMaterial[],
): CompteQuoteReport {
  const safeQty = Math.max(1, Math.floor(quantity));
  const stockById = new Map(stock.map((m) => [m.id, m]));

  // Pack all bar pieces for exact bar counts and cutting patterns
  const barRequestsByMat = new Map<
    string,
    {label: string; lengthCm: number; totalCount: number; color: string}[]
  >();

  model.pieces.forEach((piece, idx) => {
    const mat = stockById.get(piece.materialId);
    if (mat && mat.barLengthCm > 0 && piece.sizeCm > 0) {
      const list = barRequestsByMat.get(mat.id) ?? [];
      list.push({
        label: piece.name,
        lengthCm: piece.sizeCm,
        totalCount: piece.quantity * safeQty,
        color: CUT_COLORS[idx % CUT_COLORS.length],
      });
      barRequestsByMat.set(mat.id, list);
    }
  });

  const cuttingPatterns: CuttingPattern[] = [];
  const barsNeededByMat = new Map<string, number>();
  let totalBars600Used = 0;
  let totalWasteCm = 0;

  barRequestsByMat.forEach((reqs, matId) => {
    const mat = stockById.get(matId);
    if (!mat) return;
    const packed = packMaterialBars(mat.name, reqs);
    cuttingPatterns.push(...packed.patterns);
    barsNeededByMat.set(matId, packed.totalBars);
    totalBars600Used += packed.totalBars;
    totalWasteCm += packed.totalWasteCm;
  });

  const recipe = deriveModelRecipe(model, stock);

  const costRows: CompteCostRow[] = recipe.map((entry) => {
    const mat = stockById.get(entry.materialId);
    const usesAutoCuts = Boolean(entry.autoFromCuts && barsNeededByMat.has(entry.materialId));

    let exactUnits: number;
    let neededUnits: number;

    if (usesAutoCuts) {
      neededUnits = barsNeededByMat.get(entry.materialId)!;
      exactUnits = neededUnits;
    } else {
      exactUnits = Number(
        ((entry.qtyPerBatch / Math.max(1, entry.batchFours)) * safeQty).toFixed(2),
      );
      neededUnits =
        Math.abs(exactUnits - Math.round(exactUnits)) < 0.001
          ? Math.round(exactUnits)
          : Math.ceil(exactUnits);
    }

    const unitPrice = mat?.unitPrice ?? 0;
    const totalPrice = Math.round(neededUnits * unitPrice);
    const inStock = mat?.quantity ?? 0;
    const shortage = Math.max(0, Number((neededUnits - inStock).toFixed(1)));

    return {
      materialId: entry.materialId,
      materialName: mat?.name ?? 'Matériau',
      materialPhoto: mat?.photo,
      neededUnits,
      exactUnits,
      unitLabel: getDefaultUnitLabel(mat),
      unitPrice,
      totalPrice,
      inStock,
      shortage,
      autoFromCuts: usesAutoCuts,
    };
  });

  const grandTotalPrice = costRows.reduce((sum, r) => sum + r.totalPrice, 0);
  const pricePerFour = Math.round(grandTotalPrice / safeQty);

  const cutSpecs: CutPieceSpec[] = [];
  const assemblyItems: CutPieceSpec[] = [];

  for (const piece of model.pieces) {
    const mat = stockById.get(piece.materialId);
    const spec: CutPieceSpec = {
      pieceName: piece.name,
      materialName: mat?.name ?? 'Matériau',
      materialPhoto: mat?.photo,
      sizeCm: piece.sizeCm,
      sizeLabel: piece.sizeLabel,
      qtyPerFour: piece.quantity,
      totalCount: piece.quantity * safeQty,
    };
    if (piece.sizeCm > 0) {
      cutSpecs.push(spec);
    } else {
      assemblyItems.push(spec);
    }
  }

  return {
    model,
    quantity: safeQty,
    costRows,
    grandTotalPrice,
    pricePerFour,
    cutSpecs,
    assemblyItems,
    cuttingPatterns,
    totalBars600Used,
    totalWasteCm: Number(totalWasteCm.toFixed(1)),
  };
}

export function formatCuttingSheetText(report: CompteQuoteReport): string {
  const lines: string[] = [
    `Découpe — ${report.model.name} (${report.quantity})`,
    new Date().toLocaleDateString('fr-FR'),
    '',
    'Matériaux:',
    ...report.costRows.map(
      (r) => `- ${r.materialName}: ${r.neededUnits} ${r.unitLabel}`,
    ),
    '',
    'Mesures:',
    ...report.cutSpecs.map(
      (c) => `- ${c.pieceName} (${c.sizeLabel}): ${c.totalCount} [${c.materialName}]`,
    ),
    '',
    'Barres 600cm:',
    ...report.cuttingPatterns.map(
      (p, idx) =>
        `Bar ${idx + 1} (${p.materialName} ×${p.barCount}): ${p.cuts
          .map((c) => `${c.count}×${c.lengthCm}cm`)
          .join(' + ')} = ${p.usedCm}cm (${p.wasteCm}cm)`,
    ),
  ];
  return lines.join('\n');
}

// ============================================================================
// GENERIC MULTI-MODEL SMART CUTTING OPTIMIZER (600cm + ANY DYNAMIC MODULES)
// ============================================================================

export interface MultiModelSelection {
  model: OvenModel;
  quantity: number;
}

export interface SmartTubeSegment {
  moduleId: string;
  moduleName: string;
  pieceName: string;
  lengthCm: number;
  color: string;
}

export interface SmartTubeCutGroup {
  moduleId: string;
  moduleName: string;
  pieceName: string;
  lengthCm: number;
  count: number;
  color: string;
}

export interface SmartTubePlan {
  tubeNumber: number;
  materialId: string;
  materialName: string;
  barLengthCm: number;
  segments: SmartTubeSegment[];
  cutGroups: SmartTubeCutGroup[];
  usedCm: number;
  kerfCm: number;
  chatCm: number;
  isMixedModules: boolean;
}

export interface SmartTubePatternGroup {
  patternKey: string;
  materialId: string;
  materialName: string;
  barLengthCm: number;
  tubeCount: number;
  firstTubeNumber: number;
  lastTubeNumber: number;
  segments: SmartTubeSegment[];
  cutGroups: SmartTubeCutGroup[];
  usedCm: number;
  kerfCm: number;
  chatCm: number;
  isMixedModules: boolean;
}

export interface SmartUnitMaterialSummary {
  materialId: string;
  materialName: string;
  unitLabel: string;
  neededUnits: number;
  inStock: number;
  shortage: number;
  unitPrice: number;
  totalPrice: number;
}

export interface AloneModelBaseline {
  modelId: string;
  modelName: string;
  quantity: number;
  aloneBars: number;
  aloneChatCm: number;
}

export interface MultiModelOptimizationReport {
  selections: MultiModelSelection[];
  tubes: SmartTubePlan[];
  patternGroups: SmartTubePatternGroup[];
  totalBars: number;
  totalUsedCm: number;
  totalCapacityCm: number;
  totalChatCm: number;
  efficiencyPct: number;
  aloneTotalBars: number;
  aloneTotalChatCm: number;
  tubesSaved: number;
  chatSavedCm: number;
  mixedTubesCount: number;
  perModelAlone: AloneModelBaseline[];
  unitMaterials: SmartUnitMaterialSummary[];
  hasPrice: boolean;
  totalPrice: number;
  aloneTotalPrice: number;
  priceSaved: number;
  oversizedPieces: {moduleName: string; pieceName: string; lengthCm: number; barLengthCm: number}[];
}

const SMART_MODULE_COLORS = [
  '#F97316', // Orange
  '#38BDF8', // Sky
  '#34D399', // Emerald
  '#A78BFA', // Violet
  '#FB7185', // Rose
  '#FACC15', // Amber
  '#2DD4BF', // Teal
  '#60A5FA', // Blue
];

interface RawDemandPiece {
  moduleId: string;
  moduleName: string;
  pieceName: string;
  lengthCm: number;
  count: number;
  color: string;
}

interface InternalBin {
  lengths: number[];
  usedNet: number;
  kerf: number;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function binTotalUsed(bin: InternalBin): number {
  return round2(bin.usedNet + bin.kerf);
}

function binCanFit(bin: InternalBin, len: number, barLen: number, kerfCm: number): boolean {
  const nextKerf = kerfCm > 0 ? bin.kerf + kerfCm : 0;
  return round2(bin.usedNet + len + nextKerf) <= barLen + 1e-6;
}

function binPush(bin: InternalBin, len: number, kerfCm: number): void {
  bin.lengths.push(len);
  bin.usedNet = round2(bin.usedNet + len);
  if (kerfCm > 0) {
    bin.kerf = round2(bin.kerf + kerfCm);
  }
}

function runFFD(lengthsDesc: number[], barLen: number, kerfCm: number): InternalBin[] {
  const bins: InternalBin[] = [];
  for (const len of lengthsDesc) {
    if (len > barLen + 1e-6) continue;
    let placed = false;
    for (const bin of bins) {
      if (binCanFit(bin, len, barLen, kerfCm)) {
        binPush(bin, len, kerfCm);
        placed = true;
        break;
      }
    }
    if (!placed) {
      bins.push({
        lengths: [len],
        usedNet: len,
        kerf: kerfCm > 0 ? kerfCm : 0,
      });
    }
  }
  return bins;
}

function runBFD(lengthsDesc: number[], barLen: number, kerfCm: number): InternalBin[] {
  const bins: InternalBin[] = [];
  for (const len of lengthsDesc) {
    if (len > barLen + 1e-6) continue;
    let bestIdx = -1;
    let bestRem = Infinity;
    for (let i = 0; i < bins.length; i++) {
      const bin = bins[i];
      if (binCanFit(bin, len, barLen, kerfCm)) {
        const nextKerf = kerfCm > 0 ? bin.kerf + kerfCm : 0;
        const rem = round2(barLen - (bin.usedNet + len + nextKerf));
        if (rem < bestRem) {
          bestRem = rem;
          bestIdx = i;
        }
      }
    }
    if (bestIdx >= 0) {
      binPush(bins[bestIdx], len, kerfCm);
    } else {
      bins.push({
        lengths: [len],
        usedNet: len,
        kerf: kerfCm > 0 ? kerfCm : 0,
      });
    }
  }
  return bins;
}

function findBestSinglePattern(
  uniqueLengthsDesc: number[],
  availCounts: number[],
  barLen: number,
  kerfCm: number,
): number[] | null {
  const m = uniqueLengthsDesc.length;
  if (m === 0) return null;

  // Suffix upper bound on remaining net length
  const suffixSum = new Array<number>(m + 1).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    suffixSum[i] = round2(suffixSum[i + 1] + uniqueLengthsDesc[i] * availCounts[i]);
  }

  let bestUsed = -1;
  let bestDistinct = -1;
  let bestCounts: number[] = new Array<number>(m).fill(0);
  const current = new Array<number>(m).fill(0);

  // Seed with greedy FFD for a single bar so we always have a valid lower bound
  {
    let seedNet = 0;
    let seedKerf = 0;
    let seedDistinct = 0;
    for (let i = 0; i < m; i++) {
      const len = uniqueLengthsDesc[i];
      let c = 0;
      while (c < availCounts[i]) {
        const nextKerf = kerfCm > 0 ? seedKerf + kerfCm : 0;
        if (round2(seedNet + len + nextKerf) <= barLen + 1e-6) {
          seedNet = round2(seedNet + len);
          seedKerf = nextKerf;
          c++;
        } else {
          break;
        }
      }
      bestCounts[i] = c;
      if (c > 0) seedDistinct++;
    }
    bestUsed = round2(seedNet + seedKerf);
    bestDistinct = seedDistinct;
  }

  if (barLen - bestUsed <= 1e-6 && bestDistinct > 1) {
    return bestCounts;
  }

  let nodesVisited = 0;
  const MAX_NODES = 12000;

  const dfs = (idx: number, usedNet: number, kerf: number, distinctUsed: number) => {
    nodesVisited++;
    if (nodesVisited > MAX_NODES) return;

    const totalUsed = round2(usedNet + kerf);
    if (
      totalUsed > bestUsed + 1e-6 ||
      (Math.abs(totalUsed - bestUsed) <= 1e-6 && distinctUsed > bestDistinct)
    ) {
      bestUsed = totalUsed;
      bestDistinct = distinctUsed;
      bestCounts = current.slice();
    }

    if (idx >= m) return;
    // If we already hit zero waste with mixed sizes, we're done
    if (barLen - bestUsed <= 1e-6 && bestDistinct > 1) return;
    // Admissible upper bound: even without extra kerf, can we beat bestUsed?
    if (round2(totalUsed + suffixSum[idx]) < bestUsed - 1e-6) return;

    const len = uniqueLengthsDesc[idx];
    const avail = availCounts[idx];
    if (avail <= 0 || len > barLen + 1e-6) {
      dfs(idx + 1, usedNet, kerf, distinctUsed);
      return;
    }

    const stepCost = kerfCm > 0 ? len + kerfCm : len;
    const remSpace = round2(barLen - totalUsed);
    const maxFit = Math.min(avail, Math.floor((remSpace + 1e-6) / stepCost));

    for (let c = maxFit; c >= 0; c--) {
      current[idx] = c;
      const nextNet = round2(usedNet + c * len);
      const nextKerf = kerfCm > 0 ? round2(kerf + c * kerfCm) : 0;
      dfs(idx + 1, nextNet, nextKerf, distinctUsed + (c > 0 ? 1 : 0));
      if (nodesVisited > MAX_NODES) break;
    }
    current[idx] = 0;
  };

  dfs(0, 0, 0, 0);

  return bestCounts.some((c) => c > 0) ? bestCounts : null;
}

function runPatternSearchSolver(
  uniqueLengthsDesc: number[],
  initialCounts: number[],
  barLen: number,
  kerfCm: number,
  maxWasteThresholdForPatternOnly?: number,
): InternalBin[] {
  const counts = initialCounts.slice();
  const bins: InternalBin[] = [];

  while (counts.some((c) => c > 0)) {
    const pattern = findBestSinglePattern(uniqueLengthsDesc, counts, barLen, kerfCm);
    if (!pattern) break;

    let usedNet = 0;
    let pieceTotal = 0;
    let repeat = Infinity;
    for (let i = 0; i < pattern.length; i++) {
      if (pattern[i] > 0) {
        usedNet = round2(usedNet + pattern[i] * uniqueLengthsDesc[i]);
        pieceTotal += pattern[i];
        repeat = Math.min(repeat, Math.floor(counts[i] / pattern[i]));
      }
    }
    if (!Number.isFinite(repeat) || repeat <= 0) break;

    const kerf = kerfCm > 0 ? round2(pieceTotal * kerfCm) : 0;
    const waste = round2(barLen - (usedNet + kerf));

    if (
      typeof maxWasteThresholdForPatternOnly === 'number' &&
      waste > maxWasteThresholdForPatternOnly
    ) {
      break;
    }

    const lengthsList: number[] = [];
    for (let i = 0; i < pattern.length; i++) {
      for (let k = 0; k < pattern[i]; k++) {
        lengthsList.push(uniqueLengthsDesc[i]);
      }
      counts[i] -= pattern[i] * repeat;
    }

    for (let r = 0; r < repeat; r++) {
      bins.push({
        lengths: lengthsList.slice(),
        usedNet,
        kerf,
      });
    }
  }

  // Pack any leftovers (used when maxWasteThresholdForPatternOnly stopped early)
  const leftoverDesc: number[] = [];
  for (let i = 0; i < counts.length; i++) {
    for (let k = 0; k < counts[i]; k++) {
      leftoverDesc.push(uniqueLengthsDesc[i]);
    }
  }
  if (leftoverDesc.length > 0) {
    bins.push(...runBFD(leftoverDesc, barLen, kerfCm));
  }

  return bins;
}

function cloneBins(bins: InternalBin[]): InternalBin[] {
  return bins.map((b) => ({
    lengths: b.lengths.slice(),
    usedNet: b.usedNet,
    kerf: b.kerf,
  }));
}

function refineBinsByElimination(
  inputBins: InternalBin[],
  barLen: number,
  kerfCm: number,
): InternalBin[] {
  let bins = cloneBins(inputBins);
  let improved = true;
  let guard = 0;

  while (improved && bins.length > 1 && guard < 60) {
    improved = false;
    guard++;
    // Sort bins from least-used to most-used so we try emptying the lightest bins first
    bins.sort((a, b) => binTotalUsed(a) - binTotalUsed(b));

    for (let srcIdx = 0; srcIdx < Math.min(bins.length, 6); srcIdx++) {
      const candidate = cloneBins(bins);
      const [emptied] = candidate.splice(srcIdx, 1);
      const piecesToPlace = emptied.lengths.slice().sort((a, b) => b - a);
      let allPlaced = true;

      for (const piece of piecesToPlace) {
        let placed = false;
        // Best-fit into remaining bins
        let bestTarget = -1;
        let bestRem = Infinity;
        for (let t = 0; t < candidate.length; t++) {
          if (binCanFit(candidate[t], piece, barLen, kerfCm)) {
            const nextKerf = kerfCm > 0 ? candidate[t].kerf + kerfCm : 0;
            const rem = round2(barLen - (candidate[t].usedNet + piece + nextKerf));
            if (rem < bestRem) {
              bestRem = rem;
              bestTarget = t;
            }
          }
        }
        if (bestTarget >= 0) {
          binPush(candidate[bestTarget], piece, kerfCm);
          placed = true;
        } else {
          // Try a 1-for-1 or 1-for-2 swap between candidate bins to create room for `piece`
          outerSwap: for (let a = 0; a < candidate.length; a++) {
            for (let b = 0; b < candidate.length; b++) {
              if (a === b) continue;
              const binA = candidate[a];
              const binB = candidate[b];
              for (let pi = 0; pi < binA.lengths.length; pi++) {
                const movedOut = binA.lengths[pi];
                if (movedOut >= piece - 1e-6) continue;
                const aNetAfter = round2(binA.usedNet - movedOut + piece);
                const aKerfAfter = binA.kerf;
                if (round2(aNetAfter + aKerfAfter) > barLen + 1e-6) continue;
                if (binCanFit(binB, movedOut, barLen, kerfCm)) {
                  binA.lengths.splice(pi, 1, piece);
                  binA.usedNet = aNetAfter;
                  binPush(binB, movedOut, kerfCm);
                  placed = true;
                  break outerSwap;
                }
              }
            }
          }
        }
        if (!placed) {
          allPlaced = false;
          break;
        }
      }

      if (allPlaced) {
        bins = candidate;
        improved = true;
        break;
      }
    }
  }

  return bins;
}

function scoreSolution(bins: InternalBin[], barLen: number) {
  const totalBars = bins.length;
  let totalWaste = 0;
  for (const b of bins) {
    totalWaste = round2(totalWaste + Math.max(0, barLen - binTotalUsed(b)));
  }
  return {totalBars, totalWaste};
}

function solveGenericCuttingStock(
  demands: RawDemandPiece[],
  barLen: number,
  kerfCm: number,
  seededBins?: InternalBin[],
): InternalBin[] {
  // Aggregate counts by unique length
  const countByLength = new Map<number, number>();
  const flatDesc: number[] = [];

  for (const d of demands) {
    if (d.count <= 0 || d.lengthCm <= 0 || d.lengthCm > barLen + 1e-6) continue;
    const len = round2(d.lengthCm);
    countByLength.set(len, (countByLength.get(len) ?? 0) + d.count);
  }

  const uniqueLengthsDesc = Array.from(countByLength.keys()).sort((a, b) => b - a);
  if (uniqueLengthsDesc.length === 0) return [];

  const initialCounts = uniqueLengthsDesc.map((len) => countByLength.get(len) ?? 0);
  for (let i = 0; i < uniqueLengthsDesc.length; i++) {
    for (let k = 0; k < initialCounts[i]; k++) {
      flatDesc.push(uniqueLengthsDesc[i]);
    }
  }

  const candidates: InternalBin[][] = [];
  // 1. Iterative Min-Waste Pattern Search
  candidates.push(
    refineBinsByElimination(
      runPatternSearchSolver(uniqueLengthsDesc, initialCounts, barLen, kerfCm),
      barLen,
      kerfCm,
    ),
  );
  // 2. Pattern-First (low waste <= 18cm) + BFD tail + Refinement
  candidates.push(
    refineBinsByElimination(
      runPatternSearchSolver(uniqueLengthsDesc, initialCounts, barLen, kerfCm, 18),
      barLen,
      kerfCm,
    ),
  );
  // 3. Pure FFD + Refinement
  candidates.push(refineBinsByElimination(runFFD(flatDesc, barLen, kerfCm), barLen, kerfCm));
  // 4. Pure BFD + Refinement
  candidates.push(refineBinsByElimination(runBFD(flatDesc, barLen, kerfCm), barLen, kerfCm));
  // 5. Alone-seeded merge + Refinement (guarantees combined <= alone)
  if (seededBins && seededBins.length > 0) {
    candidates.push(refineBinsByElimination(seededBins, barLen, kerfCm));
  }

  let bestBins = candidates[0];
  let bestScore = scoreSolution(bestBins, barLen);

  for (let i = 1; i < candidates.length; i++) {
    const s = scoreSolution(candidates[i], barLen);
    if (
      s.totalBars < bestScore.totalBars ||
      (s.totalBars === bestScore.totalBars && s.totalWaste < bestScore.totalWaste - 1e-6)
    ) {
      bestBins = candidates[i];
      bestScore = s;
    }
  }

  // Sort bins cleanly: fullest / most interesting patterns first
  return bestBins.slice().sort((a, b) => binTotalUsed(b) - binTotalUsed(a));
}

function assignDemandsToBins(
  bins: InternalBin[],
  demands: RawDemandPiece[],
  materialId: string,
  materialName: string,
  barLengthCm: number,
  startingTubeNumber: number,
): SmartTubePlan[] {
  // Queue per length of remaining demand entries
  const poolByLen = new Map<number, {demand: RawDemandPiece; rem: number}[]>();
  for (const d of demands) {
    if (d.count <= 0 || d.lengthCm <= 0 || d.lengthCm > barLengthCm + 1e-6) continue;
    const len = round2(d.lengthCm);
    const list = poolByLen.get(len) ?? [];
    list.push({demand: d, rem: d.count});
    poolByLen.set(len, list);
  }

  return bins.map((bin, idx) => {
    const segments: SmartTubeSegment[] = [];
    const sortedLengths = bin.lengths.slice().sort((a, b) => b - a);
    const distinctModules = new Set<string>();

    for (const len of sortedLengths) {
      const entries = poolByLen.get(len) ?? [];
      let picked: RawDemandPiece | null = null;
      for (const entry of entries) {
        if (entry.rem > 0) {
          entry.rem -= 1;
          picked = entry.demand;
          break;
        }
      }
      if (picked) {
        distinctModules.add(picked.moduleId);
        segments.push({
          moduleId: picked.moduleId,
          moduleName: picked.moduleName,
          pieceName: picked.pieceName,
          lengthCm: len,
          color: picked.color,
        });
      }
    }

    const groupMap = new Map<string, SmartTubeCutGroup>();
    for (const seg of segments) {
      const k = `${seg.moduleId}::${seg.lengthCm}::${seg.pieceName}`;
      const existing = groupMap.get(k);
      if (existing) {
        existing.count += 1;
      } else {
        groupMap.set(k, {
          moduleId: seg.moduleId,
          moduleName: seg.moduleName,
          pieceName: seg.pieceName,
          lengthCm: seg.lengthCm,
          count: 1,
          color: seg.color,
        });
      }
    }

    const usedCm = binTotalUsed(bin);
    const chatCm = round2(Math.max(0, barLengthCm - usedCm));

    return {
      tubeNumber: startingTubeNumber + idx,
      materialId,
      materialName,
      barLengthCm,
      segments,
      cutGroups: Array.from(groupMap.values()),
      usedCm,
      kerfCm: round2(bin.kerf),
      chatCm,
      isMixedModules: distinctModules.size > 1,
    };
  });
}

export function optimizeMultiModelCutting(
  rawSelections: MultiModelSelection[],
  stock: StockMaterial[],
  options?: {
    kerfCm?: number;
    mergeAll600Materials?: boolean;
  },
): MultiModelOptimizationReport {
  const kerfCm = options?.kerfCm ?? 0;
  const mergeAll600Materials = Boolean(options?.mergeAll600Materials);
  const selections = rawSelections
    .filter((s) => s.model && s.quantity > 0)
    .map((s) => ({model: s.model, quantity: Math.max(1, Math.floor(s.quantity))}));

  const stockById = new Map(stock.map((m) => [m.id, m]));
  const moduleColorMap = new Map<string, string>();
  selections.forEach((s, idx) => {
    if (!moduleColorMap.has(s.model.id)) {
      moduleColorMap.set(s.model.id, SMART_MODULE_COLORS[idx % SMART_MODULE_COLORS.length]);
    }
  });

  const oversizedPieces: {
    moduleName: string;
    pieceName: string;
    lengthCm: number;
    barLengthCm: number;
  }[] = [];

  // Group bar-piece demands by physical materialId (or merged 600cm pool if toggled)
  const demandsByMat = new Map<
    string,
    {
      materialId: string;
      materialName: string;
      barLengthCm: number;
      demands: RawDemandPiece[];
    }
  >();

  // Also collect per-module demands for calculating the "Alone" baseline
  const aloneMap = new Map<
    string,
    {
      model: OvenModel;
      quantity: number;
      byMat: Map<string, {barLengthCm: number; demands: RawDemandPiece[]}>;
    }
  >();

  selections.forEach((sel, selIdx) => {
    const baseColor = moduleColorMap.get(sel.model.id) ?? SMART_MODULE_COLORS[0];
    const aloneEntry = aloneMap.get(sel.model.id) ?? {
      model: sel.model,
      quantity: 0,
      byMat: new Map(),
    };
    aloneEntry.quantity += sel.quantity;

    sel.model.pieces.forEach((piece, pIdx) => {
      if (piece.sizeCm <= 0) return;
      const mat = stockById.get(piece.materialId);
      const rawBarLen = mat && mat.barLengthCm > 0 ? mat.barLengthCm : BAR_LENGTH_CM;
      const groupMatId = mergeAll600Materials && rawBarLen === BAR_LENGTH_CM ? 'merged-600' : (mat?.id ?? piece.materialId ?? 'tube-600');
      const groupMatName =
        mergeAll600Materials && rawBarLen === BAR_LENGTH_CM
          ? 'Tube 600cm'
          : (mat?.name ?? 'Tube 600cm');

      if (piece.sizeCm > rawBarLen + 1e-6) {
        oversizedPieces.push({
          moduleName: sel.model.name,
          pieceName: piece.name,
          lengthCm: piece.sizeCm,
          barLengthCm: rawBarLen,
        });
        return;
      }

      const color =
        selections.length > 1
          ? baseColor
          : SMART_MODULE_COLORS[(selIdx + pIdx) % SMART_MODULE_COLORS.length];

      const demandItem: RawDemandPiece = {
        moduleId: sel.model.id,
        moduleName: sel.model.name,
        pieceName: piece.name,
        lengthCm: piece.sizeCm,
        count: piece.quantity * sel.quantity,
        color,
      };

      const bucket = demandsByMat.get(groupMatId) ?? {
        materialId: groupMatId,
        materialName: groupMatName,
        barLengthCm: rawBarLen,
        demands: [],
      };
      bucket.demands.push(demandItem);
      demandsByMat.set(groupMatId, bucket);

      const aloneMatBucket = aloneEntry.byMat.get(groupMatId) ?? {
        barLengthCm: rawBarLen,
        demands: [],
      };
      aloneMatBucket.demands.push({...demandItem});
      aloneEntry.byMat.set(groupMatId, aloneMatBucket);
    });

    aloneMap.set(sel.model.id, aloneEntry);
  });

  // Compute Alone baselines & seeded bins per material
  let aloneTotalBars = 0;
  let aloneTotalChatCm = 0;
  const perModelAlone: AloneModelBaseline[] = [];
  const seededBinsByMat = new Map<string, InternalBin[]>();
  const aloneBarsByMat = new Map<string, number>();

  aloneMap.forEach((entry) => {
    let modelBars = 0;
    let modelChat = 0;

    entry.byMat.forEach((matBucket, matId) => {
      const bins = solveGenericCuttingStock(matBucket.demands, matBucket.barLengthCm, kerfCm);
      const sc = scoreSolution(bins, matBucket.barLengthCm);
      modelBars += sc.totalBars;
      modelChat = round2(modelChat + sc.totalWaste);

      const existingSeed = seededBinsByMat.get(matId) ?? [];
      existingSeed.push(...cloneBins(bins));
      seededBinsByMat.set(matId, existingSeed);
      aloneBarsByMat.set(matId, (aloneBarsByMat.get(matId) ?? 0) + sc.totalBars);
    });

    aloneTotalBars += modelBars;
    aloneTotalChatCm = round2(aloneTotalChatCm + modelChat);
    perModelAlone.push({
      modelId: entry.model.id,
      modelName: entry.model.name,
      quantity: entry.quantity,
      aloneBars: modelBars,
      aloneChatCm: modelChat,
    });
  });

  // Compute Combined Optimization across all selected modules together!
  const allTubes: SmartTubePlan[] = [];
  const combinedBarsByMat = new Map<string, number>();
  let totalUsedCm = 0;
  let totalCapacityCm = 0;
  let totalChatCm = 0;
  let nextTubeNumber = 1;

  demandsByMat.forEach((bucket, matId) => {
    const seeded = seededBinsByMat.get(matId);
    const winningBins = solveGenericCuttingStock(
      bucket.demands,
      bucket.barLengthCm,
      kerfCm,
      seeded,
    );

    const assigned = assignDemandsToBins(
      winningBins,
      bucket.demands,
      bucket.materialId,
      bucket.materialName,
      bucket.barLengthCm,
      nextTubeNumber,
    );

    nextTubeNumber += assigned.length;
    combinedBarsByMat.set(matId, assigned.length);

    for (const tube of assigned) {
      allTubes.push(tube);
      totalUsedCm = round2(totalUsedCm + tube.usedCm);
      totalCapacityCm = round2(totalCapacityCm + tube.barLengthCm);
      totalChatCm = round2(totalChatCm + tube.chatCm);
    }
  });

  // Sort tubes so mixed-module tubes appear prominently first while preserving clean numbering
  allTubes.sort((a, b) => {
    if (a.isMixedModules !== b.isMixedModules) return a.isMixedModules ? -1 : 1;
    return a.chatCm - b.chatCm;
  });
  allTubes.forEach((t, idx) => {
    t.tubeNumber = idx + 1;
  });

  // Group identical tube patterns for fast rendering of 100/500-unit orders
  const patternGroups: SmartTubePatternGroup[] = [];
  const groupSigMap = new Map<string, SmartTubePatternGroup>();

  for (const tube of allTubes) {
    const sig = `${tube.materialId}::${tube.cutGroups
      .map((g) => `${g.count}x${g.lengthCm}(${g.moduleId})`)
      .join('+')}`;
    const existing = groupSigMap.get(sig);
    if (existing) {
      existing.tubeCount += 1;
      existing.lastTubeNumber = tube.tubeNumber;
    } else {
      const grp: SmartTubePatternGroup = {
        patternKey: `${sig}-${patternGroups.length}`,
        materialId: tube.materialId,
        materialName: tube.materialName,
        barLengthCm: tube.barLengthCm,
        tubeCount: 1,
        firstTubeNumber: tube.tubeNumber,
        lastTubeNumber: tube.tubeNumber,
        segments: tube.segments,
        cutGroups: tube.cutGroups,
        usedCm: tube.usedCm,
        kerfCm: tube.kerfCm,
        chatCm: tube.chatCm,
        isMixedModules: tube.isMixedModules,
      };
      groupSigMap.set(sig, grp);
      patternGroups.push(grp);
    }
  }

  // Non-bar items summary & Optional Price Calculation
  const unitItemAcc = new Map<string, {neededExact: number; hasPrice: boolean}>();
  let explicitModulePriceTotal = 0;
  let hasExplicitModulePrice = false;
  let hasStockPricedMaterial = false;

  for (const sel of selections) {
    if (typeof sel.model.unitPrice === 'number' && sel.model.unitPrice > 0) {
      hasExplicitModulePrice = true;
      explicitModulePriceTotal += sel.model.unitPrice * sel.quantity;
    }

    const recipe = deriveModelRecipe(sel.model, stock);
    for (const entry of recipe) {
      const mat = stockById.get(entry.materialId);
      const isBarMat = Boolean(mat && mat.barLengthCm > 0 && entry.autoFromCuts);
      if (isBarMat) {
        if (!sel.model.skipStockPrice && mat && mat.unitPrice > 0) {
          hasStockPricedMaterial = true;
        }
        continue;
      }
      // Also skip if piece is bar-sized and already counted in demandsByMat
      if (
        mat &&
        mat.barLengthCm > 0 &&
        sel.model.pieces.some((p) => p.materialId === mat.id && p.sizeCm > 0)
      ) {
        if (!sel.model.skipStockPrice && mat.unitPrice > 0) {
          hasStockPricedMaterial = true;
        }
        continue;
      }

      const exactNeed = (entry.qtyPerBatch / Math.max(1, entry.batchFours)) * sel.quantity;
      const cur = unitItemAcc.get(entry.materialId) ?? {neededExact: 0, hasPrice: false};
      cur.neededExact += exactNeed;
      if (!sel.model.skipStockPrice && mat && mat.unitPrice > 0) {
        cur.hasPrice = true;
        hasStockPricedMaterial = true;
      }
      unitItemAcc.set(entry.materialId, cur);
    }
  }

  const unitMaterials: SmartUnitMaterialSummary[] = [];
  let unitMaterialCostTotal = 0;

  unitItemAcc.forEach((val, matId) => {
    const mat = stockById.get(matId);
    const neededUnits =
      Math.abs(val.neededExact - Math.round(val.neededExact)) < 0.001
        ? Math.round(val.neededExact)
        : Math.ceil(val.neededExact);
    const unitPrice = val.hasPrice && mat ? mat.unitPrice : 0;
    const totalPrice = Math.round(neededUnits * unitPrice);
    unitMaterialCostTotal += totalPrice;
    const inStock = mat?.quantity ?? 0;

    unitMaterials.push({
      materialId: matId,
      materialName: mat?.name ?? 'Matériau',
      unitLabel: getDefaultUnitLabel(mat),
      neededUnits,
      inStock,
      shortage: Math.max(0, Number((neededUnits - inStock).toFixed(1))),
      unitPrice,
      totalPrice,
    });
  });

  let barMaterialCostCombined = 0;
  let barMaterialCostAlone = 0;

  combinedBarsByMat.forEach((barCount, matId) => {
    const mat = stockById.get(matId);
    const anyNonSkipped = selections.some(
      (s) =>
        !s.model.skipStockPrice &&
        s.model.pieces.some((p) => p.materialId === matId && p.sizeCm > 0),
    );
    const unitPrice = anyNonSkipped && mat && mat.unitPrice > 0 ? mat.unitPrice : 0;
    if (unitPrice > 0) hasStockPricedMaterial = true;
    barMaterialCostCombined += barCount * unitPrice;
    barMaterialCostAlone += (aloneBarsByMat.get(matId) ?? barCount) * unitPrice;
  });

  const hasPrice = hasExplicitModulePrice || hasStockPricedMaterial;
  const totalPrice = hasExplicitModulePrice
    ? Math.round(explicitModulePriceTotal)
    : hasStockPricedMaterial
      ? Math.round(barMaterialCostCombined + unitMaterialCostTotal)
      : 0;
  const aloneTotalPrice = hasExplicitModulePrice
    ? totalPrice
    : hasStockPricedMaterial
      ? Math.round(barMaterialCostAlone + unitMaterialCostTotal)
      : 0;

  const totalBars = allTubes.length;
  const efficiencyPct =
    totalCapacityCm > 0 ? Number(((totalUsedCm / totalCapacityCm) * 100).toFixed(1)) : 0;
  const tubesSaved = Math.max(0, aloneTotalBars - totalBars);
  const chatSavedCm = round2(Math.max(0, aloneTotalChatCm - totalChatCm));
  const mixedTubesCount = allTubes.filter((t) => t.isMixedModules).length;

  return {
    selections,
    tubes: allTubes,
    patternGroups,
    totalBars,
    totalUsedCm: round2(totalUsedCm),
    totalCapacityCm: round2(totalCapacityCm),
    totalChatCm: round2(totalChatCm),
    efficiencyPct,
    aloneTotalBars,
    aloneTotalChatCm: round2(aloneTotalChatCm),
    tubesSaved,
    chatSavedCm,
    mixedTubesCount,
    perModelAlone,
    unitMaterials,
    hasPrice,
    totalPrice,
    aloneTotalPrice,
    priceSaved: Math.max(0, aloneTotalPrice - totalPrice),
    oversizedPieces,
  };
}

export function formatDefaultCuttingMethod(
  piece: {name: string; quantity: number; sizeCm: number; sizeLabel: string; cuttingMethod?: string},
  material?: {name: string; barLengthCm?: number},
): string {
  if (piece.cuttingMethod && piece.cuttingMethod.trim().length > 0) {
    return piece.cuttingMethod.trim();
  }
  const matName = material?.name ?? 'Jaaba 600';
  if (piece.sizeCm <= 0) {
    return `Découpe: ${matName} - ${piece.sizeLabel} (×${piece.quantity})`;
  }
  const barLen = material?.barLengthCm && material.barLengthCm > 0 ? material.barLengthCm : 600;
  if (barLen >= piece.sizeCm) {
    const perBar = Math.max(1, Math.floor(barLen / piece.sizeCm));
    const chute = Number((barLen - perBar * piece.sizeCm).toFixed(1));
    return `Découpe: ${matName} - couper ${piece.sizeCm}cm × ${piece.quantity} (${perBar}/barre ${barLen}cm · Chute: ${chute}cm)`;
  }
  return `Découpe: ${matName} - couper ${piece.sizeCm}cm × ${piece.quantity}`;
}
