<div align="center">

# ⚡ System Info — Native Engine (`C++17` + `x86-64 NASM`)

**Low-level hardware telemetry, firmware SMBIOS parsing, high-speed JSONL snapshot scanning, and runtime-dispatched SSE2/AVX2 SIMD analytics kernels shared across Windows (`win64`) and Linux (`elf64`).**

`C++17` · `x86-64 NASM` · `CPUID + XGETBV` · `AVX2 / SSE2 / Portable` · `C ABI (extern "C")`

[Root README](../README.md) · [Frontend & Tauri Shell](../frontend/README.md) · [Agent Guide](../AGENT.md)

</div>

---

## 🧊 3D Layered Engine Architecture

```text
          ╔═══════════════════════════════════════════════════════════════════════════════╗
         ╱│  LAYER 5 · MANAGED INTEROP (backend/SystemMonitor.Api/Native/)                │╱│
        ╱ │    NativeInterop.cs · NativeKernels.cs · SeriesEngine.cs · HostSnapshot.cs    │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 4 · EXCEPTION-FREE C ABI (Engine/Cpp/include/native_engine.h)          │╱│
       ║╱ │    si_series_stats · si_series_stats_valid · si_series_slope · si_series_*  │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 3 · C++17 CORE & VALIDATION (Engine/Cpp/src/)                          │╱│
       ║╱ │    simd_dispatch.cpp (CPUID + selftest) · series_engine.cpp · series_parse.cpp│ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 2 · x86-64 NASM SIMD KERNELS (Engine/Assembly/)                        │╱│
       ║╱ │    analytics/ (float64 AVX2/SSE2) · math/ (float32) · memory/ (XOR) · cpu/    │ │
       ╠══╪═══════════════════════════════════════════════════════════════════════════════╣ │
       ║ ╱│  LAYER 1 · OS & FIRMWARE INTERFACES (Engine/Cpp/platform/{windows,linux}/)    │╱│
       ║╱ │    DXGI · NVML · GetSystemFirmwareTable('RSMB') · /sys · /proc · DMI tables   │╱
       ╚══╧═══════════════════════════════════════════════════════════════════════════════╝
```

---

## 🔀 Runtime ISA Dispatch & Selftest Pipeline

Every entry point starts with **`si_active_isa()`** in `Engine/Cpp/src/simd_dispatch.cpp`. The dispatcher verifies both hardware CPUID bits and OS YMM-state saving (`XGETBV`), then runs `si_kernel_selftest()` across misaligned buffers and lengths `0..4099` against pure C++ reference loops before trusting SSE2 or AVX2.

```mermaid
flowchart LR
    CALL["C# AnalyticsService\nSeriesEngine.TryStatsValid()"] -->|"Span &lt; 256 or ForceManaged"| CS["C# Managed Fallback\nSeriesEngine.Reference"]
    CALL -->|"Span &gt;= 256"| ABI["extern &quot;C&quot; si_series_stats_valid()\nNull &amp; bounds check"]
    ABI --> DISP{"si_active_isa()\nCPUID + XGETBV + Selftest"}
    DISP -->|"Tier 2 &amp; SYSTEMINFO_NO_ASM!=1"| AVX2["si_series_stats_valid_f64_avx2\n256-bit YMM · 4 f64/iter"]
    DISP -->|"Tier 1 or AVX2 demoted"| SSE2["si_series_stats_valid_f64_sse2\n128-bit XMM · 2 f64/iter"]
    DISP -->|"Tier 0 or Selftest failed"| PORT["port_stats_valid()\nPortable C++17 loop"]

    AVX2 --> RET["Zero-allocation summary\n{ sum, min, max, count }"]
    SSE2 --> RET
    PORT --> RET
```

---

## ⚙️ Assembly Kernel Optimizations

All assembly modules share `Engine/Assembly/abi.inc`, translating register arguments transparently between **Windows x64** (`RCX, RDX, R8, R9`) and **System V AMD64** (`RDI, RSI, RDX, RCX`) from a single `.asm` source file:

