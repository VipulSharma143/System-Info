import { memo } from 'react';
import { ArrowRight, Laptop, SlidersHorizontal } from 'lucide-react';
import { formatUptime } from '../../lib/format';
import type { GpuInfo, SystemIdentification, SystemSnapshot } from '../../types/system';
import { ALERT_COPY } from '../../lib/errors';
import Button from '../common/Button';
import Panel from '../common/Panel';
import { EmptyState, LoadingState } from '../common/States';
import { Badge, SectionTitle, ViewContainer } from '../common/Primitives';
import { BoardSensorsPanel } from './sensors/SensorPanels';
import GpuPanels from './system/GpuPanels';
import { ApplicationPanel, IdentityPanels, SystemTiles } from './system/IdentityPanels';

interface SystemViewProps {
  info: SystemIdentification | null;
  infoError: string | null;
  onRetryInfo: () => void;
  data: SystemSnapshot;
  gpus: GpuInfo[] | null;
  gpuError: string | null;
  active: boolean;
  onOpenSettings: () => void;
}

/*
  Reference hardware & OS specification sheet plus motherboard sensors.
  Appearance, background startup and saved data controls live in Settings.
*/
function SystemView({ info, infoError, onRetryInfo, data, gpus, gpuError, active, onOpenSettings }: SystemViewProps) {
  if (infoError) {
    return (
      <ViewContainer>
        <Panel>
          <EmptyState
            icon={Laptop}
            hue="sys"
            title={ALERT_COPY.systemInfo.title}
            description={`${infoError} Live monitoring is unaffected; only this reference page needs this information.`}
            action={<Button onClick={onRetryInfo}>Try again</Button>}
          />
        </Panel>
      </ViewContainer>
    );
  }

  if (!info) {
    return (
      <ViewContainer>
        <Panel>
          <LoadingState label="Collecting hardware information…" />
        </Panel>
      </ViewContainer>
    );
  }

  return (
    <ViewContainer>
      <Panel
        variant="hero"
        icon={Laptop}
        title={info.model ?? info.machineName}
        meta={info.manufacturer ?? undefined}
        action={<Badge tone="muted" dot={false}>Up {formatUptime(info.uptimeSeconds)}</Badge>}
      >
        <p className="text-[14px] text-ink">{info.windowsEdition ?? info.osDescription}</p>
        <p className="mt-1 text-[12px] text-muted">
          {[info.windowsBuild ? `Build ${info.windowsBuild}` : null, info.biosVersion ? `BIOS ${info.biosVersion}` : null, info.machineName].filter(Boolean).join(' · ')}
        </p>
      </Panel>
      <SystemTiles info={info} ram={data.ram} />

      <SectionTitle title="Hardware" description="Processor, memory, graphics and the motherboard" />
      <IdentityPanels info={info} ram={data.ram} cpuPercent={data.cpu.usedPercent} />
      <GpuPanels gpus={gpus} error={gpuError} />
      <BoardSensorsPanel active={active} />

      <SectionTitle title="This app" description="Runtime overview and preferences" />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <ApplicationPanel info={info} drives={data.disks.length} interfaces={data.network.length} />
        <Panel title="Preferences & storage" icon={SlidersHorizontal} hue="sys" meta="Themes, fonts & startup">
          <p className="text-[13px] leading-relaxed text-muted">
            Customize themes, typography, navigation layout, background/startup behavior, and saved history files in Settings.
          </p>
          <div className="mt-4">
            <Button variant="secondary" size="sm" icon={ArrowRight} onClick={onOpenSettings}>
              Open Settings
            </Button>
          </div>
        </Panel>
      </div>
    </ViewContainer>
  );
}

export default memo(SystemView);
