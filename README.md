<div align="center">

# 🖥️ System Info

**A cross-platform system-monitoring desktop application — live hardware telemetry, historical trend analysis, and a native Tauri desktop shell on both Windows and Linux, built across six languages with no database and no cloud dependency.**

`React 19` · `TypeScript` · `.NET 10` · `Tauri 2 / Rust` · `C++17` · `x86-64 Assembly`

[Features](#-features) · [3D Layer Stack](#-3d-layered-architecture-model) · [Architecture](#-architecture) · [Native SIMD](#-native-c--assembly-pipeline) · [Tech Stack](#-tech-stack--why) · [API](#-api-reference) · [Getting Started](#-getting-started) · [Project Status](./PROJECT_STATUS.md) · [Agent Guide](./AGENT.md)

**Sub-module Guides:** [Frontend & Tauri Shell](./frontend/README.md) · [Native C++17 & x86-64 NASM Engine](./Engine/README.md)

</div>

---

## 📖 Overview

System Info is a real-time system-monitoring dashboard, distributed as a native desktop application. It reads live hardware and OS telemetry directly from the operating system (CPU, RAM, disk, network, processes, battery, GPU, and system identity), stores a rolling history of that telemetry locally, and serves both the live view and historical trend/bottleneck analysis through a single desktop app.

There is no backend cloud service, no account, and no external database. Everything the app needs — live readings and historical snapshots — is produced and stored on the machine it runs on.

**Platform support today:**

| Platform | Distribution | Shell |
|---|---|---|
| **Windows** | NSIS installer (`SystemInfo-Setup.exe`) | Native desktop window via **Tauri 2** |
| **Linux** | AppImage or `.deb` | Native desktop window via **Tauri 2** |

---

## ✨ Features

- **Live dashboard** — CPU, RAM, disk, network, and process metrics, polled and cached server-side, with a connection indicator that degrades from `Live` through `Reconnecting` to `Offline`, so a stale reading is never mistaken for a current one.
- **v2.7.6 Appearance Studio & Bento UI** — interactive **Settings** view and Quick Appearance Switcher featuring **6 curated themes** (`Obsidian`, `Nordic Frost`, `Phosphor`, `Titanium`, `Warm Paper`, `Cobalt Night`), **6 bundled typography families** (`Inter`, `Plus Jakarta Sans`, `DM Sans`, `Space Grotesk`, `JetBrains Mono`, plus `System Native`) via local `@fontsource-variable/*` fonts with optional monospace tabular numerals, **3 adaptive layouts** (`Sidebar Rail`, `Slim Dock`, `Top Header`), and **2 information densities** (`Comfortable`, `Compact`).
- **Fast startup from cache** — the backend keeps a small versioned cache of slow-to-read system details (`<data>/cache`), and the UI remembers the last dashboard readings, so the window shows data immediately on later launches while fresh values load in the background. A missing, corrupt, outdated or unwritable cache is silently rebuilt.
- **GPU page** — one card per adapter (any number), with hardware details and live usage, VRAM, temperature, power, clocks and fan where the platform reports them. Linux reads DRM/sysfs plus NVML for NVIDIA; Windows uses WMI/DXGI, performance counters and NVML, and takes an integrated Intel or AMD GPU's temperature from LibreHardwareMonitor's `GPU Core` sensor when its driver reports one. Adapter details are cached between launches.
- **Overlay tab** — a compact row of live tiles for gaming or heavy work: CPU (usage, temperature), memory, every GPU (usage, video memory, temperature), and a Drives tile with every SSD, NVMe and SATA drive's temperature, each sensor it reports and the drive's own limits. Values a platform cannot report show as an em dash with the reason on hover, never as a made-up zero.
- **System identity** — computer name, manufacturer, model, BIOS version, Windows edition/build, architecture, and uptime — read from `Win32_ComputerSystem`/`Win32_BIOS`/`Win32_OperatingSystem` on Windows, DMI sysfs + `/etc/os-release` on Linux.
- **GPU detection** — every display adapter detected (multi-GPU laptops included), with driver info, resolution/refresh rate, and live per-engine utilization (3D, Copy, VideoDecode, …) rather than one fabricated "GPU usage" number.
- **Real battery telemetry on Windows** — charge, charging state, voltage, remaining/full capacity, and cycle count read via the battery class driver's IOCTL interface (`IOCTL_BATTERY_QUERY_TAG`/`_INFORMATION`/`_STATUS`) — the same interface `powercfg /batteryreport` uses.
- **Historical analytics** — CPU/network trend charts, bottleneck-episode detection, and summary stats over selectable windows (1h / 6h / 24h / 7d), computed in-process by the .NET backend from the local snapshot files (no separate service).
- **Network speed test** — client-side download/upload/ping test against Cloudflare's public speed-test endpoints.
- **Local, file-based storage** — append-only JSON Lines snapshots, no database to install, configure, or lose connectivity to.
- **Background and startup choice** — pick *always run in the background* (closing the window keeps System Info running in the notification area), *do not run in the background* (closing quits; the behaviour of every earlier version) or *run automatically at system startup*. It is asked once on a fresh installation only, never during an update, and can be changed later on the System page.
- **Native desktop app on Windows and Linux** — a real window (not a browser tab) that owns the backend process lifecycle, with Start / Stop / Exit controls, immediate crash detection, and orphan-process hardening (Windows Job Objects; a pid file on Linux).
- **No hardware values are ever fabricated.** Anything the OS doesn't expose is reported as `Unavailable`, never guessed, defaulted to `0`, or silently omitted — enforced consistently across every metric, on both platforms.

---

## 🧊 3D Layered Architecture Model

System Info spans six vertically decoupled layers — from hardware/storage probes up to the GPU-accelerated React desktop window — with strict fallback isolation at every seam:

```text
          ╔═══════════════════════════════════════════════════════════════════════════════╗
         ╱│  LAYER 6 · PRESENTATION (React 19 + TypeScript 6 + Tailwind CSS 4)            │╱│
        ╱ │    Bento Overview · 12 Views · Settings Studio (6 Themes, 6 Fonts, 3 Layouts) │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 5 · DESKTOP SHELL (Tauri 2 + Rust · frontend/src-tauri/)               │╱│
       ║╱ │    Window Supervision · Win32 Job Objects / Linux PID Guard · Tray · Updater  │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 4 · SERVICE HOST (.NET 10 Minimal API · backend/SystemMonitor.Api/)    │╱│
       ║╱ │    ISystemInfoProvider · SystemSnapshotService · In-Process AnalyticsService  │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 3 · NATIVE C++17 ENGINE (Engine/Cpp/)                                  │╱│
       ║╱ │    extern "C" ABI · CPUID/XGETBV Dispatch · Validating JSONL Parser · SMBIOS  │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 2 · x86-64 NASM SIMD KERNELS (Engine/Assembly/)                        │╱│
       ║╱ │    AVX2 (256-bit YMM) -> SSE2 (128-bit XMM) -> C++ · Win64 & ELF64 Shared ABI │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 1 · HARDWARE, OS & LOCAL STORAGE                                       │╱│
       ║╱ │    WMI/IOCTL/DXGI · /proc & /sys · NVML · LibreHardwareMonitor · data/*.jsonl │╱
       ╚══╧═══════════════════════════════════════════════════════════════════════════════╝
```

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Windows["Windows — native desktop app"]
        TW["Tauri 2 Shell\n(Rust · process.rs)"] --> FEW[React Frontend]
    end
    subgraph Linux["Linux — native desktop app"]
        TL["Tauri 2 Shell\n(Rust · process.rs)"] --> FEL[React Frontend]
    end

    FEW -- "HTTP / JSON" --> API[".NET 10 Web API"]
    FEL -- "HTTP / JSON" --> API

    API --> PROV{ISystemInfoProvider}
    PROV -->|Windows| WINP["WMI (CIM) · PerformanceCounter\nBattery IOCTL"]
    PROV -->|Linux| LINP["/proc · /sys"]

    API -- "P/Invoke" --> CPP["C++ Native Engine"] --> ASM["x86-64 Assembly\n(NASM, scalar + SIMD)"]
    API --> AN["AnalyticsService\n(in-process)"]
    API -- "appends" --> STORE[("Local JSON Lines\ndata/snapshots/")]
    AN -- "reads" --> STORE
```

**Request flow, live metrics:** the frontend polls `GET /api/system/all` once per cycle → the API's `SystemMonitorBackgroundService` returns already-cached CPU/network samples and calls `ISystemInfoProvider` for RAM/disk/battery on demand → the platform-specific provider (Windows: WMI + `PerformanceCounter`; Linux: `/proc`, `/sys`) does the actual read.

**Request flow, history:** the same background service appends every sample to a local JSON Lines file → the frontend's Analytics tab calls the .NET API → `AnalyticsService` (in the same process) reads and aggregates the `.jsonl` files directly, skipping malformed lines, with a 5-second result cache.

**Two separate hardware-reading paths exist by design:** most live metrics (`/api/system/*`) go through `ISystemInfoProvider` in C#, talking to the OS directly (WMI/PerformanceCounter on Windows, `/proc`/`/sys` on Linux). A second, independent native C++/Assembly engine (`/api/native/*`) provides CPU identity/topology and feature detection, GPU vendor/AMD-usage detection, storage-volume and fan enumeration, CPU benchmarking, and SSE2/AVX2 numeric kernels. The backend uses it as the *first* source for physical core count and (on Linux) the list of real storage volumes. The dashboard's dedicated GPU panel and CPU/RAM/battery cards currently read through the C# provider path, not the native engine.

---

## ⚡ Native C++ & Assembly Pipeline

Analytics over multi-day snapshots (`604,800+` seconds/week) goes directly from disk into native SIMD buffers via a runtime-verified dispatch chain ([full native docs](./Engine/README.md)):

```mermaid
flowchart LR
    DISK[("data/snapshots/*.jsonl")] -->|"Pinned buffers"| PARSE["C++17 JSONL Parser\nsi_series_parse_lines()"]
    PARSE -->|"Columnar double[] (NaN = gap)"| GATE{"Length >= 256?\n&amp; Native ready?"}
    GATE -->|"No / ForceManaged"| CS["Managed C# Fallback\nSeriesEngine.Reference"]
    GATE -->|"Yes"| CPUID{"si_active_isa()\nCPUID + XGETBV + Selftest"}
    CPUID -->|"Tier 2"| AVX["x86-64 NASM AVX2\nsi_series_stats_valid_f64_avx2\n4 doubles / cycle, zero alloc"]
    CPUID -->|"Tier 1"| SSE["x86-64 NASM SSE2\nsi_series_stats_valid_f64_sse2\n2 doubles / cycle, zero alloc"]
    CPUID -->|"Tier 0"| CPP["Portable C++17\nport_stats_valid()"]
    AVX --> OUT["AnalyticsService.GetStatsAsync()\nSum · Min · Max · Valid Count"]
    SSE --> OUT
    CPP --> OUT
    CS --> OUT
```

**Measured SIMD throughput (`kernel_bench`, Release x64, `avx2=1`, median of 7 runs):**

| Kernel | Role | `4,096` elems (L1) Portable / SSE2 / AVX2 | `65,536` elems (L2) Portable / SSE2 / AVX2 | Speedup |
|---|---|---:|---:|---:|
| `s_stats` | Sum / Min / Max (dense `f64`) | `7.65` / `15.19` / **`31.16` GB/s** | `7.41` / `14.87` / **`30.06` GB/s** | **4.07×** |
| `s_valid` | Single-pass NaN-skipping Stats + Count (`f64`, zero heap alloc) | `7.73` / `15.18` / **`30.63` GB/s** | `7.43` / `14.73` / **`29.43` GB/s** | **3.96×** |

### Request & Supervision Sequence

```mermaid
sequenceDiagram
    participant UI as React 19 UI (AppShell)
    participant RS as Tauri 2 Rust Supervisor
    participant API as .NET 10 Minimal API
    participant NAT as C++17 / NASM Engine
    UI->>RS: Launch desktop window (or Settings/Update IPC)
    RS->>API: Spawn child (:5132) + Job Object / PID guard
    API->>NAT: Startup si_kernel_selftest() (verify SSE2/AVX2 vs C++)
    NAT-->>API: Active ISA tier verified (bits == 0)
    loop Every poll interval (paused when window hidden)
        UI->>API: GET /api/system/all
        API-->>UI: Isolated telemetry snapshot + unavailable reasons
    end
    UI->>API: GET /api/analytics/stats?minutes=1440
    API->>NAT: si_series_parse_lines() + si_series_stats_valid()
    NAT-->>API: Native stats (NaN-filtered in AVX2 YMM registers)
    API-->>UI: StatsResult JSON
```

---

## 🧰 Tech Stack & Why

| Layer | Technology | Responsibility | Why this choice |
|---|---|---|---|
| **Frontend** | React 19, TypeScript, Vite 8 | Dashboard UI, metric polling, visualization | Fast dev loop (Vite), type-safe data contracts across twelve views |
| **Styling** | Tailwind CSS 4 | Utility-first styling, shared design tokens | One spacing/type/color scale reused across every panel (`Primitives.tsx`) instead of per-component CSS |
| **Desktop Shell** | Tauri 2, Rust, `win32job` (Windows) | Native window, backend process lifecycle, orphan-process prevention | Real OS window instead of a browser tab; Rust gives safe, low-overhead process management with no Electron-sized runtime |
| **Backend** | C#, .NET 10 Web API (Minimal APIs) | REST endpoints, platform-provider dispatch, snapshot writes, in-process analytics | Strong typing and WMI/`PerformanceCounter` access on Windows without native interop for most metrics |
| **Native Engine** | C++17, CMake | Kernel/OS-level hardware reads exposed via P/Invoke: CPU topology/features, storage, fans, GPU/VRAM, battery; CPU benchmarking | Direct OS-level access (DXGI, sysfs, `GetLogicalProcessorInformationEx`) where a managed API isn't sufficient or fast enough |
| **Assembly** | x86-64 NASM | Benchmark loops plus SSE2/AVX2 kernels (`series_stats.asm`: dense & NaN-skipping stats, regression sums; `series_scan.asm`: threshold runs & counts; `vector_math.asm`, `stats_kernels.asm`, `memory_kernels.asm`) chosen at run time by CPUID/XGETBV | Real, verifiable low-level performance: `si_series_stats_valid_f64_avx2` reaches `30.63 GB/s` (L1) while eliminating C# heap allocations; every kernel is checked against a C++ reference across Windows x64 and System V ABIs |
| **Analytics** | C# (`AnalyticsService`, in-process) | Trend analysis, bottleneck detection, stats aggregation over historical snapshots | The backend already owns the snapshot files, so the analysis runs next to them: no second runtime, no extra port, no extra process. |
| **Storage** | Local JSON Lines files | Historical snapshot persistence | No database to install, configure, or fail to connect to — see [Storage](#-storage--historical-data) below |
| **Build / Release** | GitHub Actions (`release.yml`, `tests.yml`), Tauri's NSIS bundler, `appimagetool`, `dpkg-deb` | CI builds for both platforms, version-tag-driven GitHub Releases | One release workflow, five jobs (`version` → `tests` → `build-windows` / `build-linux` → `release`), triggered by pushing a new `CHANGELOG.md` entry; the `tests` job gates both builds |

---

## 📁 Project Layout

```text
System Info/
├── frontend/                      # React 19 + TypeScript + Vite dashboard
│   ├── src/
│   │   ├── App.tsx                 # Startup gate, navigation, lazy-mounted pages
│   │   ├── components/
│   │   │   ├── views/              # 12 views: OverviewView, AnalyticsView, ProcessesView, CpuView,
│   │   │   │   │                   # RamView, GpuView, OverlayView, StorageView, NetworkView, BatteryView, SystemView,
│   │   │   │   │                   # UpdatesView, SettingsView (6-theme / 6-font / 3-layout Appearance Studio)
│   │   │   │   └── <view>/         # Each page's sections: overview/, analytics/, cpu/, ram/, gpu/, overlay/,
│   │   │   │                       # storage/, network/, battery/, system/, updates/, settings/
│   │   │   ├── common/             # Design-system primitives: Panel, Sparkline, UsageBar,
│   │   │   │                       # UsageRing, States, Table, Segmented, Button, Primitives, SearchControl, StatusIndicator
│   │   │   ├── layout/             # AppShell (Rail/Dock/Topbar), Sidebar, TopBar, QuickAppearanceMenu,
│   │   │   │                       # BrandMark, StartupScreen, ServiceControls, UpdateBanner, nav.ts
│   │   │   └── SpeedTestCard.tsx   # Client-side Cloudflare speed test card (used by NetworkView)
│   │   ├── hooks/                  # usePolling (the one fetch/poll/retry loop), useSystemMetrics, useSystemInfo,
│   │   │                           # useSystemGpu, useGpu, useOverlay, useAnalytics, useSpeedTest, useServiceControl, useUpdater,
│   │   │                           # useDashboardHistory, useProcessHistory, useFailureAlerts, useTheme, ...
│   │   ├── lib/                    # apiConfig.ts (env-aware API base), api.ts, persisted.ts (startup cache),
│   │   │                           # share.ts, format.ts, hues.ts, sections.ts, errors.ts, alerts.ts, tauri.ts
│   │   ├── styles/                 # tokens.css, base.css, components.css, alerts.css
│   │   └── types/                  # system.ts, analytics.ts, speedtest.ts
│   └── src-tauri/                   # Tauri 2 desktop shell (Rust)
│       ├── src/                     # main.rs, lib.rs, supervisor.rs (lifecycle core),
│       │                            # process.rs (resource lookup, command building), commands.rs
│       │                            # shell.rs (tray, close handling), settings.rs, autostart.rs, instance.rs,
│       │                            # plus installer-hooks.nsh one level up (Windows installer page)
│       └── supervisor-tests/        # std-only test crate for supervisor.rs, settings.rs, autostart.rs, instance.rs (no Tauri toolchain needed)
│
├── backend/
│   ├── SystemMonitor.Api/           # .NET 10 Minimal API
│   │   ├── Program.cs
│   │   ├── Endpoints/               # SystemEndpoints, AnalyticsEndpoints, NativeEndpoints, SpeedTestEndpoints
│   │   ├── Services/                # Grouped by what the code is for (namespaces unchanged)
│   │   │   ├── Platform/{Linux,Windows}/ # LinuxSystemInfoProvider, WindowsSystemInfoProvider (+ .Battery, .Gpu, .Identity
│   │   │   │                        #   partials), WindowsBatteryInterop
│   │   │   ├── Sampling/            # SystemMonitorBackgroundService (1 s sampler), SystemSnapshotService (dashboard),
│   │   │   │                        #   SystemInfoService, HostSnapshotService
│   │   │   ├── Storage/             # LocalJsonSnapshotStore, SnapshotLogger, SystemInfoCache, AppDataPath
│   │   │   ├── Battery/             # BatteryTracker, BatteryHistoryService, BatteryReadCache (one shared battery read)
│   │   │   ├── Analytics/           # AnalyticsService
│   │   │   ├── Memory/              # MemoryHardwareService, MemoryHealthReader, MemoryMapping, RamDetailsReader
│   │   │   ├── Cpu/                 # CpuDetailService, collectors, LibreHardwareCpuSensorSource, SensorDriverInstaller
│   │   │   ├── Gpu/                 # GpuService, LinuxGpuCollector, WindowsGpuCollector, GpuCounters (DXGI matching),
│   │   │   │                        #   GpuMath, NvmlMatching, PciIds, GpuModels, GpuSensorSelection, LibreHardwareGpuSensorSource
│   │   │   ├── Overlay/             # OverlayService (hosts the native engine), OverlayModels, GpuEngineMapper
│   │   │   ├── Sensors/             # HardwareSensorService and the drive / board / memory-module sensor sources
│   │   │   └── DataLifecycle/       # retention, reset and size readout of the saved history
│   │   ├── Contracts/               # ISystemInfoProvider (+ the data records it returns), ISnapshotStore, MemoryModels
│   │   └── Native/                  # NativeInterop.cs (P/Invoke), NativeKernels.cs (safe span wrappers),
│   │                                #   SeriesEngine.cs (analytics maths and the history reader on the engine, with plain-C# fallbacks)
│   └── SystemMonitor.Tests/         # dependency-free test runner: analytics, storage, startup cache, memory, GPU and CPU (fake sysfs/proc/NVML), native wrappers
│
├── Engine/                          # The native engine (everything that is not C#, TypeScript or Rust)
│   ├── Cpp/                         # C++17 native engine (CMake)
│   │   ├── include/native_engine.h  # Cross-platform C ABI (extern "C")
│   │   ├── src/                     # common.cpp, simd_dispatch.cpp (CPUID + kernel dispatch, self-test), series_engine.cpp
│   │   │                            #   (series statistics / slope / run detection over the analytics kernels), series_parse.cpp
│   │   │                            #   (reads the saved snapshot files into arrays for the Analytics page), internal.h
│   │   │   └── smbios/              # platform-neutral SMBIOS memory-table parsing + DIMM API
│   │   ├── platform/{linux,windows}/ # per-OS cpu, storage, fan, memory, smbios_source, snapshot_writer, provider
│   │   ├── tests/                   # C++/Assembly tests (ctest): kernel_selftest, asm_tiers, memory_info/hardware,
│   │   │                            # smbios_parse/loader, battery_json, storage_volume, series_engine, series_parse, cpu_*, overlay_engine, host_snapshot
│   │   ├── tools/                   # smbios_snapshot.cpp (Linux helper that saves the memory-only SMBIOS records)
│   │   └── build.sh                 # Standalone native build used by ./build.sh
│   └── Assembly/                    # x86-64 NASM (SSE2 + AVX2 tiers, System V and Windows x64): cpu/ (benchmark loops),
│                                    # math/ (float32 vector add, dot, sum, min/max; stats for the overlay), memory/ (XOR
│                                    # checksum), analytics/ (float64 series: statistics, regression sums, threshold scans
│                                    # for the Analytics page); abi.inc = arg registers
│
├── packaging/linux/                 # systeminfo.png (icon source), install-smbios-snapshot.sh (one-time RAM-module setup)
├── scripts/                         # sync-version.mjs, check-version.mjs,
│                                    # archive-changelog.mjs, make-update-manifest.mjs
├── .github/workflows/               # release.yml (version → tests → build → release), tests.yml
│
├── setup.sh / setup.ps1             # DEV-ONLY: first-time developer prerequisite install
├── start-all.sh / start-all.ps1     # DEV-ONLY: run backend + Vite together in a browser tab
│                                    # (the installed app never uses these; Tauri starts everything itself)
├── build.sh                         # Fail-fast full build/validation, including the test suites
├── clean.sh                         # Remove generated build output before archiving/sharing the repo
│
├── CHANGELOG.md                     # Recent version history (source of truth for the app
│                                    # version — see Version Management below)
├── CHANGELOG_ARCHIVE.md             # Everything older, split out to keep CHANGELOG.md short
├── PROJECT_STATUS.md                # Detailed engineering status & history (this file's sibling)
└── AGENT.md                         # Fast-load technical summary for AI coding agents
```

There is no database directory. `docs/` is an empty placeholder. Tests live next to what they test (see [Tests](#-tests)).

---

## 📊 Metrics Tracked

| Metric | Windows source | Linux source | Notes |
|---|---|---|---|
| CPU (usage, model, cores) | `PerformanceCounter` (`% Processor Time`), `Win32_Processor`-equivalent native read | `/proc/stat`, `/proc/cpuinfo` | Cached server-side; polled continuously by `SystemMonitorBackgroundService` |
| RAM | `Win32_OperatingSystem` (`TotalVisibleMemorySize`/`FreePhysicalMemory`) | `/proc/meminfo` | |
| Disk | `DriveInfo` (.NET), fixed and removable drives only (a disconnected network share can no longer stall the view) | `DriveInfo` filtered to real block-device volumes from `/proc/mounts` (RAM, loop, squashfs and bind mounts are excluded; filesystem type read from `/proc/mounts`) | Capacity/usage only — full SMART health is not implemented (needs root) |
| Network | Windows network counters | `/proc/net/dev` | Throughput, not "internet speed" |
| Processes | .NET `Process` APIs | `/proc/[pid]/status` | Parallelized listing |
| **Battery** | Battery class driver IOCTL (`IOCTL_BATTERY_QUERY_*`) | sysfs `BAT*` (dynamic discovery, unit auto-detection) | Cycle count/health are hardware-dependent; reported `Unavailable` when the driver doesn't expose them, never `0` |
| **GPU** | `Win32_VideoController` (static) + `GPU Engine` performance-counter category (live, per-engine) | Native engine: `get_gpu_vendor()` / `get_amd_gpu_usage_percent()` (sysfs) | Windows returns every detected adapter as a list; multi-GPU laptops (integrated + discrete) are both reported |
| **System Identity** | `Win32_ComputerSystem`, `Win32_BIOS`, `Win32_OperatingSystem` | DMI sysfs (`/sys/class/dmi/id/*`), `/etc/os-release`, `/proc/uptime` | Manufacturer, model, BIOS version, Windows edition/build, uptime |
| CPU temperature | LibreHardwareMonitorLib (`Services/Cpu/LibreHardwareCpuSensorSource.cs`); needs administrator rights and, on current library versions, the PawnIO sensor driver | Native engine, sysfs `coretemp`/`k10temp`/CPU thermal zones | `Unavailable` with the reason where no trustworthy sensor exists — never guessed or estimated; the Windows ACPI thermal zone is never shown as the CPU |
| Integrated GPU temperature (Windows) | LibreHardwareMonitorLib (`Services/Gpu/LibreHardwareGpuSensorSource.cs`, merged by `GpuSensorSelection.cs`): the `GPU Core` sensor of an Intel (driver telemetry) or AMD (driver API) integrated GPU. Only started while such a GPU has no native temperature | Native engine / sysfs (unchanged); NVIDIA through NVML (unchanged) | No number, with the reason (driver reports none / library cannot start / adapter not matched with certainty) — never estimated, never borrowed from another adapter, a native value is never replaced, a discrete GPU is never touched |
| Drive / motherboard / memory-module sensors | LibreHardwareMonitorLib in its own instance (`Services/Sensors/LibreHardwareBoardSensorSource.cs`); drive temperatures need administrator rights; memory-module temperature is off unless `SYSTEMINFO_DIMM_SENSORS=1` | Kernel hwmon files under `/sys/class/hwmon` (`LinuxHwmonReader`): `nvme`, `drivetemp` (needs the module), `spd5118`/`jc42`, and known sensor-chip names | No devices and a note naming what is missing; unconnected inputs (0 °C, 0 V) are dropped; nothing estimated |
| Fan RPM | Native engine | Native engine | Correctly reports `Unavailable` on hardware with no exposed sensor |

**Design principle, applied everywhere above:** *if the OS can prove it, display it — if it can't, display "Unavailable." Never fill the gap with a guess.*

---

## 🔌 API Reference

All endpoints are served by the .NET backend on `:5132` (or the port the frontend's `apiConfig.ts` resolves per environment).

| Method | Route | Purpose |
|---|---|---|
| `GET` | `/health` | Dependency-free readiness probe (used by the Tauri process manager) |
| `GET` | `/api/system/all` | Consolidated live snapshot: CPU + RAM + processes + disk + network + battery in one call. Each subsystem is read with its own timeout; one that fails or hangs is named in an additive `unavailable` array while the rest is still returned. Concurrent requests share one scan (750 ms reuse) |
| `GET` | `/api/system/cpu` | Cached CPU usage |
| `GET` | `/api/system/ram` | Runtime RAM in bytes (`RamDetails`): total/used/available, free/cached/buffers, swap or page file, commit. A value the OS doesn't report is `null`, never 0; `source` says whether it came from the native engine or the managed fallback |
| `GET` | `/api/system/memory/hardware` | Physical RAM: platform summary + one entry per populated module (SMBIOS Type 16/17). `available: false` (still HTTP 200) when the firmware tables can't be read — on Linux `/sys/firmware/dmi/tables/DMI` is root-only. Cached, since DIMMs don't change at runtime |
| `GET` | `/api/system/sensors` | Drive, motherboard and memory-module sensors (`HardwareSensors`): `drives`, `board`, `memory`, each a list of devices with temperature / voltage / fan sensors (plus the drive's high and critical limits), or a `note` saying why there are none. Linux reads `/sys/class/hwmon`; Windows uses LibreHardwareMonitor. `ready: false` while the Windows library is still opening. Impossible readings (0 °C, 0 V) are dropped, never shown. |
| `GET` | `/api/battery/history` | Charge and discharge sessions of the last 7 days plus `watching`, the latest battery reading the recorder received (`BatteryHistory`). |
| `GET` | `/api/data/usage` | Disk space the saved data uses (`DataUsage`): total, split into history / battery / cache / other, days of history with the oldest and newest day, and the data folder. |
| `POST` | `/api/data/reset` | Deletes the chosen saved data (`cpu`, `gpu`, `battery`, `network`, `cache`, or `all`); needs the `X-SystemInfo-Action` header. The frontend restarts the app afterwards. |
| `GET` | `/api/system/memory/health` | ECC capability / enabled / corrected+uncorrected error counters (Linux EDAC). Each is `null` unless the platform actually reports it |
| `GET` | `/api/system/disk` | Disk capacity/usage |
| `GET` | `/api/system/network` | Cached network throughput |
| `GET` | `/api/system/processes` | Running process list |
| `GET` | `/api/system/battery` | Battery status |
| `GET` | `/api/system/info` | Static system identity (fetched once, not polled) |
| `GET` | `/api/system/gpu` | GPU adapter list + live per-engine utilization |
| `GET` | `/api/analytics/stats?minutes=` | Summary statistics over a time window |
| `GET` | `/api/analytics/trend?minutes=&window=` | CPU/network trend series |
| `GET` | `/api/analytics/bottlenecks?minutes=` | Detected bottleneck episodes |
| `GET` | `/api/speed-test` | Server-side download/upload/ping test against Cloudflare *(implemented, but the dashboard currently runs this client-side instead — see below)* |
| `GET` | `/api/native/cpuinfo`, `/cpu`, `/cputemp`, `/gpu`, `/battery`, `/fan` | Diagnostic reads through the native C++ engine |
| `GET` | `/api/native/test`, `/benchmark`, `/asmtest`, `/simd-benchmark` | Native engine self-tests and the scalar/SIMD CPU benchmark |
| `GET` | `/api/native/cpufeatures` | Vendor and the SSE/SSE2/SSE3/SSSE3/SSE4.1/SSE4.2/AVX/AVX2/FMA features the CPU *and the OS* actually support, plus which kernel set is active |
| `GET` | `/api/native/engine` | Which instruction tier the Assembly kernels run on, tiers the self-test demoted, and how many analytics operations (maths and history reads) ran on the engine vs plain C# (cheap; shown on the Analytics page) |
| `GET` | `/api/native/kernels` | Runs the Assembly self-test against the C++ reference on this CPU and reports kernel throughput (GB/s) |
| `GET` | `/api/native/topology`, `/storage`, `/fans` | Physical/logical cores and packages (`null` when the OS doesn't expose them), real storage volumes with 64-bit sizes, fan tachometers (empty list when none exist) |
| `GET` | `/api/native/memory-bandwidth` | Sustained copy and read bandwidth through the Assembly kernels (128 MB buffer, about a second of work — deliberately not polled) |

### Physical memory modules on Linux (one-time setup)

The RAM tab's *Memory platform* and *Memory modules* sections come from the firmware (SMBIOS). Linux only lets **root** read that table (`/sys/firmware/dmi/tables/DMI`), because it also contains the machine's serial number and UUID. The app deliberately does not run as root and never calls `dmidecode`, so on Linux these sections show "unavailable" until you run this once:

```bash
./Engine/Cpp/build.sh                              # builds the library and the helper
sudo packaging/linux/install-smbios-snapshot.sh    # one time
```

Then restart the backend and reopen the RAM tab. The helper runs as root, copies **only the memory records** (SMBIOS Type 16/17: slots, capacity, speed, manufacturer, part and serial number of the memory modules) to `/var/lib/system-info/smbios-memory.bin`, and the app reads that file. Nothing else from the firmware table (machine serial, UUID, ...) is copied. A systemd service refreshes the file at every boot, and the app ignores a snapshot taken before the last restart, so it can never show modules that are no longer installed. Remove it with `sudo packaging/linux/install-smbios-snapshot.sh --uninstall`.

Without systemd, or to refresh by hand: `sudo ./Engine/Cpp/build/si_smbios_snapshot`. Windows needs no setup.

**Speed test note:** the dashboard's `NetworkView` measures download/upload/ping directly from the browser against `speed.cloudflare.com`, so results aren't affected by a loopback hop through the local backend. `SpeedTestEndpoints.cs` implements the same measurement server-side but isn't currently called by the frontend.

CORS is restricted to `http://localhost:5173` (Vite dev), `http://tauri.localhost` (Tauri 2 WebView2), and `tauri://localhost` (non-Windows Tauri targets).

---

## 🪟 Desktop Application (Tauri 2)

On both Windows and Linux, `frontend/src-tauri/` wraps the React frontend in a real, resizable desktop window (1280×820 default, 980×650 minimum) instead of opening a browser tab.

- **`supervisor.rs` / `process.rs`** — `supervisor.rs` is the Tauri-independent lifecycle core (spawn, readiness, exit detection, stale-process cleanup, cancellation) and has its own integration tests; `process.rs` resolves the packaged backend executable from the app's resource directory, builds the child command (`CREATE_NO_WINDOW` on Windows, log redirection, environment) and exposes the manager. The supervisor manages a list of services and starts them **concurrently**; today that list is the backend (`:5132`), polled on `/health` every 100 ms, a child that exits during startup is reported immediately (not after a timeout), a port already held by another program is detected before spawning, and a pid file lets the next launch reap a process left by an uncleanly terminated run. `get_service_status` never blocks and never does network I/O — the old implementation held a lock during the readiness wait, which froze the window on slow cold starts. The 45 s timeout is an upper bound only. Timing per stage is written to `logs/startup.log` under the data directory.
- **`commands.rs`** — the *only* surface the frontend has onto process control: `start_services`, `stop_services`, `get_service_status`, `exit_app`, the updater helpers (`prepare_for_update`, `log_update_event`, `diagnose_update_check`) and the background/startup preference (`get_startup_behavior`, `set_startup_behavior`, `begin_restart`). There is no generic "run this command" entry point, and the app deliberately does not use `tauri-plugin-shell` — the frontend has no shell/command-execution capability at all.
- **Orphan-process hardening** — on Windows, each child process is assigned to its own Windows Job Object (`win32job` crate, `KILL_ON_JOB_CLOSE`), so the backend and anything it spawns is guaranteed to die with the app, including on an unexpected crash of the app itself. On Linux a pid file lets the next launch reap a leftover backend (verified by checking `/proc/<pid>/exe`, so a reused pid is never killed).
- **Service controls** — `ServiceControls.tsx` (rendered only inside the Tauri shell) exposes **Stop** (halts services, keeps the window open), **Exit** (stops services and closes the app), and both the native window's `X` button and Exit perform the same full shutdown — unless a background mode is chosen (see below), in which case both hide the window and everything keeps running.

- **Background and startup behaviour** — three choices, stored in `settings.json` in the app's data folder (`%LOCALAPPDATA%\SystemInfo` on Windows, `~/.local/share/SystemInfo` on Linux; Reset data does not delete it):
  - *Always run in the background* — closing the window hides it; System Info keeps running (and recording history) with a tray icon offering Show and Quit.
  - *Do not run in the background* — closing the window quits, as in every release before 2.7.3. This is what an existing installation keeps after updating.
  - *Run automatically at system startup* — registered at sign-in (Windows: a scheduled task with highest privileges, created by the app, because the app runs as administrator and Windows skips such programs in the Run key; Linux: `~/.config/autostart/systeminfo.desktop`), starts hidden in the tray, and keeps running there when the window is closed.

  **Fresh installation vs. update.** The Windows installer shows the three choices as its first page, only for a fresh installation: the page is skipped for updates (`/UPDATE`, `/P`), silent installs, and a machine that already has System Info or a saved choice. On Linux (`.deb`, AppImage) and after a silent Windows install, the app asks once on its first launch instead. An update never asks and never changes the saved choice. The page's logic is in `frontend/src-tauri/installer-hooks.nsh`; the decision on first launch is in `settings.rs`.

  **Safety rules.** The tray exists only while a background mode is chosen. If the desktop has no notification area (or the AppIndicator library is missing on Linux), closing the window still quits, so the window can never be lost. Only one System Info runs per user: opening it again brings the running window forward (`instance.rs`, a loopback handshake, deliberately not a plugin so the app's own restart is not mistaken for a second launch). The window's cross button and Exit in the top bar both follow the setting (hide in a background mode, quit otherwise); Quit in the tray always closes the app completely.
- **Administrator launch (Windows)** — release builds embed a `requireAdministrator` manifest (`frontend/src-tauri/windows-app-manifest.xml`, applied by `build.rs`), so Windows shows one standard UAC prompt at launch. The backend is a child of the app and inherits the elevated token, so nothing prompts again. This is needed for the hardware-sensor driver that reads CPU temperatures; **administrator rights alone do not guarantee a reading** (the Windows installer bundles the official signed PawnIO driver installer; the first elevated launch installs it once, silently — see [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) for its GPL terms and how to opt out with `SYSTEMINFO_NO_DRIVER_INSTALL=1`; the CPU tab keeps a retry button) — the PC must also expose a sensor (and, with the current sensor library, have the PawnIO driver installed). Debug builds (`tauri dev`) are not elevated. The in-app updater starts the per-user installer from the elevated app; approve the prompt with the same account you normally use.

Linux distribution: the production `.deb`/`.AppImage` install the Tauri-bundled app directly — no `sudo`, no Python or other runtime, no browser, and no manual `localhost:5173` step. The pre-Tauri `AppRun`/`systeminfo.desktop` were deleted; the AppImage's `AppRun` is generated inline by `release.yml`. `start-all.sh` remains the Linux **dev-only** equivalent of `start-all.ps1` (see [Platform-Specific Behavior](#-platform-specific-behavior--limitations)).

---

## 🔄 In-App Updates

System Info updates itself from its own GitHub Releases — no reinstalling by hand after the first 2.2.0 install.

**What the user sees**

- A few seconds after the dashboard loads (and every 6 hours while it stays open) the app checks for a newer release. If one exists, the **Updates** tab gets a green dot and a dismissible banner appears.
- The **Updates** tab shows the installed version's release notes, the new version's release notes, a **Check for updates** button, download progress, and an optional *install automatically at startup* switch (off by default).
- **Install** = download (services keep running) → stop the backend → install → relaunch → every service starts fresh. If the install is cancelled or fails, services are started again.

**How it works**

| Piece | Where | Role |
|---|---|---|
| `tauri-plugin-updater` | `frontend/src-tauri` | Fetches the manifest, verifies the signature, installs (NSIS on Windows; AppImage swap or `pkexec dpkg -i` on Linux) |
| `useUpdater.ts` / `UpdatesView.tsx` | `frontend/src` | Check schedule, install sequence, Updates tab |
| `latest.json` | attached to every GitHub Release | Version, notes (from `CHANGELOG.md`), download URL + signature per platform |
| `scripts/make-update-manifest.mjs` | `release` job | Builds `latest.json` from the signed installers |
| Signing key pair | `tauri.conf.json` (public) / GitHub secret (private) | Installed apps only accept installers signed by your key |

The app reads `https://github.com/VipulSharma143/System-Info/releases/latest/download/latest.json`. Releasing works exactly as before — add a `CHANGELOG.md` entry and push to `main`; `release.yml` builds, signs, generates the manifest and publishes.

**One-time setup**

```bash
cd frontend
npx tauri signer generate -w ~/.tauri/systeminfo.key     # choose a password (or leave empty)
```

1. Paste the printed **public key** into `plugins.updater.pubkey` in `frontend/src-tauri/tauri.conf.json`.
2. Add GitHub repo secrets (Settings → Secrets and variables → Actions): `TAURI_SIGNING_PRIVATE_KEY` = full contents of `~/.tauri/systeminfo.key`, and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if you set a password.
3. Back up the private key. If it is lost, installed copies can never be updated again — users would have to reinstall.

`release.yml` refuses to run if the public key is still the placeholder or the secret is missing.

**Good to know**

- Versions before 2.2.0 have no updater; install 2.2.0 by hand once.
- A `.deb` install updates through `dpkg` and asks for the user's password (polkit). An AppImage replaces itself in place — keep it in a location the user can write to.
- Bundle-type detection: `tauri build` stamps the `.deb`'s binary; `release.yml` stamps the hand-assembled AppImage's binary — this is how the updater knows which installer to pick.

---

## 📈 Storage & Historical Data

`ISnapshotStore` / `LocalJsonSnapshotStore` writes append-only JSON Lines files (buffered in memory, flushed every 5 s and on shutdown) at `data/snapshots/{yyyy}/{MM}/{dd}.jsonl`. `AppDataPath.cs` resolves the writable location automatically:

| Environment | Location |
|---|---|
| Development (`Development` env) | `./data` |
| Windows (packaged) | `%LOCALAPPDATA%\SystemInfo\data` |
| Linux (packaged) | `~/.local/share/SystemInfo/data` |

**Retention.** The snapshot history is never deleted automatically: it grows until the person resets it. The one exception is the battery sessions in `data/battery/sessions.json` (`BatteryHistoryService`, fed by `SnapshotLogger` from the same battery readings), which keep only the last 7 days. `GET /api/data/usage` (`DataUsageService`, plain file-size arithmetic, the same on Windows and Linux) feeds the System page's "Saved data" panel with the space used, a split by kind, the days of history and the data folder. **Reset data** (System page → "Saved data", `POST /api/data/reset`, which requires the `X-SystemInfo-Action` header) removes CPU, network or battery fields from the saved lines, deletes cached files, or everything, then the frontend restarts the app through the Tauri process plugin. `GET /api/battery/history` feeds the "Charging history" panel on the Battery page.

`AnalyticsService` reads these `.jsonl` files directly for the requested date range; malformed lines are logged and skipped rather than crashing the request, and an "all time" query is clamped to the oldest day that actually has data. Results are cached for 5 seconds. There is currently **no retention/TTL policy** — the snapshot directory grows unbounded over time (a known, documented trade-off, not a bug).

---

## 🚀 Getting Started

### Prerequisites

- **.NET SDK:** 10.0+
- **Node.js:** 20.x+
- **Build tools:** CMake 3.10+, NASM
- **For the desktop shell (Windows and Linux):** Rust (stable), the Tauri 2 CLI

### First-time setup

```bash
# Linux — checks/installs prerequisites, builds the native engine,
# installs frontend dependencies, creates the local data dir
./setup.sh
```
```powershell
# Windows — developer setup only; not required to run the packaged app
powershell -ExecutionPolicy Bypass -File setup.ps1
```

### Running in development

```bash
# Linux/dev: starts backend + frontend together, waiting for
# each to actually respond before starting the next (dotnet run / npm run
# dev directly — a dev-only stand-in for the Tauri shell below)
./start-all.sh
```
```powershell
# Windows dev-only equivalent (dotnet run / npm run dev directly)
powershell -ExecutionPolicy Bypass -File start-all.ps1
```

Or run each service individually:

```bash
cd backend/SystemMonitor.Api && dotnet run
cd frontend && npm install && npm run dev
```

To run the desktop shell in dev mode (Windows or Linux):

```bash
cd frontend && npm run tauri dev
```

### Full validation build

```bash
./build.sh   # native engine → backend → frontend → tests, fail-fast at the first broken step
```

---

## 📦 Building & Packaging

**Before:** the Windows build was a whole-repository Inno Setup installer (`SystemInfo.iss`) that required the end user to have a full development toolchain installed — later replaced by a self-contained `dotnet publish` plus a C# console launcher (`launcher/Program.cs`) that started the services and opened a browser tab.

**Now:** CI (`.github/workflows/release.yml`) builds and packages both platforms in one workflow, triggered by a push containing a new top `CHANGELOG.md` entry:

1. **`version`** — parses `CHANGELOG.md`'s top `## [x.y.z]` entry, checks whether that tag already exists.
2. **`tests`** — the reusable `tests.yml` workflow (native + Assembly `ctest` on Linux and Windows/MSVC, the C# test project, the Rust supervision tests). Both builds `needs:` it, so a failing test stops the release before any installer is built.
3. **`build-windows`** — builds the native C++ engine, publishes the .NET backend self-contained, embeds the built frontend into its `wwwroot`, stages the backend as a Tauri resource, and runs `tauri build` to produce the NSIS installer.
4. **`build-linux`** — builds the same native/backend/frontend stack (self-contained `linux-x64` backend), stages it as a Tauri resource, and runs `tauri build` to produce the AppImage and `.deb` — the same Tauri packaging path as Windows, just targeting different bundlers.
5. **`release`** — downloads all three build artifacts, extracts that version's section out of `CHANGELOG.md` for the release notes, and publishes a GitHub Release with the version tag.

The pre-Tauri artifacts (`launcher/`, `SystemInfo.iss`, `SystemInfo.ico`, `README-WINDOWS-INSTALLER.md`, `GITHUB-ACTIONS-SETUP.md`, `packaging/linux/AppRun`, `systeminfo.desktop`) were removed on 2026-09-29 — nothing in the build referenced them. `setup.*` and `start-all.*` remain as developer-only tooling.

---

## 🔢 Version Management

Six version-bearing files are kept in lockstep from a single source — `CHANGELOG.md`'s top entry:

```
frontend/package.json · frontend/package-lock.json · frontend/src-tauri/tauri.conf.json
frontend/src-tauri/Cargo.toml · frontend/src-tauri/Cargo.lock (the system-info package) · Directory.Build.props (.NET)
```

```bash
node scripts/sync-version.mjs      # propagates CHANGELOG.md's top version to all six files
node scripts/check-version.mjs     # fails loudly if any of them drift — this is what CI runs
```

## 📝 Changelog Management

`CHANGELOG.md` holds `[Unreleased]` plus the most recent releases; everything older lives in `CHANGELOG_ARCHIVE.md`, split out verbatim (nothing summarized or deleted) so the main file stays short and readable.

```bash
node scripts/archive-changelog.mjs           # move everything but the 2 newest releases into the archive
node scripts/archive-changelog.mjs --keep 3  # keep more/fewer recent releases in CHANGELOG.md
```

This is a manual step you run after cutting a release — it isn't wired into CI. `scripts/check-version.mjs` and `release.yml`'s version detection only ever read `CHANGELOG.md`'s *top* entry, which archiving never removes, so it never affects a release build.

---

## 🛠️ Development Scripts

| Script | Purpose |
|---|---|
| `setup.sh` / `setup.ps1` | First-time prerequisite install + local data directory setup (Linux full / Windows dev-only) |
| `start-all.sh` / `start-all.ps1` | Dev-only: start backend + frontend together, waiting for readiness at each step. Production on both platforms uses the Tauri shell (`process.rs`) instead |
| `build.sh` | Fail-fast full build/validation across every layer, ending with the native/Assembly and C# test suites |
| `Engine/Cpp/build.sh` | Standalone native-engine build used by `build.sh` |
| `clean.sh` | Strip generated build artifacts (`node_modules`, `dist`, `bin`/`obj`, caches) before archiving or sharing the repo — never removes source, `.git`, or config |
| `scripts/sync-version.mjs` | Propagate `CHANGELOG.md`'s top version to all six version-bearing files |
| `scripts/check-version.mjs` | Verify all six version-bearing files agree (run by CI) |
| `scripts/archive-changelog.mjs` | Move old `CHANGELOG.md` entries into `CHANGELOG_ARCHIVE.md` |

---

## 🧪 Tests

Nothing needs Python or a scripting runtime — only the toolchains you already use to build the app.

| Suite | What it covers | Run it |
|---|---|---|
| **Native + Assembly** (`Engine/Cpp/tests/`, ctest) | Every SSE2/AVX2 kernel against a C++ reference at lengths 0–4099 with misaligned pointers; NaN-skipping valid stats (`s_valid`); CPUID/OS feature consistency; topology, storage and fan enumeration; argument validation; the SMBIOS memory parser (Type 16/17: DDR3/4/5 mapping, capacities, empty slots, ranks, speeds, ECC, truncated/corrupt tables) and Windows `RawSMBIOSData` header handling | `cmake -S Engine/Cpp -B Engine/Cpp/build-tests -DBUILD_NATIVE_TESTS=ON && cmake --build Engine/Cpp/build-tests --config Release && ctest --test-dir Engine/Cpp/build-tests -C Release --output-on-failure` |
| **C#** (`backend/SystemMonitor.Tests`) | Analytics maths and JSON shape, torn/malformed snapshot lines, empty history, a full 86,400-row day, cancellation, the bounded "all time" query, and managed native wrappers (`TryStats`, `TryStatsValid`, `TrySlope`, `TryFindRuns`, `TryCollectGe`, `TryParseSnapshots`) against plain C# reference implementations | `SYSTEMINFO_NATIVE_DIR=Engine/Cpp/build-tests dotnet run --project backend/SystemMonitor.Tests` |
| **Frontend** (`frontend/tests`, `npm test`) | View-models, appearance system (`appearance.ts`), formatting, sensors, drive tile, process grouping and totals, overview verdict, interface ranking, startup-behaviour parsing, updater flow, persisted cache (139 tests across 43 suites) | `cd frontend && npm test` |
| **Process supervisor and shell logic** (`frontend/src-tauri/supervisor-tests`) | Settings and the fresh-install-vs-update decision, autostart entry formatting, and the one-instance handshake on real sockets; starting services concurrently, `status()` never blocking during startup (the original window-freeze bug), a crashed child reported immediately, a busy port not mistaken for a healthy service, stale-process cleanup, cancellation, no leaked children | `cd frontend/src-tauri/supervisor-tests && cargo test` |

CI runs the native, C#, Rust and frontend suites through the reusable `tests.yml` workflow (Linux, plus Windows/MSVC for the native and C# suites) on every pull request and branch push, and `release.yml` will not build an installer until it passes. `./build.sh` runs the native and C# suites locally.

---

## 🌍 Platform-Specific Behavior & Limitations

- **Both platforms** ship as native Tauri desktop apps (Windows: NSIS installer; Linux: AppImage/`.deb`) — no browser tab, no manual `localhost` step, no `sudo`, on either platform.
- **GPU:** Windows reports every detected adapter via `Win32_VideoController` with live per-engine utilization; Linux's GPU path goes through the native engine's `get_gpu_vendor()`/`get_amd_gpu_usage_percent()` (AMD sysfs), a narrower path than the Windows one.
- **Battery:** implemented on both platforms; the Windows IOCTL path and DXGI-linked GPU code have **not been hardware-verified** — no Windows/`dotnet` toolchain was available in the environment that most recently wrote/extended them. Windows native cross-compilation (via `mingw-w64`) was verified in isolation, but not the same as a Windows-hosted build.
- **Windows CPU temperature:** read through LibreHardwareMonitor and only when the app runs as administrator; when no sensor value is available the CPU and Overlay tabs show "Unavailable" and say why (not elevated / driver missing / no sensor). It has **not been run on a real Windows PC** yet — check it on an Intel Core i7-12700H and an AMD machine. Linux reads `coretemp`/`k10temp` from sysfs and is unchanged.
- **Windows integrated GPU temperature (2.6.6):** read through LibreHardwareMonitor for Intel and AMD integrated GPUs only, and only where the native engine has no value. It is covered by fixture tests (pairing, never-replace, no-value reasons, gating) and compiles against the real library, but it has **not been run on a real Windows PC** yet — check an Intel integrated GPU, an AMD APU, and a laptop with an integrated plus a dedicated GPU (the dedicated GPU's temperature must look exactly as before). It runs in its own library instance that is opened once and closed only at shutdown; see `AGENT.md` before changing that.
- **Storage health:** disk capacity/usage only — full SMART health needs root and is not implemented on either platform.
- **Testing:** the native/Assembly layer, the C# analytics and native wrappers, and the Rust process supervisor have automated tests (see [Tests](#-tests)). Nothing exercises an installed build automatically, and the Windows installer page, the tray and start-at-sign-in have not been run on real hardware (see [`PROJECT_STATUS.md`](./PROJECT_STATUS.md)).

See [`PROJECT_STATUS.md`](./PROJECT_STATUS.md) for the full, itemized list of what has and hasn't been hardware-verified.

---

## 📄 License

System Info is released under the **[MIT License](./LICENSE)** — Copyright (c) 2026 Vipul Sharma. Third-party components keep their own licenses; see [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md) for the full list (including PawnIO, which is GPL-2.0-or-later with an exception, and LibreHardwareMonitorLib, MPL-2.0).

---

<div align="center">

For detailed engineering history, verification status, and remaining work, see **[`PROJECT_STATUS.md`](./PROJECT_STATUS.md)**.
For a fast-load technical summary meant for AI coding agents (stack, structure, endpoints, known traps, behavioral contracts), see **[`AGENT.md`](./AGENT.md)**.

</div>
