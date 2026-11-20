using Microsoft.Extensions.Diagnostics.HealthChecks;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System;

namespace VerbMaster.HealthChecks
{
    public class DictionaryHealthCheck : IHealthCheck
    {
        private readonly IHttpClientFactory _httpClientFactory;

        public DictionaryHealthCheck(IHttpClientFactory httpClientFactory)
        {
            _httpClientFactory = httpClientFactory;
        }

        public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(5);
                
                // Using a light request to the Free Dictionary API
                var response = await client.GetAsync("https://api.dictionaryapi.dev/api/v2/entries/en/hello", cancellationToken);

                if (response.IsSuccessStatusCode)
                {
                    return HealthCheckResult.Healthy("Free Dictionary API is online.");
                }

                return HealthCheckResult.Degraded($"Free Dictionary API returned status code: {response.StatusCode}");
            }
            catch (Exception ex)
            {
                return HealthCheckResult.Degraded("Free Dictionary API is temporarily unreachable.", ex);
            }
        }
    }
}
