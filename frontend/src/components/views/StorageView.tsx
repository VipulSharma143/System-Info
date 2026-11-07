import { memo, useMemo } from 'react';
import { HardDrive } from 'lucide-react';
import type { DiskInfo } from '../../types/system';
import { formatGB } from '../../lib/format';
import { EmptyState } from '../common/States';
import Panel from '../common/Panel';
import { StatTile, TileGrid, ViewContainer } from '../common/Primitives';
import DriveCard from './storage/DriveCard';
import Donut from '../charts/Donut';
import BarList from '../charts/BarList';
import { usageColor } from '../../lib/hues';
import DriveTable from './storage/DriveTable';
import { DriveTemperaturesPanel } from './sensors/SensorPanels';

// Up to this many drives each gets a card; beyond it the table keeps the page compact.
const TABLE_THRESHOLD = 4;

function StorageView({ disks, active }: { disks: DiskInfo[]; active: boolean }) {
  const totals = useMemo(() => {
    const total = disks.reduce((s, d) => s + d.totalGB, 0);
    const used = disks.reduce((s, d) => s + d.usedGB, 0);
    const free = disks.reduce((s, d) => s + d.freeGB, 0);
    const fullest = disks.length ? disks.reduce((a, b) => (b.usedPercent > a.usedPercent ? b : a)) : null;
    return { total, used, free, fullest, percent: total > 0 ? (used / total) * 100 : 0 };
  }, [disks]);

  if (disks.length === 0) {
    return (
      <ViewContainer>
        <Panel>
          <EmptyState icon={HardDrive} hue="disk" title="No drives reported" description="The operating system did not list any mounted drives. This page updates on its own if one appears." />
        </Panel>
      </ViewContainer>
    );
  }

  const { fullest } = totals;
  return (
    <ViewContainer>
      <TileGrid cols={4}>
        <StatTile hue="disk" label="Total capacity" value={formatGB(totals.total)} detail={`${disks.length} drive${disks.length === 1 ? '' : 's'}`} />
        <StatTile hue="disk" label="Used" value={formatGB(totals.used)} detail={`${totals.percent.toFixed(1)}% of total`} percentForColor={totals.percent} />
        <StatTile hue="disk" label="Free" value={formatGB(totals.free)} />
        <StatTile hue="disk" label="Fullest drive" value={fullest!.usedPercent.toFixed(0)} unit="%" detail={fullest!.name} percentForColor={fullest!.usedPercent} />
      </TileGrid>

      <Panel title="Capacity" icon={HardDrive} hue="disk" meta="all drives together">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
          <Donut
            size={168}
            thickness={16}
            segments={[
              { label: 'Used', value: totals.used, color: usageColor(totals.percent, 'disk') },
              { label: 'Free', value: totals.free, color: 'var(--surface-3)' },
            ]}
            center={<><span className="num text-[30px] font-semibold leading-none text-ink">{totals.percent.toFixed(0)}<span className="ml-0.5 text-[14px] text-muted">%</span></span><span className="mt-1 text-[11px] text-faint">of {formatGB(totals.total)}</span></>}
          />
          <div className="min-w-[260px] flex-1">
            <p className="eyebrow mb-3">Fullness by drive</p>
            <BarList
              max={100}
              rows={[...disks].sort((a, b) => b.usedPercent - a.usedPercent).map((d) => ({
                label: d.name,
                value: d.usedPercent,
                display: `${d.usedPercent.toFixed(0)}%`,
                color: usageColor(d.usedPercent, 'disk'),
              }))}
            />
          </div>
        </div>
      </Panel>

      {disks.length <= TABLE_THRESHOLD ? (
        <div className="grid grid-cols-1 gap-3.5 xl:grid-cols-2">
          {disks.map((d) => (
            <DriveCard key={d.name} disk={d} />
          ))}
        </div>
      ) : (
        <DriveTable disks={disks} />
      )}
      <DriveTemperaturesPanel active={active} />
    </ViewContainer>
  );
}

export default memo(StorageView);
