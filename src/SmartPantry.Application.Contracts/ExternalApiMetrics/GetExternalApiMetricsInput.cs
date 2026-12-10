using System.ComponentModel.DataAnnotations;

namespace SmartPantry.ExternalApiMetrics;

public class GetExternalApiMetricsInput
{
    [Range(1, ExternalApiMetricsConsts.MaxDays)]
    public int Days { get; set; } = ExternalApiMetricsConsts.DefaultDays;
}