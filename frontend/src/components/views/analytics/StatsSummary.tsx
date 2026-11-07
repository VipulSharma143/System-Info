import { memo } from 'react';
import { BarChart3 } from 'lucide-react';
import type { StatsResponse } from '../../../types/analytics';
import Figure from '../../common/Figure';
import { EmptyState } from '../../common/States';
import Panel from '../../common/Panel';
import { Td, Th, Tr } from '../../common/Table';

function StatsSummary({ stats }: { stats: StatsResponse }) {
  // cpu_percent / network are absent when the window has no history; reading .mean off undefined would blank the app.
  const networkEntries = Object.entries(stats.network ?? {});
  const cpu = stats.cpu_percent;

  if (!cpu) {
    return (
      <Panel title="Stats" icon={BarChart3} hue="analytics">
        <EmptyState icon={BarChart3} hue="analytics" title="No samples in this range yet" />
      </Panel>
    );
  }

  return (
    <Panel title="Stats" icon={BarChart3} hue="analytics" meta={`${stats.count} samples`}>
      <div className="mb-5">
        <p className="eyebrow mb-2">Processor load across this range</p>
        <div className="relative h-3 rounded-full bg-surface-3" role="img" aria-label={`Lowest ${cpu.min} percent, average ${cpu.mean} percent, highest ${cpu.max} percent`}>
          <span className="absolute inset-y-0 rounded-full bg-[color-mix(in_srgb,var(--hue-cpu)_45%,transparent)]" style={{ left: `${Math.min(100, Math.max(0, cpu.min))}%`, width: `${Math.max(1, Math.min(100, cpu.max) - Math.min(100, Math.max(0, cpu.min)))}%` }} />
          <span className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--hue-cpu)]" style={{ left: `${Math.min(100, Math.max(0, cpu.mean))}%` }} title="Average" />
        </div>
        <div className="num mt-1.5 flex justify-between text-[10px] text-faint"><span>0%</span><span>50%</span><span>100%</span></div>
      </div>
      <div className="mb-4 flex flex-wrap gap-x-8 gap-y-3">
        {([['Average', cpu.mean], ['Lowest', cpu.min], ['Highest', cpu.max]] as const).map(([label, value]) => (
          <div key={label}>
            <div className="mb-1 text-[12px] text-muted">Processor, {label.toLowerCase()}</div>
            <Figure size="md" value={value} unit="%" />
          </div>
        ))}
      </div>
      {networkEntries.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th className="!pl-0">Interface</Th>
                <Th className="text-right">Download KB/s (avg / min / max)</Th>
                <Th className="text-right">Upload KB/s (avg / min / max)</Th>
              </tr>
            </thead>
            <tbody>
              {networkEntries.map(([iface, n]) => (
                <Tr key={iface}>
                  <Td className="!pl-0 font-medium">{iface}</Td>
                  <Td className="num text-right text-muted">{n.rx_kbps.mean} / {n.rx_kbps.min} / {n.rx_kbps.max}</Td>
                  <Td className="num text-right text-muted">{n.tx_kbps.mean} / {n.tx_kbps.min} / {n.tx_kbps.max}</Td>
                </Tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}

export default memo(StatsSummary);
