using System;
using Volo.Abp.Domain.Entities;

namespace SmartPantry.ExternalApiMetrics;

public class ExternalApiCallLog : BasicAggregateRoot<Guid>
{
    public ExternalApiOperationType OperationType { get; private set; }

    public ExternalApiCallResult Result { get; private set; }

    public long DurationMs { get; private set; }

    public DateTime CallTime { get; private set; }

    protected ExternalApiCallLog()
    {
        /* Constructor protegido para EF Core */
    }

    public ExternalApiCallLog(
        Guid id,
        ExternalApiOperationType operationType,
        ExternalApiCallResult result,
        long durationMs,
        DateTime callTime)
        : base(id)
    {
        if (durationMs < 0)
        {
            throw new ArgumentOutOfRangeException(
                nameof(durationMs), "La duración no puede ser negativa.");
        }

        OperationType = operationType;
        Result = result;
        DurationMs = durationMs;
        CallTime = callTime;
    }

    public bool IsFailure()
    {
        return Result == ExternalApiCallResult.Error
            || Result == ExternalApiCallResult.RateLimited;
    }
}
