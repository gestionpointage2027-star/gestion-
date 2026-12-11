import React from 'react';
import {Cog, Flame, Hammer, Paintbrush, Scissors} from 'lucide-react';
import {MachineKind} from '../types';

export const MACHINE_KIND_LABELS: Record<MachineKind, string> = {
  welder: 'Soudure',
  cutter: 'Découpe',
  painter: 'Peinture',
  bender: 'Pliage',
  press: 'Presse',
};

export const WorkerMachineBadge: React.FC<{
  machineKind: MachineKind;
  machineName: string;
  compact?: boolean;
}> = ({machineKind, machineName, compact = false}) => {
  const Icon =
    machineKind === 'welder'
      ? Flame
      : machineKind === 'cutter'
        ? Scissors
        : machineKind === 'painter'
          ? Paintbrush
          : machineKind === 'bender'
            ? Hammer
            : Cog;

  return (
    <div
      className={`neu-inset inline-flex items-center gap-2 rounded-[20px] text-slate-800 ${
        compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
      }`}
    >
      <span className="glass-btn flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-red-600">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="font-bold truncate">{machineName}</span>
    </div>
  );
};
