import { memo } from 'react';
import { Activity } from 'lucide-react';
import Legend from '../../common/Legend';
import Panel from '../../common/Panel';
import AreaChart from '../../charts/AreaChart';

/** CPU and memory drawn on one shared 0–100% axis, so they can be compared at a glance. */
function ActivityPanel({ cpu, ram }: { cpu: number[]; ram: number[] }) {
  return (
    <Panel
      title="System activity"
      icon={Activity}
      hue="overview"
      meta="last ~80 seconds"
      action={<Legend items={[{ label: 'Processor', color: 'var(--hue-cpu)' }, { label: 'Memory', color: 'var(--hue-ram)' }]} />}
    >
      <AreaChart
        series={[
          { label: 'Memory', color: 'var(--hue-ram)', points: ram },
          { label: 'Processor', color: 'var(--hue-cpu)', points: cpu },
        ]}
        max={100}
        height={170}
        format={(v) => `${Math.round(v)}%`}
        span={['~80 s ago', 'now']}
      />
    </Panel>
  );
}

export default memo(ActivityPanel);