- **Strict ABI discipline** — pointer/integer arguments only (scalar floating-point parameters sit in different registers across Win64/SysV), zero stack pushes, and strictly volatile scratch registers (`RAX, R10, R11, XMM0–5 / YMM0–5`). All AVX2 kernels finish with `vzeroupper`.
- **Single-Pass NaN-Filtering Analytics (`si_series_stats_valid_f64_{avx2,sse2}`)** — computes `{ sum, min, max, count }` directly over dense snapshot columns where IEEE-754 `NaN` marks missing telemetry:
  1. Seeds vector extrema with `+∞` (`min`) and `-∞` (`max`), zeroing sum (`ymm0`) and 64-bit valid counters (`ymm3`).
  2. Builds an unordered/ordered equality mask via `vcmppd ymm5, ymm4, ymm4, 0` (`all-1s` for finite/`±∞`, `0` for `NaN`).
  3. Updates valid lane counts with `vpsubq`, zeroes `NaN` lanes with `vandpd` prior to `vaddpd`, and leverages x86 `vminpd`/`vmaxpd` hardware operand semantics (`data` in `src1`, running extrema in `src2` so any `NaN` in `src1` returns `src2` intact).
  4. Handles arbitrary slice lengths via a `vucomisd` parity-flag scalar tail, returning `{0, 0, 0, 0}` if `count == 0`.

### Measured Kernel Throughput (`kernel_bench`)

Measured on Windows x64 (`avx2=1`, `Release`, median of 7 timed batches via `Engine/Cpp/tests/kernel_bench.cpp`):

| Kernel | Working Set (`elems`) | Portable C++ | SSE2 ASM | AVX2 ASM | Speedup (AVX2 vs Portable) |
|---|---:|---:|---:|---:|---:|
| `s_stats` | `4,096` (L1 · 32 KB) | `7.65 GB/s` | `15.19 GB/s` | **`31.16 GB/s`** | **4.07×** |
| `s_stats` | `65,536` (L2 · 512 KB) | `7.41 GB/s` | `14.87 GB/s` | **`30.06 GB/s`** | **4.06×** |
| `s_stats` | `4,194,304` (RAM · 32 MB) | `6.36 GB/s` | `10.30 GB/s` | **`20.24 GB/s`** | **3.18×** |
| `s_valid` | `4,096` (L1 · 32 KB) | `7.73 GB/s` | `15.18 GB/s` | **`30.63 GB/s`** | **3.96×** |
| `s_valid` | `65,536` (L2 · 512 KB) | `7.43 GB/s` | `14.73 GB/s` | **`29.43 GB/s`** | **3.96×** |
| `s_valid` | `4,194,304` (RAM · 32 MB) | `6.50 GB/s` | `11.23 GB/s` | **`12.88 GB/s`** | **1.98×** |

---

## 📁 Native Module Layout

| Path | Language | Purpose |
|---|---|---|
| `Engine/Cpp/include/native_engine.h` | C / C++17 | Full `extern "C"` ABI shared with `NativeInterop.cs` |
| `Engine/Cpp/src/simd_dispatch.cpp` | C++17 | CPUID/XGETBV capability probe, tier selection, `si_kernel_selftest`, bandwidth probe |
| `Engine/Cpp/src/series_engine.cpp` | C++17 | Wrappers & selftest oracle for `stats`, `stats_valid`, `slope`, `find_runs`, `collect_ge` |
| `Engine/Cpp/src/series_parse.cpp` | C++17 | Validating JSONL snapshot parser filling columnar arrays directly |
| `Engine/Cpp/src/smbios/` | C++17 | Cross-platform SMBIOS Type 16/17 DIMM decoder (DDR3/4/5) |
| `Engine/Cpp/src/overlay/` | C++17 | Overlay snapshot aggregator & optional NVML GPU telemetry |
| `Engine/Assembly/abi.inc` | NASM | Cross-ABI register aliases (`win64` vs `elf64`) |
| `Engine/Assembly/analytics/` | x86-64 NASM | `series_stats.asm` (`stats`, `stats_valid`, `regress`), `series_scan.asm` (`count_ge`, `find_ge`, `find_nge`) |
| `Engine/Assembly/math/` | x86-64 NASM | `vector_math.asm` (`f32` add, dot, `i32` sum/minmax), `stats_kernels.asm` |
| `Engine/Assembly/memory/` | x86-64 NASM | `memory_kernels.asm` (`xor_u64` checksums) |
| `Engine/Assembly/cpu/` | x86-64 NASM | Scalar & SIMD synthetic CPU benchmark loops |

---

## 🧪 Building & Testing

```bash
# Configure, build, and run all 19 CTest targets (normal + SYSTEMINFO_NO_ASM=1) + kernel_bench
cmake -S Engine/Cpp -B Engine/Cpp/build-tests -DCMAKE_BUILD_TYPE=Release -DBUILD_NATIVE_TESTS=ON -DBUILD_NATIVE_BENCH=ON
cmake --build Engine/Cpp/build-tests --config Release
ctest --test-dir Engine/Cpp/build-tests -C Release --output-on-failure
```
