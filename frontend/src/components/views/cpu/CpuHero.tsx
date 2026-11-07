import { memo } from 'react';
import { Cpu, Gauge as GaugeIcon, Thermometer, Zap } from 'lucide-react';

import type { CpuDetail } from '../../../types/cpu';
import Panel from '../../common/Panel';
import Figure from '../../common/Figure';
import { Badge } from '../../common/Primitives';
import Gauge from '../overlay/Gauge';
import { formatClock, formatTemp, liveState, num, sourceLabel, type LiveState } from '../overlay/model';
import { describeCoreCounts, describeHybrid, formatWatts } from './model';

const STATE: Record<LiveState, { tone: 'ok' | 'warn' | 'critical'; word: string }> = {
  live: { tone: 'ok', word: 'Live' },
  lagging: { tone: 'warn', word: 'Slow' },
  stalled: { tone: 'critical', word: 'Stopped' },
};

function Reading({ icon: Icon, label, children, note }: { icon: typeof Cpu; label: string; children: React.ReactNode; note?: string }) {
  return (
    <div className="min-w-0 flex-1 basis-[140px]">
      <div className="eyebrow flex items-center gap-1.5">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-1.5">{children}</div>
      {note && <p className="mt-1 truncate text-[11px] text-faint" title={note}>{note}</p>}
    </div>
  );
}

/** Headline: which processor this is, how busy it is right now, and the three live readings that matter most. */
function CpuHero({ detail, now }: { detail: CpuDetail; now: number }) {
  const { identity, live, power } = detail;
  const state = detail.live ? liveState(detail, now) : null;
  const age = Math.max(0, (now - detail.sampledAtMs) / 1000);
  const temp = formatTemp(live?.temperatureC ?? null);
  const counts = describeCoreCounts(detail);
  const hybrid = describeHybrid(detail);
  const meta = [identity.vendor, identity.architecture].filter(Boolean).join(' · ');
  const clock = formatClock(live?.clockMhz ?? null);
  const [clockValue, clockUnit] = clock ? clock.split(' ') : ['—', undefined];
  const watts = formatWatts(power.packageWatts);

  return (
    <Panel
      variant="hero"
      icon={Cpu}
      title={identity.model ?? 'Processor'}
      meta={meta || undefined}
      action={state ? <Badge tone={STATE[state].tone}>{STATE[state].word}</Badge> : <Badge tone="muted">Starting</Badge>}
    >
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6">
        <Gauge percent={live?.usagePercent ?? null} hue="cpu" size={164} unknown="Measuring…" />

        <div className="flex min-w-[260px] flex-1 flex-wrap gap-x-8 gap-y-5">
          <Reading icon={GaugeIcon} label="Clock speed" note={num(live?.highestClockMhz) ? `Fastest thread ${formatClock(live.highestClockMhz)}` : 'Average across threads'}>
            <Figure size="lg" value={clockValue} unit={clockUnit} />
          </Reading>
          <Reading
            icon={Thermometer}
            label="Temperature"
            note={temp ? `Read from ${sourceLabel(live?.temperatureSource ?? null) ?? 'the system sensor'}` : (live?.temperatureNote ?? 'This computer does not report a CPU temperature.')}
          >
            {temp ? <Figure size="lg" value={Math.round(live!.temperatureC!)} unit="°C" /> : <span className="text-[15px] text-faint">Not reported</span>}
          </Reading>
          <Reading icon={Zap} label="Package power" note={watts ? 'Whole processor package' : (power.note ?? 'Not reported')}>
            {watts ? <Figure size="lg" value={watts.replace(' W', '')} unit="W" /> : <span className="text-[15px] text-faint">Not reported</span>}
          </Reading>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {counts && <Badge tone="info" dot={false}>{counts}</Badge>}
        {hybrid && <Badge tone="muted" dot={false}>{hybrid}</Badge>}
        {detail.topology.packages !== null && detail.topology.packages > 1 && <Badge tone="muted" dot={false}>{detail.topology.packages} sockets</Badge>}
        {identity.virtualized === true && <Badge tone="warn">Virtual machine</Badge>}
        <span className="ml-auto text-[11px] text-faint">
          {state === 'live' ? `Updated ${age.toFixed(1)} s ago` : state ? `No new sample for ${Math.round(age)} s` : 'Waiting for the first sample'}
        </span>
      </div>
    </Panel>
  );
}

export default memo(CpuHero);
