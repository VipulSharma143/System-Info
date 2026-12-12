# Changelog

All notable changes to SystemInfo are documented here.

## [Unreleased]
## [2.7.7] - 2026-12-12

### Added

- **Single-pass NaN-skipping SIMD statistics kernels (`si_series_stats_valid`).** Added x86-64 NASM (`AVX2` and `SSE2`) kernels with C++17 dispatch, boundary/misalignment selftests, and `SeriesEngine.TryStatsValid` managed bindings.
- **Module READMEs & visual architecture diagrams.** Added `Engine/README.md` and rewrote `frontend/README.md` with 3D layered stack models, Mermaid runtime ISA dispatch diagrams, and UI telemetry dataflow graphs.

### Changed

- **Zero-allocation CPU history statistics.** Wired `AnalyticsService.GetStatsAsync` directly to `si_series_stats_valid`, eliminating temporary heap allocations and `yield return` enumerator overhead when summarizing snapshots with missing (`NaN`) samples (reaching `30.63 GB/s` on AVX2 vs `7.73 GB/s` portable in L1 cache).
- **Updated documentation across the repository.** Enhanced `README.md`, `AGENT.md`, and `PROJECT_STATUS.md` with 3D architecture layer diagrams, Mermaid sequence/flowchart diagrams, measured native throughput tables, and current file inventories.

### Notes

- This is a normal update: install it over your current version and your saved data and preferences are kept.

## [2.7.6] - 2026-12-08

### Added

- **New Settings page & Appearance studio.** Customize System Info's look and layout in one place, with a live preview strip and instant updates saved locally.
- **Six color themes.** Switch between **Obsidian**, **Nordic Frost**, **Phosphor**, **Titanium**, **Warm Paper**, and **Cobalt Night**, plus a quick light/dark toggle and appearance menu in the header.
- **Six typography options.** Choose between locally bundled **Inter**, **Plus Jakarta Sans**, **DM Sans**, **Space Grotesk**, **JetBrains Mono**, or **System Native**, plus an independent **Mono telemetry numbers** toggle.
- **Adaptive workspace layouts & density.** Switch between **Sidebar Rail**, **Slim Dock**, and full-width **Top Header** navigation, and choose between **Comfortable** and **Compact** spacing.

### Changed

- **Redesigned dashboard & shell.** Refined cards, surfaces, navigation, status badges, and an asymmetric Bento Overview layout with clickable vital readouts that jump straight to detail views.
- **Cleaner System page.** Hardware identity, OS details, and motherboard sensors stay on the System page, while startup behavior and saved-data controls move to the new Settings page.

### Notes

- This is a normal update: install it over your current version and your saved data and preferences are kept.

## [2.7.5] - 2026-12-06

### Changed

- **Engine optimizations.** The native engine now does less work per sample and allocates less memory, so System Info starts faster and uses fewer system resources while monitoring. The values shown are unchanged.
- **New layout.** Pages have been rearranged so related information sits together and is easier to scan.
- **New font.** System Info now uses a new typeface across the whole interface for better readability.

### Fixed

- Fixed several UI issues, including alignment and spacing problems.

### Notes

- This is a normal update: install it over your current version and your saved data is kept.

## [2.7.4] - 2026-10-18

### Improved

- **Much lower memory use on the Analytics page.** Viewing a long time range (for example a week) used to load the whole history into memory several times over and could push System Info to hundreds of megabytes. It now loads the history once, in a far more compact form, so the peak is several times lower and the page answers faster. The results shown are unchanged.
- **Lower memory use at rest.** System Info now starts fewer background components it never used, so it takes a little less memory while running quietly in the background.

### Notes

- This is a normal update: install it over your current version and your saved data is kept.

## [2.7.3] - 2026-10-17

### Added

- **Exit and the window's cross button now behave the same.** Both follow the background setting: with *Always run in the background* or *Run automatically at system startup* they close the window and leave System Info (and its monitoring services) running in the tray; with *Do not run in the background* they stop everything and quit. Before, Exit always shut the app down, so it ignored the setting. The Exit confirmation says which will happen. Quit in the tray menu always stops it completely. If there is no tray to bring the window back from, both quit instead of stranding a hidden window.
- **Loading screen guidance.** While System Info starts, the loading screen now says that the System tab has three startup options.
- One System Info runs per user. Opening it again brings the running window forward (including from the tray) instead of starting a second copy.

- 

