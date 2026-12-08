import type { Hue } from './hues';

export const SECTIONS = [
  { id: 'overview', label: 'Overview', hue: 'overview', title: 'Overview', description: 'Live health and vital telemetry across your machine' },
  { id: 'analytics', label: 'Analytics', hue: 'analytics', title: 'Analytics', description: 'Historical trends, summary stats and bottleneck detection' },
  { id: 'processes', label: 'Processes', hue: 'cpu', title: 'Processes', description: 'Active workloads ranked by resident memory' },
  { id: 'cpu', label: 'CPU', hue: 'cpu', title: 'Processor', description: 'Per-core utilization, clock speeds, temperature and specs' },
  { id: 'ram', label: 'RAM', hue: 'ram', title: 'Memory', description: 'Allocation breakdown, installed DIMMs and ECC health' },
  { id: 'gpu', label: 'GPU', hue: 'gpu', title: 'Graphics', description: 'Display adapters, VRAM usage and live telemetry' },
  { id: 'overlay', label: 'Overlay', hue: 'overlay', title: 'Performance Overlay', description: 'Compact unified live monitor for CPU, GPU, memory and drives' },
  { id: 'storage', label: 'Storage', hue: 'disk', title: 'Storage', description: 'Mounted volumes, capacity and drive thermal sensors' },
  { id: 'network', label: 'Network', hue: 'net', title: 'Network', description: 'Real-time interface throughput and connection speed' },
  { id: 'battery', label: 'Battery', hue: 'power', title: 'Battery', description: 'Charge state, power draw, health and 7-day history' },
  { id: 'system', label: 'System', hue: 'sys', title: 'System', description: 'Hardware identity, OS details and motherboard sensors' },
  { id: 'settings', label: 'Settings', hue: 'sys', title: 'Settings', description: 'Themes, typography, layout, startup behavior and saved data' },
  { id: 'updates', label: 'Updates', hue: 'updates', title: 'Updates', description: 'Release notes and in-app version management' },
  { id: 'about', label: 'About', hue: 'sys', title: 'About', description: 'Project philosophy and creator' },
] as const satisfies readonly { id: string; label: string; hue: Hue; title: string; description: string }[];

export type SectionId = (typeof SECTIONS)[number]['id'];

export const sectionById = (id: SectionId) => SECTIONS.find((s) => s.id === id)!;
