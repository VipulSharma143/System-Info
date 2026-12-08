import { memo } from 'react';
import type { AppearanceApi } from '../../hooks/useAppearance';
import type { SystemSnapshot } from '../../types/system';
import { SectionTitle, ViewContainer } from '../common/Primitives';
import BehaviorPanel from './system/BehaviorPanel';
import DataPanel from './system/DataPanel';
import AppearancePanel from './settings/AppearancePanel';

interface SettingsViewProps {
  appearance: AppearanceApi;
  data: SystemSnapshot;
  active: boolean;
}

/**
 * Unified Settings Studio: visual customization (themes, bundled typography, navigation layout,
 * density) alongside desktop background/startup behavior and local history storage controls.
 */
function SettingsView({ appearance, data, active }: SettingsViewProps) {
  return (
    <ViewContainer>
      <AppearancePanel appearance={appearance} data={data} />

      <SectionTitle title="Desktop & Storage" description="Background behavior, startup launch and local snapshot files" />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
        <BehaviorPanel />
        <DataPanel active={active} />
      </div>
    </ViewContainer>
  );
}

export default memo(SettingsView);
