using System.Net;
using System.Net.Http.Headers;
using System.Net.Mail;
using System.Text;
using System.Text.Json;
using VerbMaster.Services.Interfaces;

namespace VerbMaster.Services
{
    /// <summary>
    /// Sends transactional emails via Resend HTTP API (RESEND_API_KEY) or SMTP (SMTP_HOST/USER/PASS).
    /// </summary>
    public class EmailSenderService : IEmailSender
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly IConfiguration _config;
        private readonly ILogger<EmailSenderService> _logger;

        public EmailSenderService(
            IHttpClientFactory httpClientFactory,
            IConfiguration config,
            ILogger<EmailSenderService> logger)
        {
            _httpClientFactory = httpClientFactory;
            _config = config;
            _logger = logger;
        }

        private string ResendApiKey =>
            (_config["Email:ResendApiKey"] ?? Environment.GetEnvironmentVariable("RESEND_API_KEY") ?? string.Empty).Trim();

        private string SmtpHost =>
            (_config["Email:SmtpHost"] ?? Environment.GetEnvironmentVariable("SMTP_HOST") ?? string.Empty).Trim();

        public bool IsConfigured =>
            !string.IsNullOrWhiteSpace(ResendApiKey) || !string.IsNullOrWhiteSpace(SmtpHost);

        public async Task<(bool Sent, string? Error)> SendAsync(string toEmail, string subject, string htmlBody, string textBody)
        {
            if (!IsConfigured)
            {
                _logger.LogWarning("Email delivery requested for {Email}, but neither RESEND_API_KEY nor SMTP_HOST is configured.", toEmail);
                return (false, "El servicio automático de correo aún no está configurado en el servidor.");
            }

            if (!string.IsNullOrWhiteSpace(ResendApiKey))
            {
                return await SendViaResendAsync(toEmail, subject, htmlBody, textBody);
            }

            return await SendViaSmtpAsync(toEmail, subject, htmlBody, textBody);
        }

        private async Task<(bool Sent, string? Error)> SendViaResendAsync(string toEmail, string subject, string htmlBody, string textBody)
        {
            try
            {
                var from = (_config["Email:From"]
                    ?? Environment.GetEnvironmentVariable("EMAIL_FROM")
                    ?? "VerbMaster <onboarding@resend.dev>").Trim();

                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(15);

                using var req = new HttpRequestMessage(HttpMethod.Post, "https://api.resend.com/emails");
                req.Headers.Authorization = new AuthenticationHeaderValue("Bearer", ResendApiKey);
                req.Content = new StringContent(
                    JsonSerializer.Serialize(new
                    {
                        from,
                        to = new[] { toEmail },
                        subject,
                        html = htmlBody,
                        text = textBody
                    }),
                    Encoding.UTF8,
                    "application/json");

                using var res = await client.SendAsync(req);
                if (res.IsSuccessStatusCode)
                {
                    return (true, null);
                }

                var errBody = await res.Content.ReadAsStringAsync();
                _logger.LogWarning("Resend API returned {Status}: {Body}", (int)res.StatusCode, errBody);
                return (false, "No se pudo enviar el correo de recuperación en este momento.");
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Resend email delivery failed.");
                return (false, "No se pudo enviar el correo de recuperación en este momento.");
            }
        }

        private async Task<(bool Sent, string? Error)> SendViaSmtpAsync(string toEmail, string subject, string htmlBody, string textBody)
        {
            try
            {
                var portRaw = _config["Email:SmtpPort"] ?? Environment.GetEnvironmentVariable("SMTP_PORT");
                int port = int.TryParse(portRaw, out var parsedPort) && parsedPort > 0 ? parsedPort : 587;
                var smtpUser = (_config["Email:SmtpUser"] ?? Environment.GetEnvironmentVariable("SMTP_USER") ?? string.Empty).Trim();
                var smtpPass = _config["Email:SmtpPass"] ?? Environment.GetEnvironmentVariable("SMTP_PASS") ?? string.Empty;
                var from = (_config["Email:From"]
                    ?? Environment.GetEnvironmentVariable("SMTP_FROM")
                    ?? Environment.GetEnvironmentVariable("EMAIL_FROM")
                    ?? smtpUser).Trim();
                var sslRaw = _config["Email:SmtpSsl"] ?? Environment.GetEnvironmentVariable("SMTP_SSL");
                bool enableSsl = string.IsNullOrWhiteSpace(sslRaw) || !string.Equals(sslRaw, "false", StringComparison.OrdinalIgnoreCase);

                using var message = new MailMessage
                {
                    From = new MailAddress(from, "VerbMaster"),
                    Subject = subject,
                    Body = htmlBody,
                    IsBodyHtml = true
                };
                message.To.Add(new MailAddress(toEmail));
                if (!string.IsNullOrWhiteSpace(textBody))
                {
                    message.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(textBody, Encoding.UTF8, "text/plain"));
                }

                using var smtp = new SmtpClient(SmtpHost, port)
                {
                    EnableSsl = enableSsl,
                    Timeout = 15000
                };
                if (!string.IsNullOrWhiteSpace(smtpUser))
                {
                    smtp.Credentials = new NetworkCredential(smtpUser, smtpPass);
                }

                await smtp.SendMailAsync(message);
                return (true, null);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "SMTP email delivery failed.");
                return (false, "No se pudo enviar el correo de recuperación en este momento.");
            }
        }
    }
}
