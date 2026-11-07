import { memo } from 'react';
import { Activity as ActivityIcon, Cpu, RefreshCw, Thermometer } from 'lucide-react';

import { useCpuDetail } from '../../hooks/useCpuDetail';
import { useNow } from '../../hooks/useOverlay';
import type { CpuDetail } from '../../types/cpu';
import Button from '../common/Button';
import Panel from '../common/Panel';
import { EmptyState, LoadingState } from '../common/States';
import { ViewContainer } from '../common/Primitives';
import AreaChart from '../charts/AreaChart';

import CpuHero from './cpu/CpuHero';
import Tiles from './cpu/Tiles';
import CoreGrid from './cpu/CoreGrid';
import { measured } from './overlay/model';
import { ActivityPanel, FrequencyPanel, SpecsPanel, TemperaturePanel } from './cpu/Panels';

/** "N s ago" caption for a history of `count` samples taken every `intervalMs`. */
function agoLabel(count: number, intervalMs: number): string {
  const seconds = Math.round((count * intervalMs) / 1000);
  return seconds >= 120 ? `${Math.round(seconds / 60)} min ago` : `${seconds} s ago`;
}

/** The two trend charts: utilization always, temperature when the machine reports one. Only measured samples are drawn. */
function Trends({ detail }: { detail: CpuDetail }) {
  const usage = measured(detail.history.usage);
  const temps = measured(detail.history.temperature);
  const interval = detail.history.intervalMs;
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Panel title="Utilization" icon={ActivityIcon} hue="cpu" meta="whole processor">
        <AreaChart
          series={[{ label: 'Utilization', color: 'var(--hue-cpu)', points: usage }]}
          max={100}
          height={160}
          format={(v) => `${Math.round(v)}%`}
          span={[agoLabel(usage.length, interval), 'now']}
        />
      </Panel>
      <Panel title="Temperature" icon={Thermometer} hue="cpu" meta="package">
        {temps.length > 1 ? (
          <AreaChart
            series={[{ label: 'Temperature', color: 'var(--warn)', points: temps }]}
            max="auto"
            height={160}
            format={(v) => `${Math.round(v)}°`}
            span={[agoLabel(temps.length, interval), 'now']}
          />
        ) : (
          <p className="flex h-[160px] items-center justify-center rounded-[var(--r-md)] bg-surface-2 px-6 text-center text-[12px] leading-relaxed text-muted">
            {detail.live?.temperatureNote ?? 'This computer does not report a CPU temperature, so there is no trend to draw.'}
          </p>
        )}
      </Panel>
    </div>
  );
}

/**
 * Processor page. One document from /api/system/cpu/detail: live load, clocks and temperature come from the same
 * native sample the Overlay tab reads, so the two always agree; the rest (identity, topology, caches, sensors, power,
 * activity) is read by the native CPU reader. Anything the machine does not report is shown as unavailable, with why.
 */
function CpuView({ active }: { active: boolean }) {
  const cpu = useCpuDetail(active);
  const now = useNow(active);
  const detail = cpu.data;

  if (!detail) {
    return (
      <ViewContainer>
        {cpu.startupError ? (
          <EmptyState icon={Cpu} hue="cpu" title="Processor details are not available"
            description="The background service is not answering, or it could not read the processor. It may still be starting; try again in a moment."
            action={<Button size="sm" icon={RefreshCw} onClick={cpu.retry}>Try again</Button>} />
        ) : (
          <LoadingState label="Reading the processor" />
        )}
      </ViewContainer>
    );
  }

  return (
    <ViewContainer>
      <CpuHero detail={detail} now={now} />
      <Tiles detail={detail} />
      <Trends detail={detail} />
      <CoreGrid detail={detail} />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ActivityPanel detail={detail} />
        <TemperaturePanel detail={detail} />
        <FrequencyPanel detail={detail} />
        <SpecsPanel detail={detail} />
      </div>
    </ViewContainer>
  );
}

export default memo(CpuView);
