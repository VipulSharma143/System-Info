import { memo } from 'react';
import { ArrowDown, ArrowUp, BatteryMedium, ListTree } from 'lucide-react';
import type { SystemSnapshot } from '../../../types/system';
import type { SectionId } from '../../../lib/sections';
import { formatRate } from '../../../lib/format';
import Panel from '../../common/Panel';
import { Badge } from '../../common/Primitives';
import { fullestDrive, overallState } from './model';

const WORD = { ok: 'Normal', warn: 'Elevated', critical: 'Critical' } as const;

function Fact({
  icon: Icon,
  label,
  value,
  onClick,
}: {
  icon: typeof ListTree;
  label: string;
  value: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <div className="flex items-center gap-1.5 text-[11.5px] text-muted">
        <Icon className="h-3.5 w-3.5 text-faint" />
        {label}
      </div>
      <div className="num mt-1 text-[17px] font-semibold text-ink">{value}</div>
    </>
  );

  if (!onClick) {
    return (
      <div className="min-w-[7.5rem] rounded-[var(--r-md)] border border-line bg-surface-2/70 px-3.5 py-2.5">
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="min-w-[7.5rem] rounded-[var(--r-md)] border border-line bg-surface-2/70 px-3.5 py-2.5 text-left transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      {inner}
    </button>
  );
}

interface Props {
  cpu: SystemSnapshot['cpu'];
  ram: SystemSnapshot['ram'];
  disks: SystemSnapshot['disks'];
  network: SystemSnapshot['network'];
  battery: SystemSnapshot['battery'];
  processCount: number;
  onNavigate?: (id: SectionId) => void;
}

function StatusHero({ cpu, ram, disks, network, battery, processCount, onNavigate }: Props) {
  const fullest = fullestDrive(disks);
  const state = overallState(cpu.usedPercent, ram.usedPercent, fullest && { name: fullest.name, percent: fullest.percent });
  const rx = network.reduce((s, n) => s + n.rxKBps, 0);
  const tx = network.reduce((s, n) => s + n.txKBps, 0);
  const charge = battery.available && battery.capacityPercent !== null ? `${battery.capacityPercent.toFixed(0)}%` : battery.available ? 'Unknown' : 'No battery';

  return (
    <Panel variant="hero" hue="overview">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-xl">
          <Badge tone={state.tone}>{WORD[state.tone]}</Badge>
          <h2 className="num mt-3 text-[26px] font-semibold leading-tight text-ink">{state.headline}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{state.detail}</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Fact icon={ListTree} label="Processes" value={String(processCount)} onClick={onNavigate ? () => onNavigate('processes') : undefined} />
          <Fact icon={ArrowDown} label="Download" value={formatRate(rx)} onClick={onNavigate ? () => onNavigate('network') : undefined} />
          <Fact icon={ArrowUp} label="Upload" value={formatRate(tx)} onClick={onNavigate ? () => onNavigate('network') : undefined} />
          <Fact
            icon={BatteryMedium}
            label={battery.available ? (battery.status ?? 'Battery') : 'Battery'}
            value={charge}
            onClick={onNavigate ? () => onNavigate('battery') : undefined}
          />
        </div>
      </div>
    </Panel>
  );
}

export default memo(StatusHero);