### Fixed
- **Start at system startup on Windows.** The release build requires administrator rights, and Windows does not start such a program from the Run key at sign-in, so the option could not work. It is now a scheduled task (at sign-in, highest privileges, not stopped on battery) created by the app itself; the installer only stores the choice. The Run key is kept only as a fallback for an unelevated development run, and any old Run entry is removed. Uninstalling removes the task.


### Notes

- Windows start-at-sign-in is a scheduled task named SystemInfo, created by the app on launch (the installer stores the choice only); Linux uses `~/.config/autostart/systeminfo.desktop`.



## [2.7.1] - 2026-10-14

### Changed
- Optimized application performance for faster startup and smoother runtime.
- Reduced unnecessary processing and memory allocations.
- Improved hardware monitoring efficiency across Linux and Windows.
- Optimized background operations to reduce unnecessary system overhead.
- Improved handling of system telemetry and historical data.

### Fixed
- Fixed bugs affecting system monitoring and data collection.
- Improved battery monitoring reliability and reading freshness.
- Fixed issues with malformed or unreadable historical data.
- Improved native component reliability and error handling.
- Fixed inconsistencies in application version metadata.
- Improved overall application stability and reliability across Linux and Windows.

## [2.6.8] - 2026-10-13

### Added
- **Drive temperatures.** The Storage page now has a "Drive temperatures" panel: every SSD, NVMe and SATA drive that reports a temperature, with its model, its readings (for NVMe the composite temperature and each extra sensor) and the drive's own high and critical limits when it gives them. A drive that reports nothing is explained, not shown as blank.
- **Motherboard sensors.** The System page now lists the motherboard's sensor chips (and, on laptops that expose it, the embedded controller or ACPI thermal zone) with their temperatures, voltages and fan speeds. Sensor inputs that are not connected (0 °C or −127 °C, a 0 V rail) are left out instead of shown as readings.
- **Memory module temperatures.** The RAM page now lists the temperature of each memory module that has a thermal sensor (DDR5 SPD hub or a DDR4 thermal sensor), with its SMBus address on Linux.
- **Hottest core and busiest core.** The CPU tab's Temperature panel now shows the hottest core (from the per-core temperature sensors) and the busiest core with its load, its fastest thread's clock and, when the hardware reports one for that core, its temperature. When a value is not available the row says why.
- **Battery charging history.** The Battery page now lists every time the charger was connected and every stretch on battery for the last 7 days: when you plugged in or unplugged, the percentage at the start and end, how much it charged or drained, how long it took, and the speed in % per hour. A summary shows how many times you plugged in, how much was charged in total, the longest time on battery, and how long a full battery lasts at your measured drain (shown only when it can be measured from a stretch of 10 minutes or more with no gaps; otherwise it says "Not enough data"). The Battery page also shows a status line saying whether recording is working and what the battery is doing right now (on battery, charging, full), or why nothing can be recorded (no reading yet, a status such as "Unknown" that does not say whether the charger is connected, or no reading for a while). The backend console logs the first reading and each time the charger is connected or removed.
- **Reset data.** A new "Saved data" panel on the System page has a "Reset data…" button. It asks which data to delete (CPU, GPU, Battery, Network, other cached information, or everything), warns that it cannot be undone, deletes the choice, and restarts System Info. GPU deletes only the cached graphics adapter details, because the app does not store GPU readings over time.
- **Saved data size.** The System page's "Saved data" panel now shows how much disk space System Info's saved data uses (in total and split into saved history, battery charging history, cached information and other files), how many days of history exist and from when to when, and the folder it is stored in. It works the same on Windows and Linux; only the folder differs.

### Fixed
- **The battery was never read by the background sampler, so no battery history could be recorded.** The sampler decided when to read the battery with a starting value that overflowed, which made "is a read due?" false forever. As a result the battery reading never reached the saved history lines (they have never contained a battery entry) or the new charging history, and no `battery` folder was ever created. The battery is now read from the first sample and then every 10 seconds. A battery driver error is also handled on its own, so it can no longer stop the CPU and network history.
- **Quick plug-and-unplug tests now show up.** A change of power source now counts after 15 seconds instead of 45.

