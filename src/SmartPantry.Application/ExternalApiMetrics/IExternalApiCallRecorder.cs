using System.Threading.Tasks;

namespace SmartPantry.ExternalApiMetrics;

public interface IExternalApiCallRecorder
{
    Task RecordAsync(
        ExternalApiOperationType operationType,
        ExternalApiCallResult result,
        long durationMs);
}
