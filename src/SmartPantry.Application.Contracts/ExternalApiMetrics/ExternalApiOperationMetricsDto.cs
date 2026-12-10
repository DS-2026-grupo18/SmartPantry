namespace SmartPantry.ExternalApiMetrics;

public class ExternalApiOperationMetricsDto
{
    public ExternalApiOperationType OperationType { get; set; }
    public int TotalCalls { get; set; }
    public double ErrorRate { get; set; }
    public double AverageDurationMs { get; set; }
}
