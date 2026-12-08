import { memo } from 'react';
import type { SystemSnapshot } from '../../types/system';
import type { DashboardHistory } from '../../hooks/useDashboardHistory';
import type { SectionId } from '../../lib/sections';
import { ViewContainer } from '../common/Primitives';
import ActivityPanel from './overview/ActivityPanel';
import LiveTiles from './overview/LiveTiles';
import StatusHero from './overview/StatusHero';
import StoragePanel from './overview/StoragePanel';
import TopProcessesPanel from './overview/TopProcessesPanel';

interface OverviewViewProps {
  data: SystemSnapshot;
  history: DashboardHistory;
  onNavigate?: (id: SectionId) => void;
}

/*
  Bento Overview:
    1. Full-width System Health hero with interactive telemetry chips
    2. Three live vital cards (Processor, Memory, Network)
    3. Asymmetric split: Shared Activity Waveform (7 cols) beside Storage (5 cols)
    4. Full-width Top Processes grid
*/
function OverviewView({ data, history, onNavigate }: OverviewViewProps) {
  return (
    <ViewContainer>
      <StatusHero
        cpu={data.cpu}
        ram={data.ram}
        disks={data.disks}
        network={data.network}
        battery={data.battery}
        processCount={data.processes.length}
        onNavigate={onNavigate}
      />
      <LiveTiles
        cpu={data.cpu}
        ram={data.ram}
        network={data.network}
        history={history}
        onNavigate={onNavigate}
      />
      <div className="grid grid-cols-1 items-start xl:grid-cols-12" style={{ gap: 'var(--space-gap)' }}>
        <div className="xl:col-span-7">
          <ActivityPanel cpu={history.cpu} ram={history.ram} />
        </div>
        <div className="xl:col-span-5">
          <StoragePanel disks={data.disks} />
        </div>
      </div>
      <TopProcessesPanel processes={data.processes} />
    </ViewContainer>
  );
}

export default memo(OverviewView);
