<div align="center">

# 📋 System Info — Engineering Status

**17 phases tracked · 14 fully done · 2 split by platform · 1 continuous ("maintenance & extensibility") · 1 discipline: prove every layer before building the next one**

`Linux Mint (primary dev)` · `Windows (Tauri desktop target)` · `.NET 10` · `React 19 + TypeScript` · `C++17` · `x86-64 Assembly` · `Rust (Tauri 2)` · `Local JSON Lines`

</div>

---

## 📑 Contents

1. [Current Architecture](#-current-architecture)
2. [Backend Status](#-backend-status)
3. [Frontend Status](#-frontend-status)
4. [Windows Desktop Integration](#-windows-desktop-integration)
5. [Hardware, GPU & Battery Monitoring](#-hardware-gpu--battery-monitoring)
6. [Storage](#-storage)
7. [API Surface](#-api-surface)
8. [Speed Test](#-speed-test)
9. [Languages Used](#-languages-used)
10. [Build & Packaging](#-build--packaging)
11. [Release Pipeline](#-release-pipeline)
12. [Version & Changelog Management](#-version--changelog-management)
13. [Testing / Validation](#-testing--validation)
14. [Known Limitations](#-known-limitations)
15. [Phase Log](#-phase-log)
16. [Performance Metrics](#-performance-metrics)
17. [Remaining Work](#-remaining-work)

---

## 🏗️ Current Architecture

```mermaid
flowchart TB
    subgraph Windows["Windows — current"]
        TW[Tauri 2 Desktop Shell] --> FEW[React Frontend]
    end
    subgraph Linux["Linux — current"]
        TL[Tauri 2 Desktop Shell] --> FEL[React Frontend]
    end
    FEW -- HTTP/JSON --> API[.NET 10 Web API]
    FEL -- HTTP/JSON --> API
    API --> PROV{ISystemInfoProvider}
    PROV -->|Windows| WINP["WMI (Win32_ComputerSystem/BIOS/OS/VideoController)\nPerformanceCounter incl. GPU Engine\nBattery IOCTL"]
    PROV -->|Linux| LINP["/proc, /sys, DMI sysfs, /etc/os-release"]
    API -- P/Invoke --> CPP[C++ Native Engine] --> ASM[x86-64 Assembly]
    API --> AN[AnalyticsService in-process]
    API -- appends --> STORE[(Local JSONL files)]
    AN -- reads --> STORE
```

This is the sixth architectural shape the project has taken (see [Historical Architecture](#-historical-architecture) for the earlier five). Shape 4 brought the Tauri native-window model to Windows only; Shape 5 brought Linux onto the same model — the `.deb`/AppImage install and run the Tauri shell directly (no `sudo`, no browser tab, no manual `localhost:5173`), replacing the `start-all.sh`-in-a-terminal production path. Shape 6 (2.3.0) removed the last non-.NET service: analytics now runs inside the backend, so the app starts exactly one child process (the full reasoning is in [Why Analytics Moved from Python to C#](#-why-analytics-moved-from-python-to-c)). `process.rs`, `commands.rs`, and the rest of the Rust shell were already fully cross-platform going into this pass (Windows-only bits like `win32job` were already `cfg(windows)`-gated) — what changed was the Linux CI job (`build-linux` in `release.yml`, previously a hand-rolled `dpkg-deb`/`appimagetool` script wrapping `start-all.sh`) and `tauri.conf.json`'s bundle targets/icons, not the shell's own logic.

---

## ⚙️ Backend Status

`backend/SystemMonitor.Api` — ASP.NET Core Minimal API, .NET 10.

| Component | Status | Notes |
|---|:-:|---|
| `ISystemInfoProvider` (Linux/Windows dispatch) | ✅ | Selected at startup via `OperatingSystem.IsWindows()`/`IsLinux()`; throws `PlatformNotSupportedException` on anything else |
| `SystemMonitorBackgroundService` | ✅ | Hosted service; samples CPU/network continuously after a 3s startup delay, caches in memory, appends each sample to the snapshot store. Sampling failures are logged once per distinct error and retried after a back-off (previously swallowed silently) |
| `SystemSnapshotService` (2.3.0) | ✅ | Builds `/api/system/all`: each subsystem runs off the request thread with its own 5 s timeout; a section still running from an earlier request is awaited rather than started again; concurrent requests share one scan and a result under 750 ms old is reused; a failed section is named in an additive `unavailable` array instead of failing the response; RAM falls back to the last good reading, or 503 if there has never been one |
| `AnalyticsService` (2.3.0) | ✅ | In-process stats/trend/bottleneck analysis over the JSONL history; same routes and JSON shape the Python service had; 5 s result cache; "all time" queries clamp to the oldest day on disk |
| `ISnapshotStore` / `LocalJsonSnapshotStore` | ✅ | Append-only `data/snapshots/{yyyy}/{MM}/{dd}.jsonl`; malformed lines are skipped with a logged warning, not thrown |
| `AppDataPath` | ✅ | Resolves the writable data directory: `SYSTEM_INFO_DATA_DIR` override → `./data` in `Development` → `%LOCALAPPDATA%\SystemInfo\data` (Windows) / `~/.local/share/SystemInfo/data` (Linux) |
| `GetSystemIdentity()` (both providers) | ✅ | Windows: `Win32_ComputerSystem`/`Win32_BIOS`/`Win32_OperatingSystem`, each query independently null-safe. Linux: DMI sysfs + `/etc/os-release` + `/proc/uptime` |
| `GetGpus()` (Windows) | ✅ | `Win32_VideoController` for every adapter + `GPU Engine` perf-counter sampling (200ms settle), engines attributed to adapters by `_phys_N_` instance-name parsing on multi-GPU systems |
| `GetGpus()` (Linux) | ⬜ | Returns empty — Linux GPU detection lives in the native engine's `/api/native/gpu` path instead, not yet unified into this interface |
| Native P/Invoke bridge (`Native/NativeInterop.cs`, `NativeKernels.cs`) | ✅ | Calls into `libsystemmonitor_native.so`/`.dll`; `NativeKernels`/`NativeHardware` are safe span-based wrappers with plain C# reference implementations; 64-bit quantities stay `long` across the boundary |
| Linux disk/battery providers (2.3.0) | ✅ | Disks: only real block-device volumes (RAM/loop/squashfs/bind mounts excluded; filesystem type from `/proc/mounts`). Battery: every field optional — a missing sysfs attribute is `null`, not an exception and not a 0 |
| Windows disk provider (2.3.0) | ✅ (not run on Windows) | Only fixed/removable drives, checked *before* `IsReady`, which can block for tens of seconds on a dead network share |
| Physical core count | ✅ | Native topology first (`GetLogicalProcessorInformationEx` / sysfs), WMI or `/proc/cpuinfo` as fallback |
| CORS | ✅ | `http://localhost:5173` (Vite dev), `http://tauri.localhost` (Tauri 2 WebView2), `tauri://localhost` (non-Windows Tauri targets) |
| `GET /health` | ✅ | Dependency-free readiness probe for the Tauri process manager; deliberately outside `/api/system` |
| Static frontend hosting | ✅ | `UseStaticFiles` + `MapFallbackToFile("index.html")` against `wwwroot`, only when it exists (skipped in dev, where Vite serves the frontend separately) |

---

## 🎨 Frontend Status

`frontend/src` — React 19, TypeScript, Vite 8.

| Component | Status | Notes |
|---|:-:|---|
| Twelve dashboard sections (`components/views/`) | ✅ | Overview, Analytics, Processes, CPU, RAM, GPU, Overlay, Storage, Network, Battery, System, Updates — routed from `App.tsx` via `lib/sections.ts`. Overview, Network and Processes were redesigned in 2.7.3 (view-model tests + production build; not yet seen on screen) |
| Overlay Drives tile (2.7.3) | ✅ built · ❌ not seen on real hardware | SSD/NVMe/HDD temperatures from `/api/system/sensors`, with each sensor and the drive's own limits; same readings as the Storage page, no backend change |
| Background/startup preference UI (2.7.3) | ✅ built · ✅ confirmed on a real Windows PC 2026-10-18 · ❌ not run on a Linux desktop | `BehaviorPanel` (System page), `FirstRunDialog` (first launch of a fresh installation), `useStartupBehavior`; talks only to the shell commands below |
| Shared design-system primitives (`components/common/Primitives.tsx`) | ✅ | One spacing scale, one type scale, one card shape, one responsive grid, including a reused `Unavailable` component for any unsupported metric |
| Connection indicator | ✅ | `Live` → `Reconnecting` → `Offline`, driven by `useSystemMetrics` |
| Analytics time-range selector (1h/6h/24h/7d) | ✅ | Backed by `/api/analytics/*`'s `minutes`/`window` query params |
| `apiConfig.ts` centralized API base resolution | ✅ | Covers Vite dev server, Tauri desktop, and the legacy browser-hosted launcher, replacing three duplicated `API_BASE` constants |
| `ServiceControls.tsx` (Start/Stop/Exit) | ✅ | Only rendered inside the Tauri shell (`lib/tauri.ts` detects the runtime) |
| Empty-history / analytics-down states | ✅ | `TrendSummary`/`StatsSummary`/`BottleneckTimeline` treat every analytics field as optional, avoiding the fresh-install white-screen bug fixed in `2.1.0` |
| `useSystemInfo` bounded startup retry | ✅ | 300ms/600ms/1s/1.5s/2s backoff before surfacing a real error, with a manual Retry action — fixes the System tab getting permanently stuck on "Failed to fetch" after a normal cold start |
| `useSystemGpu` | ✅ | Polls `/api/system/gpu` on its own interval, independent of the CPU/RAM cycle, with its own scoped error state so a GPU read failure never blanks the rest of the System tab |
| GPU panel(s), System tab | ✅ | Renders one panel per detected adapter; active engines listed individually rather than summed |

---

## 🪟 Windows Desktop Integration

| Component | Status | Notes |
|---|:-:|---|
| `frontend/src-tauri/` (Tauri 2 shell) | ✅ | Native window (`tauri.conf.json`: 1280×820, resizable, min 980×650) |
| `supervisor.rs` + `process.rs` service lifecycle | ✅ | `supervisor.rs` is Tauri-free (spawn, readiness, exit detection, stale-process cleanup, cancellation) and unit-tested; `process.rs` resolves the packaged backend from the resource directory and builds the command. Spawns the backend (`:5132`), polls `/health` every 100 ms (45 s upper bound only), reports a crashed child immediately, refuses to treat a foreign process on the port as the backend, reaps a stale backend from an uncleanly terminated run (Linux, verified via `/proc/<pid>/exe`). `get_service_status` is lock-free; start/stop run off the UI thread; stage timings go to `logs/startup.log` |
| Windows Job Object orphan hardening | ✅ (Windows only) | The child gets its own Job with `KILL_ON_JOB_CLOSE`, so the backend dies with the app even on a crash |
| `commands.rs` | ✅ | The *entire* frontend-facing shell surface: `start_services`, `stop_services`, `get_service_status`, `exit_app`, the updater helpers (`prepare_for_update`, `log_update_event`, `diagnose_update_check`) and, since 2.7.3, `get_startup_behavior`, `set_startup_behavior`, `begin_restart`; no `tauri-plugin-shell`, no generic command-execution capability |
| Background / startup behaviour (2.7.3) | ✅ compiles, std-only parts tested · ✅ confirmed on a real Windows PC 2026-10-18 · ❌ not run on a Linux desktop | `shell.rs` (tray, hide-on-close only with a working tray, quit), `settings.rs` (`settings.json`, fresh install vs. update decided from what is on disk), `autostart.rs` (Windows scheduled task, Run-key fallback; XDG autostart entry), `instance.rs` (one instance per user, loopback handshake that survives the app's own restart) |
| Windows installer page (2.7.3) | ✅ compiles with `makensis` in the template's include order · ✅ confirmed on a real Windows PC 2026-10-18 | `installer-hooks.nsh`: first page of a fresh install only; skipped for `/UPDATE`, `/P`, silent installs, an existing install or an existing `settings.json`; writes `settings.json` only |
| Administrator launch (UAC) | ✅ implemented (2.6.3) · ✅ confirmed on a real Windows PC 2026-10-18 | Release builds embed a `requireAdministrator` manifest via `build.rs` (`windows-app-manifest.xml`); children inherit the token, so one prompt per launch. `tauri dev` is deliberately not elevated. Observed working on a real Windows PC 2026-10-18 |
| `CREATE_NO_WINDOW` on spawned children | ✅ | The backend no longer opens a visible console window on Windows (fixed in `2.1.1`) |
| Readiness polling | ✅ | A single bounded loopback `GET /health` with `std::net` — no HTTP client crate (`ureq` was removed in 2.3.0) |

---

## 🔋 Hardware, GPU & Battery Monitoring

**GPU — two independent detection paths exist:**

| Path | Platform | Route | What it returns |
|---|---|---|---|
| `ISystemInfoProvider.GetGpus()` | Windows | `GET /api/system/gpu` | Every adapter via `Win32_VideoController` (name, video processor, adapter memory, driver version/date, status, resolution, refresh rate) + live per-engine utilization from the `GPU Engine` performance-counter category |
| Native engine `get_gpu_vendor()` / `get_amd_gpu_usage_percent()` | Linux (primarily) | `GET /api/native/gpu` | Vendor detection via `/sys/class/drm` (dynamic scan, not hardcoded `card0`) and AMD usage via sysfs |

**Since 2.4.5** the GPU page uses a third, newer pipeline (`GpuService`, `/api/system/gpus/*`) that covers both platforms and any number of adapters; the two paths below remain for the System tab and the native endpoint. These have not yet been unified — the Windows path is the newer, more structured one; the native-engine path predates it and remains Linux's only GPU source.

**Battery:**

| Platform | Source | Status |
|---|---|---|
| Linux | Dynamic `BAT*` sysfs discovery, unit auto-detection (`CHARGE_*` vs `ENERGY_*`) | ✅ Verified live (52% charge, discharging, 13.9W, 77% health, on the reference dev machine) |
| Windows | `WindowsBatteryInterop.cs` — `IOCTL_BATTERY_QUERY_TAG`/`_INFORMATION`/`_STATUS` | ✅ Implemented, aggregated across multiple batteries — **not hardware-tested on real Windows hardware** |

**CPU topology, storage and fans (2.3.0):** native `si_get_cpu_topology` (physical/logical cores and packages; unknown is `-1`, never a guess), `si_get_storage_volume` (real block volumes, 64-bit sizes), `si_get_fan` (enumerates tachometers; Windows has no vendor-neutral fan API, so it honestly returns none). On the Linux development machine these matched `nproc`, `lscpu` and `df` exactly.

**Temperature & fan:** native engine, `/api/native/cputemp` and `/api/native/fan`. ACPI thermal-zone data is never presented as CPU/GPU temperature without a verified mapping; a missing fan sensor correctly reports `Unavailable`, not `0`.

---

## 📦 Storage

**Before → Why → Now**, in detail:

| | |
|---|---|
| **Before** | `SnapshotLogger.cs` wrote documents to **MongoDB Atlas**; the (then Python) analytics service queried Mongo directly; a `MONGO_URI` connection string (originally planned as PostgreSQL, switched mid-phase to an already-available Atlas cluster) had to be configured before analytics worked at all. |
| **Why it changed** | An external database added an account dependency and a network requirement to what is otherwise a fully local, offline-capable desktop application. |
| **Now** | `ISnapshotStore` / `LocalJsonSnapshotStore` — append-only `data/snapshots/{yyyy}/{MM}/{dd}.jsonl`, resolved by `AppDataPath.cs` (`./data` in dev, `%LOCALAPPDATA%\SystemInfo\data` on Windows, `~/.local/share/SystemInfo/data` on Linux). `AnalyticsService` reads the `.jsonl` files for the requested range directly (an "all time" query is clamped to the oldest day that has data); malformed lines are skipped and logged, not thrown. The reasoning behind the analytics side of this change is in [Why Analytics Moved from Python to C#](#-why-analytics-moved-from-python-to-c). |

No retention/TTL policy exists yet — `data/snapshots/` grows unbounded (documented trade-off, not a bug).

---

## 🔌 API Surface

| Group | Routes | Backing |
|---|---|---|
| Health | `GET /health` | Static, no dependencies |
| System (live) | `GET /api/system/{all,cpu,ram,disk,network,processes,battery}` | `ISystemInfoProvider` + `SystemMonitorBackgroundService` cache; `/all` goes through `SystemSnapshotService` (per-section timeouts, partial results, `unavailable` list) |
| System (static) | `GET /api/system/info`, `GET /api/system/gpu` | `ISystemInfoProvider.GetSystemIdentity()` / `.GetGpus()` |
| Analytics | `GET /api/analytics/{stats,trend,bottlenecks}` | Computed in-process by `AnalyticsService.cs` from the JSONL history (5 s cache); 503 only if the data directory is unreadable |
| Native diagnostics | `GET /api/native/{test,cpuinfo,cpufeatures,kernels,topology,storage,fans,memory-bandwidth,cpu,cputemp,gpu,battery,fan,benchmark,asmtest,simd-benchmark}` | P/Invoke into the C++/Assembly native engine |
| Speed test | `GET /api/speed-test` | Server-side Cloudflare-based measurement — **implemented, not currently called by the frontend** (see [Speed Test](#-speed-test)) |

---

## ⚡ Speed Test

`SpeedTestCard.tsx` / `useSpeedTest.ts` perform the download/upload/ping measurement **client-side**, directly against `https://speed.cloudflare.com`, bypassing the local backend entirely so results aren't skewed by a loopback hop. `backend/SystemMonitor.Api/Endpoints/SpeedTestEndpoints.cs` implements an equivalent server-side measurement (10 MB download / 5 MB upload against the same Cloudflare endpoints) at `GET /api/speed-test`, fully functional, but it is not currently wired into the frontend — both paths exist in the repository, only one is in active use.

---

## 💻 Languages Used

Application/source languages present in the repository, by area:

| Area | Languages |
|---|---|
| Frontend | TypeScript, JavaScript, CSS, HTML |
| Backend API | C# |
| Desktop shell (Tauri) | Rust |
| Native hardware engine | C++, x86-64 Assembly (NASM), CMake |
| Analytics | C# (in-process, `AnalyticsService`) |
| Automation / dev scripts | Bourne Shell, PowerShell |

---

## 🛠️ Build & Packaging

**Before:** a whole-repository Inno Setup installer (`SystemInfo.iss`) requiring a full development toolchain on the end-user machine → replaced by a self-contained `dotnet publish` plus a C# console launcher (`launcher/Program.cs`) that started the services and opened a browser tab → replaced again by the current Tauri 2 model.

**Now:** CI stages the backend build output into `frontend/src-tauri/resources/backend/` and runs `tauri build`, which produces the app and its installer in one step. Only the backend is staged — there is no analytics executable and no Python build step. The Inno Setup installer, the C# launcher, their documentation and the legacy Linux `AppRun`/desktop file were deleted in 2.3.0 after confirming nothing referenced them. `setup.*` and `start-all.*` remain as developer-only tooling and their headers now say so.

---

## 🚀 Release Pipeline

`.github/workflows/release.yml`, five jobs (the `tests` job is the reusable `tests.yml`, which also runs on its own for every pull request and non-`main` push):

```
push to main (with a new top CHANGELOG.md entry)
        │
        ▼
   ┌─────────┐
   │ version │  parses CHANGELOG.md's top "## [x.y.z]" entry,
   └────┬────┘  checks whether that tag already exists
        │
   ┌────┴────┐
   ▼         │
┌───────┐    │  tests.yml: ctest (Linux + Windows/MSVC),
│ tests │    │  C# tests, Rust supervisor tests
└───┬───┘    │
    └────┬───┘
   ┌─────┴────────────────┐
   ▼                       ▼
┌───────────────┐   ┌───────────────┐
│ build-windows │   │  build-linux  │
│ native → .NET │   │ native → .NET │
│ → frontend →  │   │ → frontend →  │
│ tauri build   │   │ tauri build   │
│ (NSIS)        │   │ (deb/AppImage)│
└───────┬───────┘   └───────┬───────┘
        └──────────┬────────┘
                    ▼
              ┌───────────┐
              │  release  │  extracts that version's section from
              └───────────┘  CHANGELOG.md, publishes GitHub Release
```

Both build jobs follow the same shape: native engine → self-contained backend publish → frontend build → stage the backend as a Tauri resource → `tauri build`, and neither starts until `tests` has passed (native/Assembly ctest on Linux and Windows/MSVC, the C# suite, the Rust supervisor suite). The AppImage's bundle-type stamp is applied with a short Node script (Node is already installed in that job), so no scripting runtime beyond Node is needed anywhere in CI. Both validate the staged resources are present and non-empty, and that `tauri.conf.json` doesn't leak the runner's absolute checkout path, before uploading their installer artifact(s). The `release` job's release-notes extraction (`awk` against `## [$VERSION]`) requires that version's section to still be present in `CHANGELOG.md` — i.e. release before archiving it with `scripts/archive-changelog.mjs`, not after.

---

## 🔢 Version & Changelog Management

**Version sync:** `scripts/sync-version.mjs` propagates `CHANGELOG.md`'s top version to `frontend/package.json`, `frontend/src-tauri/tauri.conf.json`, `frontend/src-tauri/Cargo.toml` and `Directory.Build.props` (and, since 2.7.3, the app's own entries in `frontend/package-lock.json` and `frontend/src-tauri/Cargo.lock`). `scripts/check-version.mjs` fails loudly if any of them drift — this is what CI runs, and it currently passes clean at `2.7.3` across all six files. (It was five files until the Inno Setup script was deleted.)

**Changelog archiving (new this pass):** `scripts/archive-changelog.mjs` keeps `CHANGELOG.md` to `[Unreleased]` + the 2 most recent releases; everything older is moved, verbatim and newest-first, into `CHANGELOG_ARCHIVE.md`. Run manually after cutting a release — not wired into CI. Verified not to interfere with `check-version.mjs` or `release.yml`'s version detection, since both only ever read `CHANGELOG.md`'s top entry, which this script never removes.

---

## ✅ Testing / Validation

- Native cross-compilation for Windows — verified in isolation using `mingw-w64`/`nasm` in a Linux sandbox, producing a real PE32+ DLL exporting all expected functions; this is not the same as a Windows-hosted build or runtime test
- Windows installer / runtime behavior — verified for the pre-Tauri (`1.0.4`) packaging model; **not yet independently re-verified for the current Tauri-based packaging**
- Linux `.deb`/AppImage packaging via `tauri build` (this pass) — reviewed against the Windows job it mirrors and against Tauri's own documented Linux build prerequisites (`libwebkit2gtk-4.1-dev` etc.), and the Rust shell's Linux code paths (`process.rs`'s `cfg(not(windows))` branches, `data_root()`, executable-name resolution) were already exercised by `tauri dev` reasoning; **the actual `release.yml` `build-linux` job has not been run on real GitHub Actions infrastructure, and the resulting `.deb`/`.AppImage` have not been installed/launched on a real Linux machine**
- Windows battery IOCTL code, DXGI-linked GPU code, and the new `Win32_VideoController`/`GPU Engine` GPU support — implemented, **not run on real Windows hardware**
- Dashboard UI — verified at 1280×720, 1366×768, 1920×1080, and 2560×1440, in both light and dark themes, with no horizontal overflow at any size; navigation confirmed to cause zero additional API requests across 14 tab switches (pre-GPU-panel baseline)
- `useSystemInfo`'s bounded retry and the frontend TypeScript for the GPU/System-Identity work — `tsc -b` and `oxlint` both clean; **not build-verified on the .NET side** (no `dotnet`/Windows toolchain available in the environment that wrote it)
- **Automated tests (2.3.0):** native/Assembly ctest (every SSE2/AVX2 kernel vs a C++ reference at lengths 0–4099 with misaligned pointers, `memcpy` guard bytes, topology/storage/fan sanity, argument validation, the SIMD zero-iteration regression); 458 C# checks (analytics maths and JSON shape, torn lines, empty history, a full 86,400-row day, cancellation, managed native wrappers vs C# references); 6 Rust supervisor tests against a std-only fake service. All three run in CI (`tests.yml`) and gate releases. Each new Assembly kernel was mutation-tested — a deliberately broken kernel made the self-test fail.
- **Run for real, on Linux, in the authoring environment:** the native tests natively and as a Windows x64 build under Wine; the C# suite on .NET 8; the actual backend started and every new/changed endpoint exercised (ready in about 1.2 s on a JIT development build); `tsc -b` clean.
- **Verified on a real Windows PC (owner-reported, 2026-10-18):** the in-app update works; CPU and GPU show real data with temperatures and usage; SSD/HDD temperatures, RAM and battery all work; sensors the hardware does not expose are shown as unavailable rather than invented. This was a manual check, not a scripted one, and covers one machine (Intel i7-12700H laptop with Intel Iris Xe).
- **Still not run anywhere real:** an installed `.deb`/AppImage build; `tauri build`; the Windows native tests on MSVC (the Windows-only C# now runs on a real PC, see above); before/after startup timings

---

## 🔄 In-App Updates (added 2.2.0)

Implemented: automatic check at startup + every 6 h, manual check, Updates tab (installed vs new release notes, progress, optional auto-install), clean stop → install → relaunch sequence with service recovery on failure, minisign-signed installers, `latest.json` generated in `release.yml`'s `release` job and verified after publish, AppImage bundle-type stamping, release preflight for key/secret. See README "In-App Updates" for one-time key setup.

**Verified on a real Windows PC (2026-10-18): the in-app update works.** Not yet verified: the same cycle on Linux against a real Release (signing + signature verification were verified locally with a throwaway key; Rust compiles; frontend builds).

## ⚠️ Known Limitations

- **Windows CPU temperature (2.6.3): confirmed working on a real Intel i7-12700H PC (2026-10-18); an AMD machine and the non-elevated case are still untested.** It comes from LibreHardwareMonitorLib and needs administrator rights plus, as far as I know for the pinned 0.9.6 library, the PawnIO driver; the app now says which is missing, but that driver requirement has not been confirmed against the library on a real PC. Check on an Intel Core i7-12700H and an AMD machine, elevated and not.
- The Windows `EfficiencyClass` field used in `Engine/Cpp/platform/windows/cpu.cpp` needs a current Windows SDK (MSVC, as CI uses); older MinGW headers do not have it, so a MinGW cross-build of the repo as-is fails at that line.
- Windows battery, DXGI-based GPU reads and the `Win32_VideoController`/`GPU Engine` GPU code were confirmed working on one real Windows PC (2026-10-18). Other hardware (AMD, NVIDIA, dual-GPU laptops) is still untested.
- AMD GPU usage (native engine, Linux) is written but unverified on real hardware; fan RPM is correctly reported unavailable on hardware without an exposed sensor.
- GPU detection is split across two unreconciled paths — the structured Windows `ISystemInfoProvider.GetGpus()` path and the older native-engine `/api/native/gpu` path (Linux's only GPU source). These have not been unified into one interface.
- Multi-GPU engine-to-adapter attribution on Windows relies on parsing the `_phys_N_` segment of the performance counter's instance name — unverified against a real dual-GPU (integrated + discrete) Windows laptop.
- Cycle count is not guaranteed on any platform — some firmware reports `0` rather than a real count; the UI notes this explicitly rather than treating it as fact.
- Linux desktop packaging now goes through the same Tauri pipeline as Windows (`tauri build` producing `.deb`/`.AppImage`) — implemented and reviewed, but not yet run against real GitHub Actions infrastructure or a real Linux machine (see Testing/Validation).
- Battery trend analysis was part of the old Python scripts but never reachable from the dashboard or the HTTP API, so it was **not** ported when analytics moved to C#. If wanted, it is a small addition to `AnalyticsService`.
- Analytics over multi-day windows reads every snapshot line on a cache miss. One day (86,400 rows) took roughly 0.65–1.1 s cold in testing; a 7-day window is extrapolated, not measured, and is probably several seconds. A cached repeat is instant (5 s TTL). Down-sampling or rolling pre-aggregates would fix it if it matters.
- `SpeedTestEndpoints.cs`'s server-side `/api/speed-test` is fully implemented but not called by the frontend, which measures client-side instead — dead-but-functional code, not a bug, but worth reconciling one way or the other.
- Local snapshot storage has no retention/TTL policy — `data/snapshots/` grows unbounded, a known trade-off.
- Full SMART storage health needs root and isn't implemented; only basic disk capacity/usage is read today.
- No automated test runs an *installed* build (the frontend does have a `node --test` suite, run by CI). `docs/` and `database/` are empty placeholder directories.

---

## 🗂️ Phase Log

| # | Phase | Layer | Status | Summary |
|:-:|---|---|:-:|---|
| 1 | Environment Setup | Tooling | ✅ Done | Toolchains verified across all languages before any application code |
| 2 | Basic Application | React + .NET | ✅ Done | React↔.NET pipeline proven with a throwaway weather-forecast round trip |
| 3 | System Monitoring | C# / Linux kernel | ✅ Done | Real metrics from `/proc/stat`, `/proc/meminfo`, `DriveInfo`, `/proc/net/dev`, `/proc/[pid]/status`. Bug found & fixed: an `Infinity`/JSON crash on virtual filesystem disk mounts, resolved with a `TotalSize > 0` filter |
| 4 | Native C++ Engine | C++ / P/Invoke | ✅ Done | CMake-built shared library, real P/Invoke bridge, cross-checked CPU usage 87.2% (C++) vs 69.2% (C#) — attributed to sampling-timing difference, not a bug |
| 5 | Hardware Monitoring | C++ / sysfs | ✅ Done | CPU temp confirmed at 72°C; GPU found via dynamic `/sys/class/drm` scan (not hardcoded `card0`); AMD path written but unverified; fan RPM correctly reports unavailable. Established the "unavailable, not fabricated" convention used throughout the rest of the project |
| 6 | Assembly | NASM x86-64 | ✅ Done | Scalar CPU benchmark (~240–300M ops/sec); SIMD (SSE2) measured at 3.94–3.95× speedup, within ~1.5% of the 4.0× theoretical ceiling |
| — | Cross-Platform Refactor | C# + C++ | ✅ Done | `ISystemInfoProvider` with Linux/Windows implementations, auto-selected via `OperatingSystem.Is*()`; `Program.cs` shrank from ~330 to ~40 lines |
| — | Optimization Pass | C# | ✅ Done | Background caching (CPU 200ms→21ms, network 500ms→28ms), consolidated polling (5 requests→1), parallelized process listing (947ms→661ms) |
| 7 | Analytics (Python → C#) | Python / FastAPI → C# | ✅ Done — moved in-process in 2.3.0 | **Original (Python):** `SnapshotLogger.cs` → `analyze_snapshots.py`/`trend_analysis.py`/`bottleneck_detection.py` → `analytics_service.py` + `AnalyticsEndpoints.cs` proxy with graceful 503. A 3s startup warm-up delay fixed a false-100%-CPU reading traced to .NET's own JIT/Kestrel startup load, not a measurement bug. **Later:** the service switched from MongoDB to local JSONL files, then was ported into the backend as `AnalyticsService` and the Python removed entirely — see [Why Analytics Moved from Python to C#](#-why-analytics-moved-from-python-to-c) |
| 8 | Historical Storage | MongoDB Atlas → Local JSON Lines | ✅ Done | Originally MongoDB Atlas (727+ documents verified; one mixed-timestamp-type bug found and fixed defensively), later fully replaced with local JSONL files — no database, no `MONGO_URI`, no external service |
| 9 | Battery Health | C++ / sysfs / Win32 / React | ✅ Linux · ⚠️ Windows | Linux: dynamic `BAT*` discovery (this hardware reports `BAT1`, not `BAT0`), unit auto-detection (`CHARGE_*` vs `ENERGY_*`), consolidated JSON bridge, verified live (52% charge, discharging, 13.9W, 77% health). Windows: real IOCTL-based reads implemented, not hardware-tested |
| 10 | Advanced Dashboard UI | React | ✅ Done | Full redesign (not a restyle) around shared `Primitives.tsx`; seven sections; analytics range selector; trend/bottleneck visualization; live-freshness indicator; verified across 4 resolutions and both themes with zero extra fetches on navigation |
| 11 | Desktop Packaging (Tauri) | Rust / Tauri 2 | ✅ Windows · ✅ Linux | Native window, managed service lifecycle with Windows Job Object hardening (Linux: kill + pid-file reaper since 2.3.0), Start/Stop/Exit controls, single-source version propagation. Replaces the C# launcher + Inno Setup path on Windows and the `start-all.sh`-in-a-terminal path on Linux; the Rust shell itself needed no changes for Linux — only `release.yml`'s `build-linux` job and `tauri.conf.json`'s bundle config did. Not yet run on real CI or real Linux hardware |
| 12 | GPU & Extended System Identity | C# / WMI | ✅ Windows · ⬜ Linux (`ISystemInfoProvider`) | `Win32_VideoController` + `GPU Engine` perf counters; `Win32_ComputerSystem`/`Win32_BIOS`/`Win32_OperatingSystem`. Fixed the System tab's permanent "Failed to fetch" via bounded retry. Not build-verified on Windows (no `dotnet` toolchain in the authoring environment) |
| 13 | Maintenance & Extensibility | Cross-cutting | 🔶 In Progress | `CHANGELOG.md`/`CHANGELOG_ARCHIVE.md` split shipped this pass. See [Remaining Work](#-remaining-work) for the rest |
| 14 | Linux Desktop Packaging (Tauri) | Rust / Tauri 2 / CI | ✅ Done (unverified on real CI/hardware) | Brought Linux onto the same Tauri packaging model as Windows. Root cause of the original bug reports: `build-linux` staged `start-all.sh` — a dev script assuming a writable `/opt/systeminfo/logs` and a system-wide `uvicorn` — into the `.deb`, which is what produced the `Permission denied` and `uvicorn: command not found` errors. `process.rs`/`commands.rs`/`lib.rs` needed no changes (already fully cross-platform); fixed `tauri.conf.json` (`targets` → `["nsis","deb","appimage"]`, added a generated Linux/macOS icon set via `tauri icon`, Linux bundle config) and rewrote `build-linux` to mirror `build-windows`: self-contained `linux-x64` backend publish, a frozen analytics binary (since removed — see the Python→C# section), staged as Tauri resources, then `tauri build`. Added Tauri's Linux build prerequisites (`libwebkit2gtk-4.1-dev` etc.) to the CI apt install step. `packaging/linux/AppRun` and `systeminfo.desktop` marked deprecated (Tauri generates its own) |
| 15 | Startup & Process Supervision | Rust / Tauri / .NET | ✅ Done (not run from a real installer) | Found the cause of the "installed app freezes after double-click" report in source: the supervisor held a lock across the readiness wait while the UI thread's status call needed the same lock. Rewrote it as a Tauri-free, tested supervisor: no lock held while waiting, immediate crash detection, busy-port detection, stale-process reaping, concurrent start of all services, off-UI-thread start/stop, `startup.log` with timings. Backend: `SystemSnapshotService` (per-subsystem isolation for `/api/system/all`), logged sampler failures, warm-up, ReadyToRun publish. Provider fixes (Linux disks/battery, Windows drive types, native-first core count) |
| 16 | Native & Assembly Expansion | C++ / NASM / C# | ✅ Done (Linux verified; Windows build verified under Wine; not on real Windows) | CPU feature detection with CPUID **and** XGETBV (so a CPU feature the OS has masked is never used); SSE2/AVX2 kernels for vector add, dot, int32 sum/min/max, memcpy and XOR checksum with scalar tails and runtime dispatch; `si_kernel_selftest` against C++ references with boundary lengths, misaligned pointers and guard bytes, mutation-tested; topology, storage and fan enumeration; memory-bandwidth benchmark; fixed the SIMD-loop hang for n < 4; exception-free native filesystem access; safe span-based C# wrappers with C# references |
| 17 | Python Retired | C# / CI / docs | ✅ Done (2.3.0) | Analytics ported to `AnalyticsService`; Python source, proxy, port 8001, PyInstaller/pip CI steps and Python handling in the dev scripts deleted; tests and CI stamping no longer use Python; releases gated on `tests.yml`. See [Why Analytics Moved from Python to C#](#-why-analytics-moved-from-python-to-c) |
| 18 | RAM Monitoring (2.4.0) | C++ / C# / React | ✅ Done (Linux verified; Windows native build verified under Wine; not on real Windows) | Runtime RAM (`RamDetails`, bytes, nullable unknowns) separated from physical memory (`MemoryHardwareSummary` + `MemoryModule[]`, SMBIOS Type 16/17) and memory health (EDAC). New RAM tab with per-section loading/partial/error states. Shared byte-buffer SMBIOS parser with a Linux file loader and a Windows `GetSystemFirmwareTable` loader; `smbios_parse_test` (195 checks) and `smbios_loader_test` (26 checks). Channel mode intentionally always "Unknown"; ECC enabled never guessed. |
| 19 | GPU page (2.4.5) | C# / React | ✅ Done (Linux unit-tested with a fake sysfs/NVML; not run on real GPUs or on Windows) | One card per adapter; `Services/Gpu/` collectors for Linux (DRM/sysfs) and Windows (WMI/DXGI/perf counters), NVIDIA via NVML, cached adapter list, `/api/system/gpus/hardware` + `/live` |
| 20 | Overlay tab + CPU detail + GPU counter fix (2.4.6) | C# / C++ / React | ✅ Done (Linux unit-tested; not run on Windows or real GPUs) | `/api/system/cpu/detail`, per-core grid, LUID-based GPU counter matching |

---

## 📊 Performance Metrics

| Metric | Value |
|---|---|
| CPU benchmark throughput (scalar) | ~240–300M ops/sec |
| SIMD speedup over scalar | 3.94–3.95× |
| CPU endpoint latency (cached) | 21ms (was ~200ms) |
| Network endpoint latency (cached) | 28ms (was ~500ms) |
| Process list latency (parallelized) | 661ms (was 947ms) |
| Analytics, one day of history (86,400 rows), cold | ~0.65–1.1 s in testing on the Linux dev machine; repeat requests within 5 s are served from cache |
| Backend ready (`/health`), Linux, JIT development build | ~1.2 s in one run; a ReadyToRun published build and the installed app on Windows have **not** been timed |
| Native kernel throughput (1M-element arrays, Linux dev machine, AVX2) | vector add ≈ 23 GB/s, dot ≈ 27 GB/s, int32 sum ≈ 24 GB/s (single run, cache-resident) |
| Frontend requests per poll cycle | 1 (`/api/system/all`), + 1 independent GPU poll (`/api/system/gpu`) on its own interval |
| Dashboard navigation extra fetches | 0 across 14 tab switches (pre-GPU-panel baseline; not re-measured since) |
| Languages in the pipeline | 6 (TypeScript, Rust for the Tauri shell, C#, C++, x86-64 Assembly, plus Shell/PowerShell automation) |
| Historical storage verified against | 727+ real snapshots (originally MongoDB Atlas; storage layer has since moved to local JSONL) |

---

## 📝 Remaining Work

- [x] Hardware-verify the Windows battery IOCTL path, DXGI GPU reads, and the new `Win32_VideoController`/`GPU Engine` GPU code on a real Windows machine — confirmed on one PC 2026-10-18
- [ ] Verify the AMD GPU sysfs path on real hardware
- [ ] Verify multi-GPU engine-to-adapter attribution (`_phys_N_` parsing) on a real dual-GPU Windows laptop
- [ ] Reconcile the two GPU detection paths (`ISystemInfoProvider.GetGpus()` vs. the native engine's `/api/native/gpu`) into one, and extend `GetGpus()` to Linux
- [x] ~~Port `trend_analysis.py` into the analytics service~~ — superseded: the Python analytics service was removed and its CPU/network analysis now lives in `AnalyticsService.cs` (battery trends were never part of the HTTP contract and are not ported).
- [x] Verify the Linux Tauri packaging end to end on a real Linux install — owner reports it works (2026-10-18). [ ] Still open: confirm the `release.yml` `build-linux` job itself on real GitHub Actions
- [x] Retention/TTL for `data/snapshots/`: decided against (history keeps growing by design; the System page shows its size and Reset data clears it). Only the battery history is limited to 7 days.
- [ ] Implement full SMART storage health (needs root)
- [ ] Test the GPU page and Overlay tab on real AMD, Intel and NVIDIA hardware, Linux and Windows (incl. a hybrid laptop while gaming) — Intel (Iris Xe, Windows) and NVIDIA (reported showing, 2026-10-18) done; AMD and a hybrid laptop under load still open
- [ ] Delete the unused root-level analytics components in `frontend/src/components/` (see the 2026-10-05 note)
- [x] Startup on an installed Windows build — owner reports it works (2026-10-18); no timing figures were recorded. [ ] Linux timings, and a numeric comparison against the pre-2.3.0 behaviour, are still open
- [x] Windows installer on a real PC: double-click launch, shutdown, restart, uninstall/reinstall, a stale backend left over from a crash — owner reports all working (2026-10-18)
- [x] The same on a real Linux machine — owner reports Linux works (2026-10-18); which of `.deb`/AppImage was used was not recorded
- [x] Exercise the Windows-only C# (WMI provider, drive-type filter) on a real Windows PC — confirmed 2026-10-18 (drives, RAM, battery, GPU, CPU all report)
- [ ] Run the native tests on real Windows/MSVC — CI does the compile, not a real-hardware run
- [x] Decide whether multi-day analytics needs down-sampling or pre-aggregation — measured a 7-day window (604,800 samples): peak 627 MB; fixed in 2.7.4 by loading into compact arrays (peak 193 MB, identical results), so down-sampling is not needed
- [x] Add frontend tests (`frontend/tests`, `npm test`, run by `tests.yml`)
- [ ] Add a CI job that launches an installed build
- [ ] Reconcile `/api/speed-test` (implemented, unused) with the frontend's client-side Cloudflare measurement — wire it in or remove it
- [ ] Independently re-verify the full Windows release pipeline (Rust setup, `tauri build`, NSIS output) end to end, beyond the migration's own review of the workflow file
- [x] Add a `LICENSE` file (MIT)

---

<div align="center">

See [`README.md`](./README.md) for the project overview and setup instructions.

</div>


---

## 2026-09-29 engineering audit (startup, backend, native, assembly)

*Chronological log. The "not verified" list in this first entry was written before a .NET SDK was available in the authoring environment; the follow-up entry below supersedes it.*

**Verified in this entry (Linux sandbox):** native library builds and cross-compiles to a Windows PE DLL (mingw); native `ctest` passes; Assembly kernels pass the reference self-test on both the SSE2 and AVX2 paths and the test was shown to fail when a bug is injected; supervisor integration tests (6) pass; `process.rs` type-checks against a stub of the Tauri APIs it uses.
**Not verified (no .NET SDK, no Tauri/WebKit toolchain, no Windows machine here):** C# changes, full `tauri build`, any installer, any real Windows execution (including the win64 Assembly ABI, which was assembled and linked but not run).

Root causes found in source: (1) `ServiceManager::start` held the backend mutex through the whole readiness wait while the UI's `get_service_status` (a sync command, i.e. UI thread) needed the same mutex — the window froze until the backend answered; (2) a child that crashed during startup was only noticed after the full 30 s timeout; (3) a stale process on the fixed port would satisfy the `/health` check for a service that never started; (4) analytics, a separate process, only started after the backend was ready although it did not depend on it (it was later removed entirely — see the Python→C# section); (5) Linux had no orphan protection after an uncleanly killed run; (6) `run_benchmark_loop_simd` hung forever for n < 4 (counter underflow).

Changed: supervisor/process split (see README), async commands, `ureq` dependency removed, log rotation + `startup.log` timings; `SystemSnapshotService` for `/api/system/all`; sampler failures logged instead of swallowed; provider warm-up at startup; ReadyToRun publish; HTTPS redirection removed; new CPU-feature detection and SSE2/AVX2 kernels with dispatch and self-test; removed dead pre-Tauri files; version sync reduced to 4 files.

Open: none of the above has run in a real installer yet (still true).


## 2026-09-29 follow-up: Python removed, native layer completed

- **Analytics is in-process C#.** (Reasoning: [Why Analytics Moved from Python to C#](#-why-analytics-moved-from-python-to-c).) `AnalyticsService.cs` reproduces the former Python maths (least-squares slope, sustained-run detection, episode classification) with the same JSON shape; `/api/analytics/*` routes are unchanged. Deleted: `analytics/`, the proxy, the `HttpClient`, port 8001, every PyInstaller/pip step in CI and all Python handling in the dev scripts. Tauri now supervises one process. Tested by `backend/SystemMonitor.Tests` (41 analytics checks incl. torn lines, empty history, 86,400-row day ~0.7-1.1 s cold).
- **Frontend contract change (logic only, no visual change):** `ServiceStatus` is `{ backend }`; the analytics field is gone.
- **Assembly:** added SSE2/AVX2 int32 min/max, memcpy and 64-bit XOR checksum next to add/dot/sum, behind CPUID+XGETBV dispatch. Self-test checks every kernel against a C++ reference at lengths 0..4099 with misaligned pointers and memcpy guard bytes; each kernel was mutation-tested.
- **Native C++:** `si_get_cpu_topology`, `si_get_storage_volume`, `si_get_fan`, `si_memory_bandwidth`; exception-free Linux filesystem access; argument guards. Linux values matched `nproc`/`lscpu`/`df`.
- **Providers:** Linux disks list only real block volumes (RAM mounts removed, filesystem type from /proc/mounts); Linux battery parser is tolerant of missing sysfs fields and no longer reports 0 for unknown capacities; Windows skips network/optical drives before `IsReady` (can block for tens of seconds on a dead share); both providers read physical cores from the native topology first.
- **CI:** new reusable `tests.yml` (Linux + Windows/MSVC) gates both build jobs.
- **Verified here:** native ctest (Linux native; Windows x64 build under Wine), 458 C#/native-wrapper checks on .NET 8, 6 supervisor tests, `tsc -b` clean, real backend executed on Linux and all endpoints exercised.
- **Not verified:** any installer; `tauri build`; the Windows-only C# (WMI provider, compiled only by CI); Windows native tests on real Windows/MSVC; measured before/after startup.
- **Follow-up to the follow-up:** the last real uses of Python were removed — the supervisor tests now use a std-only Rust fake service and CI stamps the AppImage with a Node script — and `clean.sh` no longer has a Python cache step. The only Python left in the repository is in `CHANGELOG*.md` and these status documents, as history.

## 2026-10-02: RAM tab, physical memory API, SMBIOS parser tests (2.4.0)

- **Backend:** `GET /api/system/ram` (bytes, `RamDetails`, native engine first then a managed fallback, `source` says which), `GET /api/system/memory/hardware` (summary + one entry per populated module; `available:false` is a normal 200), `GET /api/system/memory/health` (ECC capability, Linux EDAC counters; `eccEnabled` is never guessed). Physical data is cached for an hour (a miss is retried after a minute). `MemoryMapping` is pure and turns the native contract (-1 / empty) into nulls; firmware filler such as "To Be Filled By O.E.M." is treated as not reported.
- **Native:** the SMBIOS Type 16/17 block moved out of the Linux-only branch. The platform-specific part is now just `si_dmi_load_table` (Linux: `/sys/firmware/dmi/tables/DMI`; Windows: `GetSystemFirmwareTable('RSMB')` + `si_dmi_extract_rsmb`). Added `si_get_memory_module_from_table` / `si_get_memory_hardware_summary_from_table`. Behaviour change: installed memory is reported only when at least one populated module exists (previously a table with arrays but no devices could report 0).
- **Windows link fix:** `si_get_memory_module` / `si_get_memory_hardware_summary` previously existed only in the Linux branch, so `memory_hardware_test` could not have linked on Windows.
- **Frontend:** RAM tab (`RamView`), `useJsonResource` (visibility-gated polling that keeps real data on screen across failures), `UsageRing`, `Skeleton`, shared memory formatters (`formatMemory`, `formatSpeed` in MT/s, `NOT_REPORTED`). No platform logic in the frontend.
- **Verified here:** native ctest 5/5 on Linux; `smbios_parse_test` and `smbios_loader_test` also as Windows x64 builds under Wine; parser tests clean under AddressSanitizer + UBSan; parser and loader were mutation-tested (deliberate bugs made the tests fail, including a segfault when the length clamp is removed); 510 C# checks; production frontend build; the real API run on Linux with all three endpoints exercised; headless-browser screenshots of the loaded, partial, loading and failed states.
- **Not verified:** the live Windows firmware call on real hardware; the Windows C# provider edit (cross-reviewed only, `System.Management` could not be restored offline); any real DIMM data in the UI (the authoring sandbox has no DMI table, so the full-hardware view was driven with mocked responses); an installed build.
- **Follow-up, same day: Linux physical RAM for unprivileged users.** Running the real app on Linux showed the Memory platform/modules sections as unavailable, as expected: the firmware table is root-only. Fix: `si_smbios_snapshot` (root helper) saves only Type 16/17 records plus the boot id to `/var/lib/system-info/smbios-memory.bin`; the native loader falls back to it when the live table is unreadable, refuses a snapshot from an earlier boot, and reports a reason code (`si_get_memory_hardware_status`) that becomes an actionable on-screen message. `packaging/linux/install-smbios-snapshot.sh` installs the helper and a systemd unit (refresh at boot). Verified: `smbios_loader_test` 101 checks (as root and as `nobody`; privacy check that machine serial/UUID never reach the file; writer permissions under umask 077; planted-symlink refusal; mutation-tested), the real backend run as `nobody` returning both modules from a root-owned snapshot, the UI rendering them, the stale-snapshot message, the installer's refusal/uninstall paths, and `systemd-analyze verify` on the unit. Not verified: the install/boot flow on a real systemd machine, and any real firmware table (the sandbox has none).

---

## 2026-10-03: optimization and restructuring pass

- **Sampling:** CPU and network are deltas against the previous reading (no sleep inside a call); a fixed 1 s `PeriodicTimer` replaces the free-running loop; the first CPU reading (which measures the backend's own start-up) is not published; history logging starts 3 s after launch.
- **Disk:** snapshot lines are buffered and written once per 5 s per day-file (and on shutdown); `QueryAsync` flushes first. Battery is read every 10 s.
- **Windows provider:** split into partial files (core / Battery / Identity / Gpu); static WMI identity and the GPU adapter list are cached, only engine utilisation is live.
- **Native:** the 3,296-line `hardware_info.cpp` is now `src/smbios/*` (platform-neutral table parsing) and `platform/{linux,windows}/*` (CPU topology, storage, fans, runtime RAM, table source, snapshot writer, provider). Internal symbols are hidden; the exported C ABI is unchanged.
- **Assembly:** `Engine/Assembly/{cpu,math,memory}/` with a shared `abi.inc`.
- **Frontend:** startup waits only for `/api/system/all`; System identity and GPU data load when the System page is first opened; non-overview pages are lazy chunks; one `usePolling` hook replaces three duplicate fetch loops; `RamView` split into `views/ram/*`; unused `bootstrap` removed.

---

## 2026-10-05: frontend startup cache (2.4.4)

- **What:** `lib/persisted.ts` stores the last `/api/system/all` snapshot (processes excluded) in `localStorage` with a schema + app-version envelope, a 7-day limit and shape validation; `usePolling` seeds its first state from it and writes at most every 15 s and on `pagehide`. The dashboard renders from it immediately and shows "Connecting" until a live response replaces it.
- **Why:** the backend already cached system info on disk (2.4.3), but the window still sat on the loading screen until `/api/system/all` answered, so that cache could not shorten what the user saw.
- **Safety:** missing, corrupt, other-version, expired, wrong-shape and blocked-storage cases are all misses that remove the entry. Verified with a Node test of those cases. Live history, process history, the updater and the Processes tab ignore cached data.
- **Not measured:** no timings were taken (no .NET, Rust or browser in the authoring environment). Time-to-first-dashboard before/after on Windows and Linux is still open (see Remaining Work).
- **Docs:** README project layout rewritten to match the repo (view sub-folders, hooks, lib, styles, services, native tools, tests); `AGENT.md` version corrected to 2.4.4.
- **Known leftover:** `frontend/src/components/{BottleneckTimeline,SpikeDetail,StatsSummary,TrendSummary}.tsx` are older copies that nothing imports; the live ones are in `views/analytics/`.

---

## 2026-10-05: GPU page (2.4.5)

- **What:** a GPU page after RAM that renders one card per adapter. Backend: `Services/Gpu/` — `IGpuCollector` per OS (`LinuxGpuCollector` reads `/sys/class/drm` + hwmon + pci.ids names; `WindowsGpuCollector` reuses the provider's WMI/DXGI adapter list and the GPU Engine / GPU Adapter Memory counters), `NvmlGpuSource` (NVML loaded at run time for NVIDIA on both OSes), and `GpuService`. Endpoints: `/api/system/gpus/hardware` (stable, persisted as `cache/gpu-hardware.json`, also remembered by the frontend) and `/api/system/gpus/live` (one shared sample per second, polled only while the page is open).
- **Windows accuracy:** engine counters are per process, so `GpuMath.AggregateEngines` sums them per engine (capped at 100) like Task Manager; integrated GPUs (Intel non-Arc, or a carve-out under 1 GiB) measure memory against dedicated + shared, and every percentage is clamped to 100.
- **Honesty rules:** null means "platform did not report it"; Windows utilization for non-NVIDIA is the busiest engine and says so; Intel on Linux has no usage percentage in sysfs and says so.
- **Failure isolation:** each collector failure becomes "no adapter / empty readings"; CPU, RAM and the rest are unaffected.
- **Verified:** 154 .NET checks pass on Linux (fake sysfs for Intel iGPU, AMD discrete, NVIDIA via a fake NVML, missing NVML, missing card, corrupt cache), the API project builds and serves both endpoints on Linux, and the card renders for one/two/unknown adapters. The sandbox had no GPU, so real AMD/Intel/NVIDIA hardware and everything on Windows (WindowsGpuCollector, the GPU Adapter Memory counters, NVML on Windows) are untested.
- **Not done from the optimization spec:** startup timings, C++/assembly review, process-enumeration changes and the frontend visual cleanup.

---

## 2026-10-06: GPU counter fix, CPU detail and Overlay tab (2.4.6)

- **Why 2.4.6, not 2.4.5.1:** `scripts/sync-version.mjs` accepts only plain x.y.z, and Tauri, Cargo and npm require semver, so a four-part hotfix number cannot be built.
- **Bug found on a hybrid laptop (Intel Iris Xe + RTX 4060):** every GPU's performance counters end in `_phys_0`, so counters were keyed by `phys` index and one GPU's memory overwrote the other's (Iris Xe showed 648% video memory), and engine load from both GPUs landed on adapter 0. Counters are now keyed by LUID: native `get_gpu_luid` (DXGI, Windows; stub on Linux) feeds `GpuAdapter.Luid`, `GpuCounters` selects per-adapter instances, and an adapter without a LUID gets counters only if it is the sole adapter. Also: integrated GPUs measure memory against dedicated + shared, percentages are clamped, engine load is summed per engine across processes, NVIDIA device ID comes from NVML.
- **CPU detail:** `Services/Cpu/` mirrors the GPU design (collector per OS, one shared 1 s sample, endpoint `/api/system/cpu/detail`). Linux: /proc/stat deltas, cpufreq, coretemp/k10temp/thermal zone, RAPL watts (root-only on newer kernels, otherwise "Not reported"). Windows: Processor Information counters and the ACPI thermal zone (labelled approximate; there is no built-in per-core temperature).
- **Overlay tab:** `OverlayView` (`OverlayTable` first: CPU row, one row per GPU, system-memory row, with usage/temp/clock/power/memory/fan columns; then `CpuPanel` with `CoreGrid`, then a `GpuCard` per adapter; system RAM comes from the dashboard poll, so no extra request), polled every 1.5 s only while open.
- **Verified:** 184 .NET checks pass on Linux (including LUID parsing, a simulated two-GPU counter set, fake /proc and /sys for Intel/AMD/thermal-zone/RAPL layouts), the Linux native library builds with the new export, `Engine/Cpp/platform/windows/provider.cpp` passes a MinGW syntax check, the API builds and serves `/api/system/cpu/detail` on Linux, and the Overlay components render with sample data. Not verified: anything on real Windows (WindowsCpuCollector, WindowsGpuCollector, the LUID export at run time) or on real discrete/AMD/NVIDIA hardware.

## 2026-10-06: ten-phase stability and optimisation pass (2.4.8)

- **Updater (Phase 1):** `prepare_for_update` (Rust) stops the backend then waits on the real conditions — port free, process gone, every `.exe/.dll/.so` in the backend folder openable for write (`wait_released`, `is_locked`, backoff 25→250 ms, bounded). The installer never runs on `released:false`. `lib/updateFlow.ts` classifies errors (transient / permanent / cancelled), retries only transient ones with jittered backoff, checks for short downloads, and `update.log` records the cause chain at failure time. A finished download is reused by Retry. Root cause was established by reading the pipeline (stop returned before the OS released the files; diagnostics ran only after a later success), not by reproducing it on a real PC.
- **CPU temperature (Phase 2):** the stuck ~28 °C was `thermal_zone0` (generic acpitz). Replaced by explicit sensor selection (native `si_cpu_temperature`, managed `CpuTemperatureSelection`), live reads, plausibility filter, honest "no sensor". Windows ACPI zone gets a flatline guard.
- **Native (Phase 3/5):** `si_read_host_snapshot` (CPU ticks + memory + temperature, validity mask, persistent fds, pread, pure parsers in `host_parse.h`). Linux provider RAM/CPU go through `HostSnapshotService`. Measured: RAM read 21.3 µs / 14 KB → 9.7 µs / 96 B (and it also returns CPU ticks and temperature).
- **Assembly (Phase 4):** tiers AVX2 → SSE2 → portable; selftest demotion; `SYSTEMINFO_NO_ASM`. Release-build benchmark: sum 1.2-1.3x, add ≈1.0x, hand-written memcpy 0.95-0.97x → memcpy removed.
- **Overlay (Phase 6):** `OverlayView` + `MetricTile`; clock/fan/power/per-core removed.
- **Lightweight (Phase 7):** `scheduleWhenVisible` in every poll loop, non-concurrent GC + ConserveMemory, size-optimised Tauri release profile. Soak/RSS tooling: `scripts/measure-startup.mjs --soak-minutes N`.
- **Cache (Phase 8):** per-write unique temp file (fixes a same-thread temp-file collision), startup-timing log line, cold/warm measurement script (tested against a fake backend).
- **CI (Phase 9):** hardware-independent test policy documented in `tests.yml`; new frontend job, no-assembly pass, Windows Rust job (informational).
- **Verified here (Linux sandbox):** 9 native tests, 638 C# checks, 11 Rust tests, 23 frontend tests, `tsc -b`, `oxlint`, `vite build`. **Not verified here:** the Tauri crate compile (syntax-checked only), Windows anywhere, the packaged installer, real update installs, multi-hour soak, real sensors on varied hardware.


## Live monitor engine (2.6.0) — Overlay rebuilt from scratch

- **Why:** the old Overlay read CPU/GPU through per-request OS calls in C#; on Windows one GPU sample took seconds (one performance counter per engine instance), so temperature/load froze or lagged and different screens disagreed.
- **Engine (Engine/Cpp/src/overlay/, Engine/Cpp/platform/{linux,windows}/overlay_sources.cpp):** one background thread samples CPU, every GPU and RAM and publishes a single JSON snapshot plus 120 points of history per series (`si_overlay_start/stop/sample_now/snapshot_json`). Idle heartbeat 2 s when nobody reads. Unmeasurable = null, never 0; every GPU number carries its source.
  - Windows CPU: `NtQuerySystemInformation` per processor + PDH clocks. Windows GPU: DXGI adapters (stable id from vendor/device/ordinal, LUID refreshed every 4 s or when an unknown LUID appears), NVML for NVIDIA (retry + session recovery), one PDH wildcard query for GPU Engine / GPU Adapter Memory matched by LUID.
  - Linux: /proc/stat, cpufreq, the CPU's own sensor; AMD via amdgpu sysfs + hwmon, Intel via i915/xe, NVIDIA via NVML.
  - NVML is loaded at run time in C++ (`nvml.cpp`); the C# NVML source was removed.
- **Assembly:** `Engine/Assembly/math/stats_kernels.asm` (AVX2 + SSE2): sum / max / count-at-or-above over per-core load and GPU engine groups, dispatched through `si_stats_f32` with the same CPUID/self-test/demotion rules and a portable tier.
- **Backend:** `OverlayService` (hosted) owns the engine; `GET /api/overlay` returns the snapshot (503 until the first sample); `GpuService` maps the same snapshot onto the GPU page's adapters (`GpuEngineMapper`: LUID → PCI → vendor+device → name → lone adapter). Old `/api/system/cpu/detail`, `Services/Cpu/`, the C# NVML source and the per-OS live GPU readers are gone.
- **Frontend:** `OverlayView` + `overlay/{model,Gauge,Tile,Details,StatusBar}`: dial per component, last-minute trend from engine history, readings, "read from" chips, notes for anything missing, per-processor and per-engine drawers, compact mode, Live/Slow/Stopped indicator.
- **Verified here:** native 12/12 ctest (AVX2 and portable), fake /proc+/sys engine test, C# 611 checks (incl. real-engine round trip), frontend 39 tests, the API serves `/api/overlay` on Linux. Windows sources cross-compile (MinGW) but were not run on Windows or real GPUs.

## 2026-10-11: Windows CPU temperature follow-up, administrator launch, native usage speed-up (2.6.3), PawnIO bundled (2.6.4), packaging fix (2.6.5)

- **Version:** the repo was at 2.7.0 (unreleased); by decision it was re-numbered 2.6.3, then 2.6.4 for the PawnIO bundling. The 2.7.0 changelog entry was folded into 2.6.3. `scripts/check-version.mjs` passes for `package.json`, `tauri.conf.json`, `Cargo.toml` and `Directory.Build.props`; the root-package versions in `package-lock.json` and `Cargo.lock` were also set to 2.6.3 (they had drifted to 2.4.8 / 2.2.2). No installer-metadata file exists in the repo any more; installer and release versions come from `CHANGELOG.md` through `release.yml`.
- **Native speed-up:** the only measured bottleneck was `get_cpu_usage_percent`, which slept 200 ms on every call on Windows and Linux. It now diffs against the previous call (first call waits once; calls under 100 ms apart reuse the last value). Linux steady-state: ~200,300 µs → ~0.1 µs per call. Other hot calls were already microseconds (`si_cpu_temperature` 2.7 µs, `si_get_memory_info` ~11 µs) and were left alone. No Assembly changes: nothing measured justified them. GPU native code was not touched.
- **Windows CPU temperature:** per-core sensors named `CPU Core #N` (the library's Intel naming, per its source as I recall it) were not matched by `CpuSensorSelection`; both forms are accepted now. When the library returns nothing, the reason is now specific (not administrator / PawnIO driver not registered / processor reports no sensor) via `WindowsSensorAccess` + `CpuSensorSelection.ExplainMissingTemperature`. Nothing is estimated.
- **PawnIO driver (found on a real PC, elevated):** the CPU tab reported the PawnIO driver missing, which is why no temperature appeared. Added an opt-in install button (`POST /api/system/cpu/sensor-driver/install`, needs header `X-SystemInfo-Action`, runs `winget install --id namazso.PawnIO -e --silent`, success = driver service registered) and the sensor source now reopens the library every 15 s while it has no value, so no restart is needed. Frontend `tsc`/lint/54 tests pass; the C# and the actual install were **not run** here (no `dotnet`, no Windows). Manual fallback: `winget install --id namazso.PawnIO -e` in an elevated terminal.
- **PawnIO bundled (replaces the install-it-yourself step):** a kernel driver cannot be compiled into the app (Windows only loads signed drivers, and this one is signed by its author), so the release job bundles the official signed installer and the backend runs it once, silently, when elevated (`SensorDriverBootstrap`, once per app version; hash-checked; winget fallback; button retained). `scripts/fetch-pawnio.mjs` was run here: it downloaded the real 2.2.0 installer from the project's GitHub release and the SHA-256 matched the winget manifest (re-run is idempotent). **Not verified:** the C#, the CI step, the silent install itself and the resulting temperature on Windows. PawnIO is GPL-2.0+ with an exception for programs that talk to it only via IOCTL; `THIRD_PARTY_NOTICES.md` records that, but whether shipping it fits your distribution plans is your call.
- **2.6.5 fix (found on a real PC):** the installed app still reported the driver missing because Tauri flattens glob resources — `PawnIO_setup.exe` ended up beside the backend exe, while the code looked in `drivers/`. The code now checks both, the staging path is flat, and the install result is written to `<data>/sensor-driver-install.txt`. Cause confirmed from Tauri's resource documentation, not yet re-tested on Windows.
- **UAC:** `frontend/src-tauri/build.rs` + `windows-app-manifest.xml`, release builds for Windows only.
- **Verified here (Linux sandbox):** native ctest 14/14 including the new `cpu_usage_test` (before the change 13/13); Windows native DLL cross-compiled with MinGW to a PE32+ DLL exporting the CPU functions (in a temporary copy with the `EfficiencyClass` line stubbed because the sandbox MinGW headers lack it); frontend 54/54 tests, `oxlint` 0 errors (4 existing warnings), `tsc -b` + `vite build`; version check.
- **NOT verified:** any C# build or test (no `dotnet`/NuGet access here, so the new `WindowsSensorAccess.cs`, the `CpuSensorSelection` change and the new checks in `CpuSensorTests.cs` are uncompiled), the Rust/Tauri build and the manifest embedding (no `cargo`), the UAC prompt, child-process elevation, updates from an elevated app, real CPU temperatures on Windows, and Linux temperature / GPU regression on the .NET side. Run CI and then a manual elevated/non-elevated check on a Windows PC before releasing.

## 2026-10-11: Integrated GPU temperature on Windows (2.6.6)

- **Cause:** on Windows only NVIDIA adapters got a temperature (NVML); Intel and AMD integrated GPUs had none and no explanation. Linux and the dedicated-GPU paths were not part of the problem and are unchanged.
- **Fix (C# only; no native, Assembly or frontend change was needed):** new `Services/Gpu/GpuSensorSelection.cs` (pure rules: sensor choice, name normalisation, pairing, merge) and `Services/Gpu/LibreHardwareGpuSensorSource.cs` (Windows, LibreHardwareMonitorLib). `OverlayService.Read` calls it after the existing CPU merge, only while an integrated Intel/AMD adapter lacks a temperature. The GPU page and the Overlay tab already render `temperatureC`, its source and the adapter note, so nothing in the frontend changed.
- **Library facts relied on (read from LibreHardwareMonitor v0.9.6 source):** the Intel integrated GPU exposes a `GPU Core` temperature only when the driver's telemetry reports it, and the Intel GPU group exists only when the CPU group is enabled too; AMD exposes `GPU Core` (edge) through its driver API. The Intel class also loads a PawnIO module, but only for power; the temperature does not depend on PawnIO and the PawnIO bootstrap is unchanged.
- **Lifecycle decision:** the source owns a separate `Computer`, opened once and closed only at shutdown, because `Computer.Close()` resets static state (`OpCode`, mutexes) shared with the CPU source's `Computer`. Refresh is at most once a second, a failed open is retried at most every 10 minutes, and when the library lists no Intel/AMD adapter it pauses for 10 minutes.
- **Untouched on purpose:** `LibreHardwareCpuSensorSource.cs`, `CpuSensorSelection.cs` and every other CPU file (no diff), NVML/native GPU code, the GPU collectors, the frontend.
- **Also shipped in 2.6.6:** the `si_dot_f32` accumulator unrolling, the `kernel_bench` benchmark and the linter cleanup that were prepared earlier (see the changelog); they touch no hardware metric.
- **Verified here (Linux sandbox):** backend test suite on .NET 8 (`dotnet build -p:TestTfm=net8.0`, native library supplied): 653 checks before, 688 after, all passing; the 35 new checks fail when the discrete-GPU rule is deliberately broken (checked, then restored). The new Windows source and the existing CPU source compile with 0 errors and 0 warnings against the real LibreHardwareMonitorLib release DLL. A smoke run against the real library exercised the open-failure path (caught, logged, honest note, throttled, double dispose harmless). Native ctest 14/14, frontend tests 54/54, type-check and lint clean, `scripts/check-version.mjs` passes.
- **NOT verified:** the success path on real hardware (an Intel or AMD integrated GPU reporting a temperature through the library), anything on Windows, the full `SystemMonitor.Api` project build (no NuGet access here, and the SDK was .NET 8 while the project targets .NET 10), the Rust/Tauri build, idle CPU/RAM cost of the extra library instance, and PawnIO behaviour with two library instances. The next real-PC check should confirm: the value matches a vendor tool, the dedicated GPU and CPU temperatures are unchanged, and the app exits cleanly.

## 2026-10-11: Battery charging history, Reset data, saved-data size (released in 2.6.8)

> Version note: these entries were first written as "3.0.0". No 3.0.0 was ever released; the work shipped as 2.6.8 and the labels below were corrected in 2.7.3.

- **Asked for:** record each charger plug-in and unplug (time, percentage, how much charged, how long on battery between charges) and keep only 7 days of that battery history; a System-page button that asks which data to delete (CPU, GPU, battery, others, delete all) and then restarts the app; and a readout of how much space the saved data uses on Windows and Linux.
- **Correction made before release:** a first version also deleted all regular history older than 7 days automatically (`DataRetentionService`, `Prune`). That was a misreading of the request: only the battery history is limited. The automatic deletion was removed again before 2.6.8 shipped; regular history keeps growing until the person uses Reset data, and the size readout shows how big it is. `PROJECT_STATUS`'s earlier note that `data/snapshots/` has no retention policy therefore still holds.
- **Built:** backend `Battery/BatteryTracker.cs` (state machine), `Battery/BatteryHistoryService.cs` (local JSON, atomic save, its own 7-day rule), `DataLifecycle/DataResetService.cs`, `DataUsageService.cs`, `Endpoints/DataEndpoints.cs`; `LocalJsonSnapshotStore` gained `ResetData`; `SnapshotLogger` feeds the tracker. Frontend `BatteryHistoryPanel` + `historyModel.ts`, `DataPanel` (native `<dialog>` and the usage readout), `lib/dataReset.ts`, `dataResetClient.ts`, `dataUsage.ts`. Restart uses the already-granted `process:allow-restart` and the `relaunch()` the updater uses, so no Rust change.
- **Design decisions:** GPU has no history to delete (only a cached adapter file), and the UI says so. Nothing in the saved lines or the summary is estimated except the one labelled "full battery lasts about" figure, computed only from measured stretches with no gaps. The size readout uses file-system sizes (no file is read), so it is cheap and identical on both platforms. Real data: the largest saved day so far was 3.6 MB (all 6 days 4.2 MB).
- **Verified here (Linux sandbox):** the tracker (plug-in, unplug, flicker, gaps with and without a source change, full, restart), the battery file (damaged file, old data), the store's folder cache, selective and full resets, what a reset never touches, that months-old history files survive new writes, and the size readout (bytes, files, days, oldest/newest, a missing folder, after a reset); deliberately breaking the flicker debounce made tests fail.
- **NOT verified:** a real laptop battery (statuses, plug-in and unplug timing, sleep gaps), the System page dialog, the size readout and the Battery panel actually rendered, the Tauri restart after a reset (and that the app comes back with the data gone), the Windows data folder location in a packaged build, the full `SystemMonitor.Api` build (needs NuGet and .NET 10), and the native/Windows builds.

## 2026-10-12: Drive, motherboard and memory-module sensors, hottest/busiest core, version 2.6.8

- **Asked for:** everything LibreHardwareMonitor shows that the app lacked: SSD/NVMe temperature, all-core temperatures, busiest core, motherboard sensors and DIMM temperature, plus battery history, Reset data and the saved-data size readout, released together as 2.6.8.
- **Built:** `Services/Sensors/` (`HardwareSensorModels`, `HardwareSensorSelection`, `LinuxHwmonReader`, `HardwareSensorService`, `LibreHardwareBoardSensorSource`), `GET /api/system/sensors`; frontend `sensors/SensorPanels.tsx` + `sensors/model.ts` on the Storage, RAM and System pages; `busiestCore` / `hottestCore` in `cpu/model.ts` and two rows in the CPU Temperature panel. Linux sensors are read in C# from sysfs (a few small file reads a few seconds apart: a C++ reader would add no speed and the existing GPU sysfs code is also managed). Windows sensors need LibreHardwareMonitor's kernel-driver access, which plain C++ cannot replace.
- **Decisions:** the Windows library gets its own third `Computer` (never closed while running) so a fault cannot reach the CPU or GPU sensors. DIMM sensing on Windows is off by default (`SYSTEMINFO_DIMM_SENSORS=1` turns it on) because SMBus reads can misbehave on some machines. The CPU temperature collection was not touched: per-core temperatures were already in the data and listed in the Temperature panel; the screenshot that would show why they are missing on the user's PC was not provided, so that remains a data question, not a code change.
- **Verified here (Linux sandbox):** backend suite on .NET 8 773 checks (688 at 2.6.6), all passing, including 28 new ones on a fake `/sys` tree (NVMe, SATA, DDR5 module, three kinds of board chips, chips that must be ignored, unconnected inputs, unreadable files, numeric hwmon order) and on the shared rules; deliberately letting 0 °C through made 5 checks fail. The Windows source compiles against the real LibreHardwareMonitorLib release DLL with 0 errors and 0 warnings, and a smoke run against the real library exercised the failure path (caught, honest note, throttled, double dispose). All backend sources except `Program.cs` and the Windows files that need NuGet compile together on .NET 8. Frontend 92 tests (54 at 2.6.6), type-check and lint clean, build succeeds. Native ctest 14/14. `scripts/check-version.mjs` agrees on 2.6.8.
- **NOT verified:** any of the Windows sensors on a real PC (drives, motherboard chips, memory modules), the Linux sensors on real hardware (the sandbox has no drives or sensor chips), the battery history on a real laptop, the new pages and the reset dialog rendered on screen, Reset data with the restart in the desktop build, the full `SystemMonitor.Api` build (needs NuGet and .NET 10), the Rust/Tauri build. Check on the real PC: Storage shows drive temperatures (as administrator), System shows board sensors where the chip is supported, a laptop shows an explanation instead of silence, and the CPU tab shows the hottest and busiest core.

## 2026-10-13: Battery history recorded nothing: root cause and fix (2.6.8)

- **Reported:** after plugging the charger in and removing it on a Windows laptop there was no entry on the Battery page, no `battery` folder in the data folder, and nothing in the logs.
- **Root cause (found by running the real chain, not by reading it):** `SystemMonitorBackgroundService` started its "last battery read" at `long.MinValue`; `now - long.MinValue` overflows to a negative number, so the "refresh due?" test was never true and `GetBattery()` was **never called** (0 reads in two minutes). Consequences: the battery never reached `SnapshotLogger` (saved history lines have never contained a `battery` entry), never reached the new `BatteryHistoryService` (so `sessions.json` and its folder were never created), and the recorder logged nothing because it was constructed without a logger. My own tests had fed the tracker directly and never went through the sampler, so they could not notice.
- **Fix:** the last-read value is now nullable (`BatteryReadDue`), the battery read has its own guard (a driver error no longer aborts the CPU/network history), the confirmation time is 15 s instead of 45 s, the recorder logs to the console (`[BatteryHistory] ...`) and reports its latest reading (`watching`) so the Battery page shows whether recording works or why not.
- **Verified here (Linux sandbox):** a throwaway harness around the real sampler, logger, store and recorder reproduced the bug (0 reads), and after the fix recorded discharge, charge (80% to 90%, 60 s) and discharge sessions in real time with the production 1 s / 10 s timings. A permanent regression test (`BatteryRecorderTests`) runs the real loop with shortened timings and a fake clock; putting the original sentinel back makes 7 of its checks fail. Backend suite 788 checks (773 before), frontend 96 tests, type-check and lint clean.
- **NOT verified:** the fix on the real Windows laptop (the Windows battery reader's output was read and looks right, but not run), the Battery page rendered. Check: after starting the new build, the backend console shows `[BatteryHistory] first battery reading: ...` within seconds, `data\battery\sessions.json` appears, and a charger connected for 30 s or more is listed.


## 2026-10-14: `Engine/` restructure, backend layout, battery read path and Battery history by date (2.6.9)

- **Layout:** C++ is `Engine/Cpp/` (was `native/`), NASM is `Engine/Assembly/` (was `assembly/`), native tests are `Engine/Cpp/tests/` (was `tests/native/`). Backend `services/` became `Services/` (`Platform/{Linux,Windows}`, `Sampling`, `Storage`, `Analytics`, `Memory` plus the existing feature folders) and `interface/` became `Contracts/`; namespaces did not change. `backend/SystemMonitor.Tests/SystemMonitor.Tests.csproj` links sources by path, so a moved or new backend file must be updated there (the new `BatteryReadCache.cs` is linked).
- **Battery read path:** `BatteryReadCache` (`Services/Battery/`) is one shared reading. The sampler, `SystemSnapshotService` and `/api/system/battery` call `Get(maxAgeMs)` (dashboard 3 s, sampler its 10 s refresh); a failed read throws to its caller and is not cached. The sampler passes a reading to the history only while it is at most two refresh periods old, and `SnapshotLogger.Append(..., writeBatteryField)` writes the battery into a line only after a new reading. `SnapshotLogger` writes with a reused `Utf8JsonWriter` (output compared byte for byte with the old JSON-tree output in a test).
- **Native battery:** `get_battery_info_json` (Linux) escapes status, model and manufacturer (`json_escape` in `src/internal.h`) and returns -1 instead of a truncated document (`copy_out_json`); the Windows placeholder uses the same helper. New test `battery_json_test`.
- **Battery history by date:** `historyModel.ts` has `groupByDate`, `resolveSelectedDate`, `dateKeyOf`, `dateLabel`; `BatteryHistoryPanel.tsx` shows a Date menu (only dates with records) and that day's entries. Days are the viewer's local days; a session belongs to the day it started; unreadable start times are skipped; the data, API and storage are unchanged.
- **Version drift:** `frontend/src-tauri/Cargo.lock` said 3.0.0 while the crate was 2.6.8; both are 2.6.9. `scripts/sync-version.mjs` did not touch `Cargo.lock` or `package-lock.json` then (it does since 2.7.3).
- **Other backend/native optimisations (measured on Linux, synthetic data):** `LocalJsonSnapshotStore.ReadTimestamp` and `AnalyticsService.ParseRow` read each line with `Utf8JsonReader` (the store validates the whole line, the analytics reader pulls CPU and network; a shared `NameTable` avoids a string per row; `LinearSlopePerSecond` has no temporary lists). Full day of 86,400 rows: store query 530 to about 260 ms, analytics calls 1.1-1.9 s to 0.45-0.9 s, output byte-identical. `LinuxSystemInfoProvider.TryReadProcStatus` reads `/proc/<pid>/status` once into a stack buffer (574 KB to 17 KB per call for 55 processes; falls back to the line reader for a file longer than 4 KB). Windows `GetProcessesAsync` disposes its `Process` objects. Native `si_get_storage_volume` keeps a short-lived listing taken at index 0 (1.5 s) instead of re-scanning per index (62 to 30 us for one volume).
- **Series engine (Assembly -> C++ -> C# -> frontend):** `Engine/Assembly/analytics/series_stats.asm` (sum/min/max, regression sums) and `series_scan.asm` (count, find-next at/above, find-next not at/above), SSE2 + AVX2, volatile registers only, pointer/integer arguments only (threshold passed by pointer: a double argument would be in XMM0 on System V and XMM3 on Windows x64). `Engine/Cpp/src/series_engine.cpp` = portable fallbacks, tier choice via `si_active_isa()`, the five `si_series_*` functions, and `si_series_selftest_impl` (called from `si_kernel_selftest_impl`: bits 256 = stats/regression, 512 = scans). There is no SSE2 count kernel: it was slower than the portable loop at every size (kernel_bench `s_count`). `SeriesEngine.cs` = Try* wrappers (256-sample threshold, `ForceManaged` switch for tests, call counters); `AnalyticsService` has dense-array bottleneck detection (NaN = missing) using it, `FindSustained` now goes through the same path. `GET /api/native/engine` feeds `EngineStatusNote` on the Analytics page (`lib/engine.ts` has the wording, tested in `tests/engine.test.ts`). Both a wrong predicate and an over-read in the AVX2 kernels were injected on purpose and caught (selftest/asm_tiers_test, series_engine_test, guard-page segfault).
- **Native history reader:** `Engine/Cpp/src/series_parse.cpp` (`si_series_parse_lines`, struct `SiSeriesBatch` in `native_engine.h`) is a validating line reader (full JSON grammar, depth 64, UTF-8 checked) that returns ticks / cpu / per-entry interface+rx+tx arrays and a name table. It follows `LocalJsonSnapshotStore.QueryAsync` + `AnalyticsService.ParseRow` exactly (first `timestamp`, last numeric `cpuUsedPercent`, arrays append, `iface` missing or not text = "unknown", `\n`/`\r`/`\r\n`, blank lines ignored, inclusive range) and returns 0 (caller falls back to the managed reader) for anything it will not guess: timestamp not exactly `YYYY-MM-DDTHH:MM:SS[.f{1,7}]Z` (or any field out of range), escaped timestamp text, invalid UTF-8, lone surrogate or NUL in a name, number outside the double range in a kept line, UTF-16/32 BOM, more than 256 names. C#: `IRawSnapshotFiles` on `LocalJsonSnapshotStore` (shares `FilesInRange` with `QueryAsync`), `SeriesEngine.TryParseSnapshots` (GCHandle pinning, no unsafe), `AnalyticsService.TryLoadNative` (requires strictly increasing times across files, else managed). Mutation/differential coverage: 21 randomized file scenarios compare native vs managed samples bit for bit (`NativeReaderTests`), plus `series_parse_test.cpp` with independently computed tick values.
- **Series engine + reader result (Linux sandbox, synthetic day of 86,400 rows, byte-identical output):** native parse 31 ms (466 MB/s); Analytics requests 1.4-1.6 s (start of the 2.6.9 work) to 330-420 ms (streaming managed reader, maths in C#) to 90-160 ms (native reader + engine). The kernels alone (1.7-4.4x on in-cache data) did not change request times; the reader did.
- **Found on the way:** `AnalyticsService.ParseRow` threw uncaught `InvalidOperationException` (name with a lone surrogate) and `FormatException` (number outside the double range) and failed the whole request; it now skips the line / treats the value as missing.
- **Audit result:** every timer, listener and polling loop in the frontend already has cleanup, polling shares unchanged objects, and hidden pages sit in `<Activity>`, so there was nothing to fix there beyond memoising the history panel.
- **Verified here (Linux sandbox):** clean native build with all `ctest` tests passing and the assembly-disabled run; frontend `tsc -b`, `oxlint`, `vite build` and 110 tests; the backend runner on .NET 8 with all 1418 checks (a scratch compile of the whole Api project on .NET 8 differs from before only by the errors from the NuGet packages that could not be restored: `System.Management`, LibreHardwareMonitorLib and `PerformanceCounter`).
- **NOT verified:** the .NET 10 build, the Windows native/IOCTL battery path and installer, the release workflow (edited by path substitution only), the Date menu on screen. No whole-app benchmark was run; the C# and native optimisations were not measured, only reasoned from the call counts.
- **Not done:** `si_get_cpu_logical_info(index)` has the same re-scan-per-index shape as the storage listing (about 47 us and 40 KB per call), but it runs once per CPU-detail load, so it was left as is. No change was made to the Assembly kernels, the CPU/GPU temperature code, `WindowsBatteryInterop` (its handles are already released correctly) or the frontend polling layer, because none had a defect or a measured cost.

## 2026-10-17: background/startup choice, Overlay drive temperatures, Overview/Network/Processes redesign (2.7.3)

- **Asked for:** SSD/HDD temperatures in the overlay; a first-time installation choice (always run in the background / do not / run at system startup) that appears on a fresh installation only and leaves the update flow alone; the same three choices as radio buttons in System settings; redesigns of Overview, Network and Processes only; documentation and changelog brought in line with the code; validation without invented hardware readings.
- **Interpretation to confirm:** "overlay" was read as the Overlay page (the live tiles), which gained a Drives tile. The Storage page already had its own drive-temperature panel and is unchanged.
- **Meaning of the three choices:** *background* = closing the window keeps the app running in the tray; *off* = closing quits (every earlier version, and what an updated installation keeps); *startup* = starts at sign-in hidden in the tray and also keeps running there when the window is closed.
- **Fresh vs. update:** Windows installer page (first page, fresh installs only) writes `settings.json`; Linux and silent installs ask once in the app. `settings.rs` treats an existing data folder without a settings file as an update (stored as `off`, never asked) and an empty one as fresh (stored with `firstRunPending`, so the question survives closing the app unanswered). The updater's relaunch and Reset data's restart now go through `relaunchApp()` so the new process is not mistaken for a second launch.
- **Frontend:** Drives tile (`overlay/DrivesTile.tsx`, `driveModel.ts`), `BehaviorPanel`/`BehaviorChoice`/`FirstRunDialog`/`useStartupBehavior`, new `overview/` (StatusHero, LiveTiles, TopProcessesPanel, StoragePanel, `model.ts`), `network/` (TrafficPanel, PrimaryInterface, InterfacesPanel, `lib/network.ts`), `processes/` (`model.ts`, ProcessRows). The Overview no longer draws a battery trend (battery is a figure in the headline); the Battery page is untouched. Interface type is inferred from the interface name only and labelled so. Per-process memory remains the only per-process measurement; nothing was added that the backend does not report. No other view, hook or backend file was changed apart from the restart paths above.
- **Rust/installer:** `shell.rs`, `settings.rs`, `autostart.rs`, `instance.rs`; `tray-icon` feature on `tauri`; `installer-hooks.nsh`; `.deb` now depends on the AppIndicator library; window starts hidden and is shown in `setup`. `Cargo.lock` regenerated (it still listed `ureq` and 2.6.9).
- **Docs:** `AGENT.md` and this file called the current release 3.0.0, which was never released; corrected to the real history (2.6.8 → 2.6.9 → 2.7.0 → 2.7.1 → 2.7.3). `README.md` no longer says there are no frontend tests. `sync-version.mjs` and `check-version.mjs` now cover both lockfiles.
- **Verified here (Linux sandbox):** frontend `tsc -b`, `oxlint`, `vite build`, and the node test suite (131 tests, 21 new); `cargo check` of the Tauri crate against Tauri 2 with the tray feature; `supervisor-tests` (27 tests, 16 new: settings decisions, autostart entry, one-instance handshake on real sockets including restart takeover and a foreign service on the port); the installer hook compiled with `makensis` 3.09 in a harness that follows the template's include order; `check-version.mjs` clean at 2.7.3.
- **NOT verified:** the Windows installer page running (skipped for updates, shown for fresh installs), the tray icon and hide-on-close on Windows and on a Linux desktop, start-at-sign-in on either OS, the Windows code path of `autostart.rs` (compiled only on Linux), the redesigned pages and the Drives tile on screen (no browser in the sandbox), the backend (unchanged; no NuGet access here), `tauri build` and a real installed update from 2.7.1 to 2.7.3.

### 2026-10-17 follow-up (same release, 2.7.3): startup and exit lifecycle fixes

- **Exit ignored the background setting.** The Exit button always called the full-shutdown path while only the cross button honoured the preference. Both now go through `shell::close_window` and the pure `settings::close_action` (hide in a background mode with a working tray; otherwise quit), covered by a truth-table test. The Exit confirmation reads the setting fresh and says whether the window closes or the app quits.
- **Start at system startup could not work on Windows.** The app is `requireAdministrator`; Windows does not launch such programs from the Run key at sign-in. Now a scheduled task (logon, highest privileges, no battery stop) created by the app, Run-key fallback only when unelevated, task removed on uninstall. The installer no longer registers anything; it only writes `settings.json`.
- **Loading screen** tells the user the System tab has three startup options.
- **Release number:** 2.7.3. The earlier 2.8.0 entry was never released (its CI run failed) and was folded into 2.7.3; all version files, lockfiles and docs say 2.7.3.
- **Verified here:** see the final summary in the chat; same limits as above (nothing ran on real Windows or a Linux desktop).

### 2026-10-18: Windows hardware check, and release 2.7.4 (memory)

- **Checked on a real Windows PC by the owner:** the in-app update works; CPU and GPU show real data with temperatures and usage; SSD/HDD temperatures, RAM and battery all work. Sensors the hardware does not expose show as unavailable (not invented). One machine only: Intel i7-12700H with Intel Iris Xe.
- **Later the same day, also reported working on the real Windows PC:** the UAC prompt, the three startup/background options (tray, hide-on-close, start at sign-in), the installer first-run page, uninstall/reinstall including a stale backend after a crash, startup, and memory. No startup timings or memory figures were recorded, so there is still no measured Windows number to compare with the Linux ones.
- **Also reported working:** Linux, and an NVIDIA GPU showing on the GPU page. Dual-GPU attribution was mentioned but not confirmed in detail, so it stays open.
- **Still not checked:** an AMD machine, dual-GPU engine-to-adapter attribution (confirm which machine and OS), and a recorded Windows memory figure (private working set).
- **2.7.4 (memory):** the Analytics endpoints (trend, bottlenecks, stats) each used to load the whole window as one object per second, and the page asks for all three at once. A 7-day window peaked at 627 MB on Linux. History now loads once into compact arrays and the three requests share that load for 3 s; output is byte-identical on 604,800 samples, peak 193 MB, about 1.3 s instead of 5 s. Also: slim web host, compile-time endpoint handlers, OpenAPI registered only in Development, `DOTNET_LTTng=0` for the backend on Linux. Linux idle RSS 76 to 72 MB; idle CPU unchanged at 0.57% of a core.
- **Verified here (Linux sandbox):** backend test suite 1,421 checks with the native library (394 without), including a new test that the shared load returns identical results; static files, SPA fallback, API and CORS on the slim host.
- **NOT verified:** any recorded Windows memory figure (the owner reports it working, but no numbers were taken), the full self-contained ReadyToRun build, the Rust change (one environment variable, not compiled here). A likely further Windows cost is the three separate LibreHardwareMonitor instances; not measured or changed.

---

## 2026-12-12: Zero-Allocation SIMD Analytics & 3D Architecture Docs (released in 2.7.7; Frontend Studio released in 2.7.6)

- **Frontend redesign (`2.7.6`, `frontend/src/`):** Overhauled the entire dashboard with a modular design-system (`lib/appearance.ts`, `hooks/useAppearance.ts`, `styles/tokens.css`), adding **6 themes** (`Obsidian`, `Nordic Frost`, `Phosphor`, `Titanium`, `Warm Paper`, `Cobalt Night`), **6 font selections** (`Inter`, `Plus Jakarta Sans`, `DM Sans`, `Space Grotesk`, `JetBrains Mono` bundled locally via `@fontsource-variable/*`, plus `System Native`) with tabular monospace numerals toggle, **3 adaptive shell layouts** (`Sidebar Rail`, `Slim Dock`, `Top Header`), **2 density modes** (`Comfortable`, `Compact`), `QuickAppearanceMenu`, `SettingsView`, Bento `OverviewView`, and refreshed primitives.
- **Native C++17 & x86-64 NASM optimization (`2.7.7`, `si_series_stats_valid`):**
  - Eliminated the `yield return` enumerator and `.Where().Select().ToList()` temporary list allocation in `AnalyticsService.GetStatsAsync` CPU aggregation by computing `{ sum, min, max, count }` directly over dense `double[]` columns where IEEE-754 `NaN` marks missing readings.
  - Implemented `si_series_stats_valid_f64_{sse2,avx2}` in `Engine/Assembly/analytics/series_stats.asm` (`vcmppd`/`cmpeqpd` NaN mask, `+∞`/`-∞` seeded `vminpd`/`vmaxpd`, `vpsubq` lane counters, zero stack, volatile registers only), wrapped cleanly via `si_series_stats_valid` (`Engine/Cpp/src/series_engine.cpp`), `NativeInterop.cs`, `SeriesEngine.TryStatsValid`, and `AnalyticsService.SummarizeValid`.
  - Measured on Windows x64 (`kernel_bench.exe`, `avx2=1`): `s_valid` hits **30.63 GB/s** (4K elems, L1) and **29.43 GB/s** (64K elems, L2) vs **7.73 / 7.43 GB/s** portable (**3.96× speedup**), alongside `s_stats` at **31.16 GB/s**.
- **Documentation & 3D Layered Diagrams:** Added `Engine/README.md`, replaced the boilerplate `frontend/README.md`, and enriched root `README.md` + `AGENT.md` with 3D isometric layered architecture diagrams, Mermaid dispatch/dataflow diagrams, and synchronized v2.7.6 inventories.
- **Verified here (Windows host, native + C# + frontend):**
  - Native C++/Assembly `ctest`: **19/19** passed (`kernel_selftest`, `asm_tiers_test`, `asm_tiers_test_no_asm`, `series_engine_test`, `series_engine_test_no_asm`, etc.).
  - `SystemMonitor.Tests` (against live built `systemmonitor_native.dll`): **1457/1457** checks passed.
  - Frontend: `oxlint` (0 warnings/errors across 164 files), `npm test` (139/139 passed across 43 suites), `npm run build` clean, `node scripts/check-version.mjs` exit 0 (`2.7.6`).
- **NOT verified in this pass:** `cargo test` in `supervisor-tests` / full `tauri build` installer packaging, and Linux host build (code uses shared `abi.inc` System V ELF64 conventions covered on Linux CI).
