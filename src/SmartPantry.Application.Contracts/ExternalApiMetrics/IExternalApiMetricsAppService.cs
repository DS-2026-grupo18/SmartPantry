using System.Threading.Tasks;
using Volo.Abp.Application.Services;

namespace SmartPantry.ExternalApiMetrics;

public interface IExternalApiMetricsAppService : IApplicationService
{
    Task<ExternalApiMetricsDto> GetSummaryAsync(GetExternalApiMetricsInput input);
}