### Notes
- Only the battery charging history is limited (to the last 7 days). Everything else System Info saves keeps growing until you delete it with Reset data, and the Saved data panel shows how big it has become.
- On Linux the drive, motherboard and memory sensors are read straight from the kernel (`/sys/class/hwmon`), with no root and no extra software. SATA drive temperatures need the `drivetemp` kernel module, DDR5 memory needs `spd5118` and DDR4 `jc42`; when a module is missing the page names it.
- On Windows they come from LibreHardwareMonitor, in their own library instance that is opened once and closed only when the app exits, so a fault there cannot reach the CPU or GPU temperatures. Drive temperatures need administrator rights, and the page says so when System Info is not running as administrator.
- Memory module temperature on Windows is **off by default**, because reading it talks to the memory modules over the SMBus, which can misbehave on some computers. Set the environment variable `SYSTEMINFO_DIMM_SENSORS=1` and restart System Info to turn it on.
- The sensors are read only while the page that shows them is open.
- The CPU temperature collection itself is unchanged. Per-core temperatures still appear only when the processor, driver and sensor library report them; if your CPU tab shows only the package temperature, the Temperature panel's note says why.
- The battery history is recorded while System Info is running. If the app was closed or the PC was off or asleep, that time is shown as such on the row and counted separately, and when the charger was connected or removed during that time is not guessed. A charger that is seen for less than 15 seconds (a contact that flickers) is ignored; one connected for half a minute is recorded.
- The history is kept in `data/battery/sessions.json`. Reset data never deletes the PawnIO driver install marker or any file System Info did not create.

### Known Issues
- Not yet run on real hardware: the Windows drive, motherboard and memory sensors; the battery history on a real laptop battery; and Reset data with the app restart in the desktop build. The new pages and the reset dialog have been tested as logic and compiled, but not looked at on screen. Please check them on your PC and report what you see.
- The integrated GPU temperature from 2.6.6 still shows "Not reported" on Intel Iris Xe graphics, because that driver exposes no temperature sensor for it (confirmed with the stock LibreHardwareMonitor).


## [2.6.6] - 2026-10-11

### Fixed
- **Integrated GPU temperature on Windows.** An Intel or AMD integrated GPU now shows its temperature on the GPU and Overlay pages when its graphics driver reports one. Before, Windows only had a temperature for NVIDIA GPUs, so integrated GPUs showed none and gave no reason. The value is the "GPU Core" sensor read through LibreHardwareMonitor (Intel through the graphics driver's telemetry, AMD through its driver API). It only fills a gap: a temperature the engine already has is never replaced, a dedicated GPU is never touched, and the CPU temperature path is unchanged. If the driver reports no temperature, the sensor library cannot start, or the adapter cannot be matched with certainty, the page shows no number and says which of those it is. Nothing is estimated or borrowed from another adapter.

### Changed
- **Faster dot-product kernel in the native engine (Assembly).** The AVX2 and SSE2 versions of `si_dot_f32` now add with four independent accumulators instead of one, so the CPU no longer waits on each addition before starting the next. Measured with the new `kernel_bench` on a 2.8 GHz Intel Xeon test machine: AVX2 went from 54 to 123 GB/s on a 16 KB input and from 50 to 95 GB/s on 256 KB; SSE2 from 26 to 94 GB/s and from 26 to 49 GB/s. Inputs larger than the CPU cache are unchanged, because memory speed is the limit there. Floats are now added in a different order, so a result can differ from before in its last digits. No displayed hardware metric uses this kernel, and the portable fallback is untouched.
- The four code-style warnings reported by the linter are gone: helper functions moved out of component files into their own modules. No behaviour or bundle-size change.

### Added
- `kernel_bench`, an opt-in benchmark for every Assembly kernel against its portable fallback at cache-sized and memory-sized inputs (`cmake -DBUILD_NATIVE_BENCH=ON`). It prints numbers only and is not part of the normal tests.
- The kernel self-test now also checks lengths at the 16-, 32- and 64-element block edges that the new dot-product loops depend on.

### Notes
- The sensor library is only started while an integrated Intel or AMD GPU lacks a temperature, so a PC without one (and any Linux PC) never loads it. It samples at most once a second and keeps one small history per adapter.
- It runs in its own library instance, opened once and closed only when the app exits, because closing one instance resets state the CPU temperature reader shares.
- Measured and deliberately left alone: the `sum` kernel is limited by the CPU's shuffle port, not by dependent additions, so unrolling would not help; the `stats` kernel feeds the overlay's displayed averages and is already about 9 times faster than the portable loop on the small inputs it receives; one overlay sample takes about 64-88 microseconds and one uncached CPU-detail document about 187 microseconds, so the C++ collection code needed no change.
- The faster dot-product kernel, the linter cleanup and the benchmark under Changed and Added were prepared before this fix and ship with it. They touch no hardware metric.

### Known Issues
- The integrated GPU temperature has not been run on a real Windows PC yet. Please check an Intel integrated GPU and an AMD processor with integrated graphics, and a laptop with both an integrated and a dedicated GPU (the dedicated GPU's temperature should look exactly as before).