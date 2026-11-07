using SystemMonitor.Api.Native;

namespace SystemMonitor.Api.Services;

/// <summary>
/// CPU load as the share of busy time between two native tick readings (GetSystemTimes on Windows). One native call per sample,
/// no performance-counter category read and no handles to keep. The previous reading is kept between calls (the background sampler
/// is the only caller), so a call never sleeps except the very first, which needs a short window to measure against.
/// </summary>
public sealed class CpuTickSampler
{
    private readonly HostSnapshotService _host;
    private readonly long _minWindowMs;
    private readonly Func<long> _nowMs;
    private readonly object _gate = new();
    private (long Busy, long Total, long Tick)? _prev;

    public CpuTickSampler(HostSnapshotService host, TimeSpan minWindow, Func<long>? nowMs = null)
    {
        _host = host;
        _minWindowMs = (long)minWindow.TotalMilliseconds;
        _nowMs = nowMs ?? (() => Environment.TickCount64);
    }

    private (long Busy, long Total, long Tick)? Take() =>
        _host.Read(TimeSpan.Zero) is { HasCpuTicks: true } s ? ((long)s.CpuBusyTicks, (long)s.CpuTotalTicks, _nowMs()) : null;

    /// <summary>Percent busy since the previous call, 0..100. Null when the native engine has no CPU ticks: the caller falls back to its own reading.</summary>
    public async Task<double?> ReadPercentAsync()
    {
        (long Busy, long Total, long Tick) prev;
        lock (_gate)
        {
            if (_prev is null && Take() is { } first) _prev = first;
            if (_prev is not { } p) return null;
            prev = p;
        }

        var wait = _minWindowMs - (_nowMs() - prev.Tick);
        if (wait > 0) await Task.Delay((int)wait);

        if (Take() is not { } now) return null;
        lock (_gate) _prev = now;

        var total = now.Total - prev.Total;
        if (total <= 0) return 0;
        return Math.Round(Math.Clamp((double)(now.Busy - prev.Busy) / total * 100, 0, 100), 1);
    }
}
