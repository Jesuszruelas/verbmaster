using System;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    public class NotificationClient : INotificationClient
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<NotificationClient> _logger;

        public NotificationClient(
            IHttpClientFactory httpClientFactory,
            IConfiguration config,
            ILogger<NotificationClient> logger)
        {
            _httpClientFactory = httpClientFactory;
            _config = config;
            _logger = logger;
        }

        private string BaseUrl =>
            (_config["NotificationService:BaseUrl"] ?? "http://127.0.0.1:4000").TrimEnd('/');

        private string InternalKey =>
            !string.IsNullOrWhiteSpace(_config["NotificationService:InternalApiKey"])
                ? _config["NotificationService:InternalApiKey"]!
                : (Environment.GetEnvironmentVariable("INTERNAL_API_KEY") ?? string.Empty);

        public async Task NotifyAsync(int usuarioId, string tipo, string titulo, string mensaje, object? datos = null)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(4);

                var payload = JsonSerializer.Serialize(new
                {
                    usuarioId,
                    tipo,
                    titulo,
                    mensaje,
                    datos = datos ?? new { }
                });

                using var req = new HttpRequestMessage(HttpMethod.Post, $"{BaseUrl}/api/notifications")
                {
                    Content = new StringContent(payload, Encoding.UTF8, "application/json")
                };
                if (!string.IsNullOrEmpty(InternalKey))
                {
                    req.Headers.Add("x-internal-key", InternalKey);
                }

                using var res = await client.SendAsync(req);
                if (!res.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Notification service returned {StatusCode} when creating notification for user {UserId}.", res.StatusCode, usuarioId);
                }
            }
            catch (Exception ex)
            {
                // Non-critical cross-DB write: PostgreSQL transaction stays intact if MongoDB microservice is unreachable
                _logger.LogWarning(ex, "Could not reach MongoDB notifications microservice for user {UserId}.", usuarioId);
            }
        }

        public async Task DeleteUserNotificationsAsync(int usuarioId)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(4);

                using var req = new HttpRequestMessage(HttpMethod.Delete, $"{BaseUrl}/api/notifications/user/{usuarioId}");
                if (!string.IsNullOrEmpty(InternalKey))
                {
                    req.Headers.Add("x-internal-key", InternalKey);
                }

                using var res = await client.SendAsync(req);
                if (!res.IsSuccessStatusCode)
                {
                    _logger.LogWarning("Notification service returned {StatusCode} when deleting notifications for user {UserId}.", res.StatusCode, usuarioId);
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to cascade delete MongoDB notifications for user {UserId}.", usuarioId);
            }
        }

        public async Task<(int StatusCode, string Body)> ForwardAsync(string method, string relativePath, string? authorizationHeader, string? jsonBody = null)
        {
            try
            {
                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(5);

                var url = $"{BaseUrl}/api/notifications{relativePath}";
                using var req = new HttpRequestMessage(new HttpMethod(method), url);

                if (!string.IsNullOrWhiteSpace(authorizationHeader) &&
                    AuthenticationHeaderValue.TryParse(authorizationHeader, out var authVal))
                {
                    req.Headers.Authorization = authVal;
                }

                if (!string.IsNullOrWhiteSpace(jsonBody))
                {
                    req.Content = new StringContent(jsonBody, Encoding.UTF8, "application/json");
                }

                using var res = await client.SendAsync(req);
                var body = await res.Content.ReadAsStringAsync();
                return ((int)res.StatusCode, body);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Proxy forward to MongoDB notifications service failed for {Path}.", relativePath);
                return (503, JsonSerializer.Serialize(new { message = "Servicio de notificaciones (MongoDB Atlas / Node.js) no disponible temporalmente." }));
            }
        }
    }
}
