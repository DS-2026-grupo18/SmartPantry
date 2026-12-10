using System;
using System.Diagnostics;
using System.Threading.Tasks;
using SmartPantry.Products;

namespace SmartPantry.ExternalApiMetrics;

public class ExternalApiMetricsCatalogClientDecorator : IExternalProductCatalogClient
{
    private readonly IExternalProductCatalogClient _innerClient;
    private readonly IExternalApiCallRecorder _recorder;

    public ExternalApiMetricsCatalogClientDecorator(
        IExternalProductCatalogClient innerClient,
        IExternalApiCallRecorder recorder)
    {
        _innerClient = innerClient;
        _recorder = recorder;
    }

    public Task<ExternalProductDto?> GetByBarcodeAsync(string barcode)
    {
        return MeasureAsync(
            ExternalApiOperationType.BarcodeLookup,
            () => _innerClient.GetByBarcodeAsync(barcode),
            product => product == null);
    }

    private async Task<T> MeasureAsync<T>(
        ExternalApiOperationType operationType,
        Func<Task<T>> call,
        Func<T, bool> isNotFound)
    {
        var stopwatch = Stopwatch.StartNew();
        var result = ExternalApiCallResult.Error;

        try
        {
            var response = await call();
            result = isNotFound(response)
                ? ExternalApiCallResult.NotFound
                : ExternalApiCallResult.Success;
            return response;
        }
        catch (ExternalCatalogRateLimitException)
        {
            result = ExternalApiCallResult.RateLimited;
            throw;
        }
        finally
        {
            stopwatch.Stop();
            await _recorder.RecordAsync(operationType, result, stopwatch.ElapsedMilliseconds);
        }
    }
}