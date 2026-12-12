<div align="center">

# 🎨 System Info — Frontend & Tauri 2 Desktop Shell

**A modern multi-theme React 19 telemetry dashboard wrapped in a hardened Rust/Tauri 2 desktop supervisor (`Windows` & `Linux`).**

`React 19` · `TypeScript 6` · `Vite 8` · `Tailwind CSS 4` · `Tauri 2 (Rust)` · `6 Themes` · `6 Fonts` · `3 Layouts`

[Root README](../README.md) · [Native C++/ASM Engine](../Engine/README.md) · [Agent Guide](../AGENT.md)

</div>

---

## 🧊 3D Layered UI & Shell Stack

```text
          ╔═════════════════════════════════════════════════════════════════════════════╗
         ╱│  LAYER 4 · PRESENTATION & VIEWS (src/components/views/ + common/)           │╱│
        ╱ │    12 Views · Settings Studio · Bento Overview · Memoized Charts & Tables   │ │
       ╠══╪═════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 3 · APPEARANCE, HOOKS & STATE (src/lib/appearance.ts + hooks/)       │╱│
       ║╱ │    6 Themes · 6 Bundled Variable Fonts · 3 Layouts · Object-Shared Polling  │ │
       ╠══╪═════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 2 · TAURI 2 DESKTOP SHELL (src-tauri/src/)                           │╱│
       ║╱ │    supervisor.rs · process.rs · shell.rs (Tray) · instance.rs · Updater     │ │
       ╠══╪═════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 1 · BACKEND & OS BOUNDARY (http://127.0.0.1:5132)                    │╱│
       ║╱ │    .NET 10 Web API (/api/system/*, /analytics/*, /native/*) · CORS boundary │╱
       ╚══╧═════════════════════════════════════════════════════════════════════════════╝
```

---

## 🎭 Visual Design System (v2.7.6 Studio)

Every surface reads CSS variables hydrated by [`src/lib/appearance.ts`](./src/lib/appearance.ts) and [`src/styles/tokens.css`](./src/styles/tokens.css) (`[data-theme]`, `[data-font]`, `[data-layout]`, `[data-density]`, `[data-mono-numbers]`):

| Customization Axis | Available Options | Implementation |
|---|---|---|
| **Themes (6)** | `Obsidian` (`obsidian`), `Nordic Frost` (`nordic`), `Phosphor` (`terminal`), `Titanium` (`titanium`), `Warm Paper` (`paper`), `Cobalt Night` (`midnight`) | Persisted in `localStorage`, applied to `<html>` pre-paint to prevent theme flash |
| **Fonts (6)** | `Inter`, `Plus Jakarta Sans`, `DM Sans`, `Space Grotesk`, `JetBrains Mono` (`@fontsource-variable/*`, SIL OFL 1.1) + `System Native` | 100% locally bundled — zero external CDN font requests |
| **Navigation Layouts (3)** | `Rail` (Left Collapsible Sidebar), `Dock` (Floating Pill Dock), `Topbar` (Segmented Horizontal Header) | Adaptive CSS Grid & Flexbox shell in [`AppShell.tsx`](./src/components/layout/AppShell.tsx) |
| **Density (2)** | `Comfortable` (Standard editorial rhythm), `Compact` (High-density ops view) | Scales panel padding, gaps, and chart vertical footprints |
| **Numerals** | Mono Telemetry Numbers (`On` / `Off`) | Switches numeric KPI readouts and metric columns to tabular monospace |

---

## 🔁 Data Polling, Cache & Appearance Flow

```mermaid
flowchart LR
    BOOT["Startup Gate\npersisted.ts localStorage"] -->|Instant hydrated paint| SHELL["AppShell\nRail / Dock / Topbar"]
    APP["Appearance Studio\nuseAppearance.ts"] -->|"DOM attributes + tokens.css"| SHELL
    SHELL -->|"scheduleWhenVisible()"| POLL["usePolling + share.ts\nStructural Identity Preservation"]
    POLL -->|"GET /api/system/all"| API[".NET 10 API\n127.0.0.1:5132"]
    API -->|New JSON diffed| VIEWS["Active Views in React &lt;Activity&gt;\nIdle tabs pause polling cleanly"]
    TAURI["Tauri 2 IPC (commands.rs)\nNo generic shell access"] <-->|"Start / Stop / Behavior / Update"| SHELL
```

---

## 🦀 Tauri 2 Desktop Supervisor (`src-tauri/`)

The Rust shell wraps the UI without exposing generic shell execution (`tauri-plugin-shell` is deliberately absent):

- **Bounded Process Lifecycle** — [`supervisor.rs`](./src-tauri/src/supervisor.rs) & [`process.rs`](./src-tauri/src/process.rs) spawn the backend child (`CREATE_NO_WINDOW` on Windows, `win32job` `KILL_ON_JOB_CLOSE` orphan hardening; `/proc/<pid>/exe`-verified PID reaping on Linux) and poll `/health`.
- **Single-Instance & Startup Modes** — [`instance.rs`](./src-tauri/src/instance.rs) coordinates single-instance focus via loopback port `47813`, while [`shell.rs`](./src-tauri/src/shell.rs) + [`settings.rs`](./src-tauri/src/settings.rs) + [`autostart.rs`](./src-tauri/src/autostart.rs) control background tray operation and OS sign-in launch.
- **Scoped IPC Surface (`commands.rs`)** — `start_services`, `stop_services`, `get_service_status`, `exit_app`, `prepare_for_update`, `log_update_event`, `diagnose_update_check`, `get_startup_behavior`, `set_startup_behavior`, `begin_restart`, and exact-allowlist external About links (`open_external_url`).

---

## 🧪 Commands & Verification

```bash
cd frontend
npm run lint     # Oxlint across all TypeScript/TSX sources
npm test         # Node test runner: 139 unit & model tests across tests/*.test.ts (43 suites)
npm run build    # TypeScript project check (tsc -b) + Vite production bundle
npm run tauri dev # Launch Tauri desktop window in dev mode

# Standalone Rust supervisor tests (mock child services over loopback, no Tauri runtime required)
cd frontend/src-tauri/supervisor-tests && cargo test
```
