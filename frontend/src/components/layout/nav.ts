import {
  Activity,
  BatteryMedium,
  Cpu,
  Download,
  Gauge,
  Gpu,
  HardDrive,
  Info,
  LayoutDashboard,
  ListTree,
  MemoryStick,
  Network,
  SlidersHorizontal,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import type { Hue } from '../../lib/hues';

export interface NavItem {
  id: string;
  label: string;
  hue: Hue;
  count?: number;
  badge?: boolean;
}

export const NAV_ICONS: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  analytics: Activity,
  processes: ListTree,
  cpu: Cpu,
  ram: MemoryStick,
  gpu: Gpu,
  overlay: Gauge,
  storage: HardDrive,
  network: Network,
  battery: BatteryMedium,
  system: Info,
  settings: SlidersHorizontal,
  updates: Download,
  about: UserRound,
};

export const NAV_GROUPS: { label: string; ids: readonly string[] }[] = [
  { label: 'Core', ids: ['overview', 'cpu', 'gpu', 'ram', 'storage', 'network', 'battery'] },
  { label: 'Diagnostics', ids: ['analytics', 'processes', 'overlay'] },
  { label: 'Workspace', ids: ['system', 'settings', 'updates', 'about'] },
];
