namespace SmartPantry.ExternalApiMetrics;

public enum ExternalApiCallResult
{
    Success = 0,
    NotFound = 1,
    RateLimited = 2,
    Error = 3
}