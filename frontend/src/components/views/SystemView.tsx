import { memo } from 'react';
import { Laptop } from 'lucide-react';
import { formatUptime } from '../../lib/format';
import type { GpuInfo, SystemIdentification, SystemSnapshot } from '../../types/system';
import { ALERT_COPY } from '../../lib/errors';
import Button from '../common/Button';
import Panel from '../common/Panel';
import { EmptyState, LoadingState } from '../common/States';
import { Badge, SectionTitle, ViewContainer } from '../common/Primitives';
import BehaviorPanel from './system/BehaviorPanel';
import DataPanel from './system/DataPanel';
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
}

/*
  Reference information the user reads once, not something they monitor — so it is a spec-sheet
  layout (label ··· value), not a grid of large cards.
*/
function SystemView({ info, infoError, onRetryInfo, data, gpus, gpuError, active }: SystemViewProps) {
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
      <Panel variant="hero" icon={Laptop} title={info.model ?? info.machineName} meta={info.manufacturer ?? undefined} action={<Badge tone="muted" dot={false}>Up {formatUptime(info.uptimeSeconds)}</Badge>}>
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

      <SectionTitle title="This app" description="Version, startup behaviour and stored history" />
      <ApplicationPanel info={info} drives={data.disks.length} interfaces={data.network.length} />
      <BehaviorPanel />
      <DataPanel active={active} />
    </ViewContainer>
  );
}

export default memo(SystemView);
