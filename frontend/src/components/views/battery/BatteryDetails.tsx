import { memo } from 'react';
import { Cpu, Gauge } from 'lucide-react';
import type { BatteryInfo } from '../../../types/system';
import Panel from '../../common/Panel';
import Donut from '../../charts/Donut';
import { InfoRow, StatTile, TileGrid, Unavailable } from '../../common/Primitives';

/*
  Capacity fields are named *Mah for contract stability, but the unit differs by platform: mAh on
  Linux (sysfs charge_*), mWh on Windows (the battery class driver reports energy). The unit comes
  from the backend so Windows never shows "mAh" over mWh values.
*/
const capacity = (value: number | null, unit: string) => (value !== null ? `${value.toLocaleString()} ${unit}` : <Unavailable />);

/** The four headline health numbers. */
export const BatteryHealthTiles = memo(function BatteryHealthTiles({ battery }: { battery: BatteryInfo }) {
  const unit = battery.capacityUnit ?? 'mAh';
  const hasCapacity = battery.fullCapacityMah !== null && battery.designCapacityMah !== null;
  return (
    <TileGrid cols={4}>
      <StatTile
        hue="power"
        label="Health"
        value={battery.healthPercent !== null ? battery.healthPercent.toFixed(1) : 'Unavailable'}
        unit={battery.healthPercent !== null ? '%' : undefined}
        detail={battery.healthPercent !== null ? 'Full-charge ÷ design capacity' : 'Capacity data not reported'}
      />
      <StatTile
        hue="power"
        label="Cycle count"
        value={battery.cycleCount !== null ? String(battery.cycleCount) : 'Unavailable'}
        unit={battery.cycleCount !== null ? 'cycles' : undefined}
        detail={battery.cycleCount !== null ? undefined : (battery.cycleCountNote ?? 'Not reported by this battery driver')}
      />
      <StatTile
        hue="power"
        label="Capacity"
        value={hasCapacity ? `${battery.fullCapacityMah!.toLocaleString()} / ${battery.designCapacityMah!.toLocaleString()}` : 'Unavailable'}
        unit={hasCapacity ? unit : undefined}
        detail="Full-charge vs design"
      />
      <StatTile hue="power" label="Voltage" value={battery.voltageNow !== null ? battery.voltageNow.toFixed(2) : 'Unavailable'} unit={battery.voltageNow !== null ? 'V' : undefined} />
    </TileGrid>
  );
});

export const BatteryDetailPanels = memo(function BatteryDetailPanels({ battery }: { battery: BatteryInfo }) {
  const unit = battery.capacityUnit ?? 'mAh';
  return (
    <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-2">
      <Panel title="Capacity" icon={Gauge} hue="power">
        {battery.fullCapacityMah !== null && battery.designCapacityMah !== null && battery.designCapacityMah > 0 && (
          <div className="mb-3 flex items-center gap-6">
            <Donut
              size={120}
              thickness={12}
              segments={[
                { label: 'Full-charge capacity', value: Math.min(battery.fullCapacityMah, battery.designCapacityMah), color: 'var(--hue-power)' },
                { label: 'Worn away', value: Math.max(0, battery.designCapacityMah - battery.fullCapacityMah), color: 'var(--surface-3)' },
              ]}
              center={<><span className="num text-[22px] font-semibold leading-none text-ink">{((battery.fullCapacityMah / battery.designCapacityMah) * 100).toFixed(0)}<span className="ml-0.5 text-[12px] text-muted">%</span></span><span className="mt-1 text-[10px] text-faint">of design</span></>}
            />
            <p className="text-[12px] leading-relaxed text-muted">How much of the battery's original capacity it can still hold when full.</p>
          </div>
        )}
        <InfoRow label="Design capacity" value={capacity(battery.designCapacityMah, unit)} />
        <InfoRow label="Full-charge capacity" value={capacity(battery.fullCapacityMah, unit)} />
        <InfoRow label="Current charge" value={capacity(battery.nowCapacityMah, unit)} />
        <InfoRow
          label="Health"
          value={battery.healthPercent !== null ? `${battery.healthPercent.toFixed(1)} %` : <Unavailable reason="Requires both design and full-charge capacity" />}
        />
      </Panel>

      <Panel title="Device" icon={Cpu} hue="power">
        <InfoRow label="Status" value={battery.status ?? <Unavailable />} />
        <InfoRow label="Cycle count" value={battery.cycleCount !== null ? String(battery.cycleCount) : <Unavailable reason={battery.cycleCountNote} />} />
        <InfoRow label="Voltage" value={battery.voltageNow !== null ? `${battery.voltageNow.toFixed(2)} V` : <Unavailable />} />
        <InfoRow label="Power draw" value={battery.powerWatts !== null ? `${battery.powerWatts.toFixed(1)} W` : <Unavailable />} />
        <InfoRow label="Model" value={battery.model || <Unavailable />} />
        <InfoRow label="Manufacturer" value={battery.manufacturer || <Unavailable />} />
      </Panel>
    </div>
  );
});
