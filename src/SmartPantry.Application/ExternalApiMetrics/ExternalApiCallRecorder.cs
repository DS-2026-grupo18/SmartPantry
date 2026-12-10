using System;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;
using Volo.Abp.DependencyInjection;
using Volo.Abp.Domain.Repositories;
using Volo.Abp.Guids;
using Volo.Abp.Timing;
using Volo.Abp.Uow;

namespace SmartPantry.ExternalApiMetrics;

public class ExternalApiCallRecorder : IExternalApiCallRecorder, ITransientDependency
{
    private readonly IRepository<ExternalApiCallLog, Guid> _repository;
    private readonly IUnitOfWorkManager _unitOfWorkManager;
    private readonly IGuidGenerator _guidGenerator;
    private readonly IClock _clock;
    private readonly ILogger<ExternalApiCallRecorder> _logger;

    public ExternalApiCallRecorder(
        IRepository<ExternalApiCallLog, Guid> repository,
        IUnitOfWorkManager unitOfWorkManager,
        IGuidGenerator guidGenerator,
        IClock clock,
        ILogger<ExternalApiCallRecorder> logger)
    {
        _repository = repository;
        _unitOfWorkManager = unitOfWorkManager;
        _guidGenerator = guidGenerator;
        _clock = clock;
        _logger = logger;
    }

    public async Task RecordAsync(
        ExternalApiOperationType operationType,
        ExternalApiCallResult result,
        long durationMs)
    {
        try
        {
            using var uow = _unitOfWorkManager.Begin(requiresNew: true);

            var log = new ExternalApiCallLog(
                _guidGenerator.Create(),
                operationType,
                result,
                durationMs,
                _clock.Now);

            await _repository.InsertAsync(log);
            await uow.CompleteAsync();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex,
                "No se pudo registrar la métrica de la llamada externa {OperationType}.",
                operationType);
        }
    }
}
