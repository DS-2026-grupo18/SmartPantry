using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using SmartPantry.Permissions;
using Volo.Abp.Application.Services;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Timing;

namespace SmartPantry.ExternalApiMetrics;

[Authorize(SmartPantryPermissions.ExternalApiMetrics.Default)]
public class ExternalApiMetricsAppService : ApplicationService, IExternalApiMetricsAppService
{
    private readonly IRepository<ExternalApiCallLog, Guid> _repository;
    private readonly IClock _clock;

    public ExternalApiMetricsAppService(
        IRepository<ExternalApiCallLog, Guid> repository,
        IClock clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<ExternalApiMetricsDto> GetSummaryAsync(GetExternalApiMetricsInput input)
    {
        var to = _clock.Now;
        var from = to.AddDays(-input.Days);

        var logs = await _repository.GetListAsync(x => x.CallTime >= from);

        return new ExternalApiMetricsDto
        {
            Days = input.Days,
            From = from,
            To = to,
            TotalCalls = logs.Count,
            SuccessCount = logs.Count(x => x.Result == ExternalApiCallResult.Success),
            NotFoundCount = logs.Count(x => x.Result == ExternalApiCallResult.NotFound),
            RateLimitedCount = logs.Count(x => x.Result == ExternalApiCallResult.RateLimited),
            ErrorCount = logs.Count(x => x.Result == ExternalApiCallResult.Error),
            ErrorRate = CalculateErrorRate(logs),
            AverageDurationMs = CalculateAverageDuration(logs),
            MaxDurationMs = logs.Count == 0 ? 0 : logs.Max(x => x.DurationMs),
            ByOperation = logs
                .GroupBy(x => x.OperationType)
                .OrderBy(group => group.Key)
                .Select(group => new ExternalApiOperationMetricsDto
                {
                    OperationType = group.Key,
                    TotalCalls = group.Count(),
                    ErrorRate = CalculateErrorRate(group.ToList()),
                    AverageDurationMs = CalculateAverageDuration(group.ToList())
                })
                .ToList()
        };
    }

    private static double CalculateErrorRate(List<ExternalApiCallLog> logs)
    {
        if (logs.Count == 0)
        {
            return 0;
        }

        var failures = logs.Count(x => x.IsFailure());
        return Math.Round(100.0 * failures / logs.Count, 2);
    }

    private static double CalculateAverageDuration(List<ExternalApiCallLog> logs)
    {
        if (logs.Count == 0)
        {
            return 0;
        }

        return Math.Round(logs.Average(x => x.DurationMs), 2);
    }
}
