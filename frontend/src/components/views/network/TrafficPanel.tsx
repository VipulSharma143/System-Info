import { memo, useMemo } from 'react';
import { ArrowDown, ArrowUp, Waves } from 'lucide-react';
import { formatRate } from '../../../lib/format';
import { summarise } from '../../../lib/network';
import Figure from '../../common/Figure';
import Legend from '../../common/Legend';
import Panel from '../../common/Panel';
import AreaChart from '../../charts/AreaChart';
import { Badge } from '../../common/Primitives';

interface Props {
  rx: number;
  tx: number;
  rxHistory: number[];
  txHistory: number[];
  active: boolean;
}

function Reading({ icon: Icon, color, label, value, peak, average }: { icon: typeof ArrowDown; color: string; label: string; value: number; peak?: number; average?: number }) {
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-center gap-1.5 text-[12px] text-muted"><Icon className="h-3.5 w-3.5" style={{ color }} />{label}</div>
      <Figure size="lg" value={formatRate(value)} />
      {peak !== undefined && average !== undefined && (
        <div className="mt-2 text-[12px] text-faint">peak {formatRate(peak)} · average {formatRate(average)}</div>
      )}
    </div>
  );
}

/** Live traffic: two headline readings with their peak and average for the visible window, and one chart on a shared scale. */
function TrafficPanel({ rx, tx, rxHistory, txHistory, active }: Props) {
  const scale = useMemo(() => (rxHistory.length > 0 ? Math.max(...rxHistory, ...txHistory) * 1.15 || 1 : 1), [rxHistory, txHistory]);
  const down = useMemo(() => summarise(rxHistory), [rxHistory]);
  const up = useMemo(() => summarise(txHistory), [txHistory]);

  return (
    <Panel variant="hero" title="Current traffic" icon={Waves} hue="net" action={<Badge tone={active ? 'ok' : 'muted'}>{active ? 'Active' : 'Idle'}</Badge>}>
      <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
        <Reading icon={ArrowDown} color="var(--hue-net)" label="Download" value={rx} peak={down?.peak} average={down?.average} />
        <Reading icon={ArrowUp} color="var(--hue-power)" label="Upload" value={tx} peak={up?.peak} average={up?.average} />
      </div>
      <div className="mt-6">
        <AreaChart
          series={[
            { label: 'Download', color: 'var(--hue-net)', points: rxHistory },
            { label: 'Upload', color: 'var(--hue-power)', points: txHistory },
          ]}
          max={scale}
          height={150}
          format={formatRate}
          span={['~80 s ago', 'now']}
        />
      </div>
      <div className="mt-3">
        <Legend items={[{ label: 'Download', color: 'var(--hue-net)' }, { label: 'Upload', color: 'var(--hue-power)' }]} />
      </div>
    </Panel>
  );
}

export default memo(TrafficPanel);
