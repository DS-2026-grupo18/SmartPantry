using System;
using System.Collections.Generic;

namespace SmartPantry.ExternalApiMetrics;

public class ExternalApiMetricsDto
{
    public int Days { get; set; }
    public DateTime From { get; set; }
    public DateTime To { get; set; }
    public int TotalCalls { get; set; }
    public int SuccessCount { get; set; }
    public int NotFoundCount { get; set; }
    public int RateLimitedCount { get; set; }
    public int ErrorCount { get; set; }
    public double ErrorRate { get; set; }
    public double AverageDurationMs { get; set; }
    public long MaxDurationMs { get; set; }
    public List<ExternalApiOperationMetricsDto> ByOperation { get; set; } = new();
}
